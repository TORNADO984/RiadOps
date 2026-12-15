import { OpsError, getAccess, identity } from "@/lib/access";
import { db } from "@/lib/db";
import { operate, parseOperation } from "@/lib/operations";
import {
  discardPhotos,
  maxRequest,
  preparePhotos,
  storePhotos,
} from "@/lib/photos";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const paths: string[] = [];
  try {
    const origin = new URL(
      process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    ).origin;
    if (request.headers.get("origin") !== origin)
      throw new OpsError("permission", 403);
    const user = await identity(request.headers);
    const { id } = await context.params;
    await getAccess(db, user.id, id);
    const length = Number(request.headers.get("content-length"));
    if (!length || length > maxRequest) throw new OpsError("photoLimit", 413);
    let input: unknown;
    let files: File[] = [];
    try {
      const form = await request.formData();
      input = JSON.parse(String(form.get("data")));
      const entries = form.getAll("photos");
      if (!entries.every((entry) => entry instanceof File))
        throw new Error("invalid");
      files = entries;
    } catch {
      throw new OpsError("invalid");
    }
    const operation = parseOperation(input);
    await storePhotos(await preparePhotos(files), paths);
    const result = await operate(user.id, id, operation, paths);
    if (result.replayed) await discardPhotos(paths);
    return Response.json(result);
  } catch (error) {
    await discardPhotos(paths);
    if (error instanceof OpsError)
      return Response.json({ error: error.code }, { status: error.status });
    console.error(error);
    return Response.json({ error: "network" }, { status: 500 });
  }
}
