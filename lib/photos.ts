import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { db } from "./db";
import { getAccess, OpsError } from "./access";
import { canReadTask, canReadTicket } from "./domain";

const directory = () =>
  resolve(process.env.PRIVATE_PHOTOS_DIR || ".private/photos");
export const maxPhoto = 5 * 1024 * 1024;
export const maxRequest = maxPhoto * 3 + 65536;

export async function preparePhotos(files: File[]) {
  if (files.length > 3) throw new OpsError("photoLimit");
  return Promise.all(
    files.map(async (file) => {
      if (!file.size || file.size > maxPhoto) throw new OpsError("photoLimit");
      try {
        const contents = Buffer.from(await file.arrayBuffer());
        const jpeg = contents
          .subarray(0, 3)
          .equals(Buffer.from([0xff, 0xd8, 0xff]));
        const png = contents
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        const webp =
          contents.toString("ascii", 0, 4) === "RIFF" &&
          contents.toString("ascii", 8, 12) === "WEBP";
        if (!jpeg && !png && !webp) throw new Error("format");
        const input = sharp(contents, {
          limitInputPixels: 24_000_000,
          failOn: "warning",
        });
        const { format, pages } = await input.metadata();
        if (
          !format ||
          !["jpeg", "png", "webp"].includes(format) ||
          (pages ?? 1) > 1
        )
          throw new Error("format");
        return await input
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        throw new OpsError("photoType");
      }
    }),
  );
}

export async function storePhotos(images: Buffer[], paths: string[]) {
  if (images.length) await mkdir(directory(), { recursive: true });
  for (const image of images) {
    const path = randomUUID() + ".webp";
    await writeFile(resolve(directory(), path), image, { flag: "wx" });
    paths.push(path);
  }
}

export async function discardPhotos(paths: string[]) {
  await Promise.allSettled(
    paths.map((path) => unlink(resolve(directory(), path))),
  );
}

export async function privatePhoto(userId: string, id: string) {
  const photo = await db.photo.findUnique({
    where: { id },
    include: {
      task: { include: { room: { select: { propertyId: true } } } },
      ticket: { include: { room: { select: { propertyId: true } } } },
    },
  });
  const parent = photo?.task ?? photo?.ticket;
  if (!photo || !parent) throw new OpsError("notFound", 404);
  try {
    const { role } = await getAccess(db, userId, parent.room.propertyId);
    const allowed = photo.task
      ? canReadTask(role, userId, parent.assigneeId)
      : canReadTicket(role, userId, parent.assigneeId);
    if (!allowed) throw new Error("scope");
  } catch (error) {
    if (error instanceof OpsError && error.status !== 403) throw error;
    throw new OpsError("notFound", 404);
  }
  if (!/^[a-f\d-]{36}\.webp$/.test(photo.path))
    throw new OpsError("notFound", 404);
  try {
    return await readFile(resolve(directory(), photo.path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    throw new OpsError("notFound", 404);
  }
}
