import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { request, type APIRequestContext } from "@playwright/test";
import { Role } from "../../generated/prisma/client";
import sharp from "sharp";
import nodemailer from "nodemailer";
import { auth } from "../../lib/auth";
import { db } from "../../lib/db";
import {
  enqueueSummaries,
  eligibleForSummary,
  sendPending,
} from "../../lib/summaries";
import { workspace } from "../../lib/workspace";

const origin = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const password = "Test-" + randomUUID();
const key = "verify-" + randomUUID();
const accounts: string[] = [];
const contexts: APIRequestContext[] = [];
const properties: string[] = [];
const organizations: string[] = [];
const post = (
  api: APIRequestContext,
  property: string,
  data: Record<string, unknown>,
  photo?: Buffer,
) =>
  api.post("/api/properties/" + property + "/operations", {
    headers: { Origin: origin },
    multipart: {
      data: JSON.stringify(data),
      ...(photo
        ? {
            photos: { name: "issue.png", mimeType: "image/png", buffer: photo },
          }
        : {}),
    },
  });
async function account(
  organizationId: string,
  name: string,
  role: Role,
  propertyId?: string,
) {
  const id = randomUUID();
  const email = name.toLowerCase() + "." + key + "@example.test";
  const encrypted = await (await auth.$context).password.hash(password);
  await db.user.create({
    data: {
      id,
      name,
      email,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: encrypted,
        },
      },
      memberships: { create: { organizationId, role } },
      grants: propertyId ? { create: { propertyId } } : undefined,
    },
  });
  accounts.push(id);
  const api = await request.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
  contexts.push(api);
  let response = await api.post("/api/auth/sign-in/email", {
    data: { email, password },
  });
  if (response.status() === 429) {
    await delay(
      (Math.max(
        10,
        Number(
          response.headers()["x-retry-after"] ??
            response.headers()["retry-after"] ??
            10,
        ),
      ) +
        1) *
        1000,
    );
    response = await api.post("/api/auth/sign-in/email", {
      data: { email, password },
    });
  }
  assert.equal(response.status(), 200, await response.text());
  return { id, email, api };
}
async function created(response: Awaited<ReturnType<typeof post>>) {
  assert.equal(response.status(), 200, await response.text());
  return (await response.json()).id as string;
}
async function cleanup() {
  const roomFilter = { propertyId: { in: properties } };
  const ticketFilter = { room: roomFilter };
  const photos = await db.photo.findMany({
    where: { OR: [{ task: { room: roomFilter } }, { ticket: ticketFilter }] },
  });
  await db.$transaction([
    db.summaryJob.deleteMany({ where: roomFilter }),
    db.activity.deleteMany({ where: roomFilter }),
    db.issueRequest.deleteMany({ where: { ticket: ticketFilter } }),
    db.photo.deleteMany({
      where: { id: { in: photos.map((photo) => photo.id) } },
    }),
    db.ticket.deleteMany({ where: ticketFilter }),
    db.task.deleteMany({ where: { room: roomFilter } }),
    db.room.deleteMany({ where: roomFilter }),
    db.propertyGrant.deleteMany({ where: roomFilter }),
    db.property.deleteMany({ where: { id: { in: properties } } }),
    db.membership.deleteMany({
      where: { organizationId: { in: organizations } },
    }),
    db.organization.deleteMany({ where: { id: { in: organizations } } }),
    db.user.deleteMany({ where: { id: { in: accounts } } }),
  ]);
  await Promise.allSettled(
    photos.map((photo) =>
      unlink(
        resolve(
          process.env.PRIVATE_PHOTOS_DIR ?? ".private/photos",
          photo.path,
        ),
      ),
    ),
  );
  await Promise.allSettled(contexts.map((api) => api.dispose()));
}

test(
  "HTTP and PostgreSQL enforce the full readiness, attachment and summary workflow",
  { timeout: 115_000 },
  async () => {
    try {
      const org = await db.organization.create({ data: { name: key } });
      const outsiderOrg = await db.organization.create({
        data: { name: key + "-outside" },
      });
      organizations.push(org.id, outsiderOrg.id);
      const property = await db.property.create({
        data: { organizationId: org.id, name: key, city: "Marrakech" },
      });
      const sibling = await db.property.create({
        data: { organizationId: org.id, name: key + "-sibling", city: "Fès" },
      });
      properties.push(property.id, sibling.id);
      const room = await db.room.create({
        data: {
          propertyId: property.id,
          name: "Suite Vérification",
          number: "01",
          zone: "Patio",
        },
      });
      const owner = await account(org.id, "Nour", Role.OWNER);
      const manager = await account(org.id, "Amal", Role.MANAGER, property.id);
      const keeper = await account(
        org.id,
        "Fatima",
        Role.HOUSEKEEPER,
        property.id,
      );
      const otherKeeper = await account(
        org.id,
        "Khadija",
        Role.HOUSEKEEPER,
        property.id,
      );
      const tech = await account(
        org.id,
        "Youssef",
        Role.TECHNICIAN,
        property.id,
      );
      const outsider = await account(outsiderOrg.id, "Outside", Role.OWNER);
      const [first, second] = await Promise.all([
        post(manager.api, property.id, {
          action: "assign",
          roomId: room.id,
          assignee: keeper.id,
          version: 0,
        }),
        post(manager.api, property.id, {
          action: "assign",
          roomId: room.id,
          assignee: keeper.id,
          version: 0,
        }),
      ]);
      assert.deepEqual([first.status(), second.status()].sort(), [200, 409]);
      const taskId = await created(first.ok() ? first : second);
      assert.equal(await db.task.count({ where: { roomId: room.id } }), 1);
      const clean = (
        api: APIRequestContext,
        version: number,
        intent: string,
        other: Record<string, unknown> = {},
      ) =>
        post(api, property.id, {
          action: "clean",
          taskId,
          version,
          intent,
          ...other,
        });
      assert.equal((await clean(otherKeeper.api, 0, "start")).status(), 403);
      assert.equal((await clean(outsider.api, 0, "start")).status(), 403);
      assert.equal(
        (
          await post(manager.api, sibling.id, {
            action: "assign",
            roomId: room.id,
            assignee: keeper.id,
            version: 0,
          })
        ).status(),
        403,
      );
      assert.equal(
        (
          await manager.api.get("/api/properties/" + sibling.id + "/report")
        ).status(),
        403,
      );
      assert.equal(
        (
          await owner.api.get("/api/properties/" + sibling.id + "/report")
        ).status(),
        200,
      );
      assert.equal(
        (
          await keeper.api.get("/api/properties/" + property.id + "/report")
        ).status(),
        403,
      );
      await created(await clean(keeper.api, 0, "start"));
      assert.equal(
        (await clean(keeper.api, 1, "submit", { checked: [0] })).status(),
        422,
      );
      await created(
        await clean(keeper.api, 1, "submit", { checked: [0, 1, 2, 3] }),
      );
      assert.equal(
        (
          await clean(keeper.api, 1, "submit", { checked: [0, 1, 2, 3] })
        ).status(),
        409,
      );
      assert.equal((await clean(keeper.api, 2, "approve")).status(), 409);
      await created(
        await clean(manager.api, 2, "rework", {
          note: "Vérifier les serviettes",
        }),
      );
      assert.deepEqual(
        (await db.task.findUniqueOrThrow({ where: { id: taskId } })).checked,
        [],
      );
      await created(await clean(keeper.api, 3, "start"));
      const issue = {
        action: "issue",
        roomId: room.id,
        requestId: randomUUID(),
        title: "Fuite",
        description: "Fuite dans la salle de bain",
        priority: "HIGH",
        blocking: true,
      };
      const png = await sharp({
        create: { width: 48, height: 32, channels: 3, background: "#985f48" },
      })
        .withMetadata()
        .png()
        .toBuffer();
      const ticketId = await created(
        await post(keeper.api, property.id, issue, png),
      );
      assert.equal(
        await created(await post(keeper.api, property.id, issue, png)),
        ticketId,
      );
      assert.equal(await db.ticket.count({ where: { roomId: room.id } }), 1);
      assert.equal(await db.photo.count({ where: { ticketId } }), 1);
      const attachment = await db.photo.findFirstOrThrow({
        where: { ticketId },
      });
      const photoRoute = "/api/photos/" + attachment.id;
      const allowed = await manager.api.get(photoRoute);
      assert.equal(allowed.status(), 200);
      assert.equal(allowed.headers()["cache-control"], "private, no-store");
      const metadata = await sharp(await allowed.body()).metadata();
      assert.equal(metadata.format, "webp");
      assert.equal(metadata.exif, undefined);
      assert.equal((await tech.api.get(photoRoute)).status(), 404);
      assert.equal((await outsider.api.get(photoRoute)).status(), 404);
      const anonymous = await request.newContext({ baseURL: origin });
      contexts.push(anonymous);
      assert.equal((await anonymous.get(photoRoute)).status(), 401);
      const repair = (
        api: APIRequestContext,
        version: number,
        intent: string,
        other: Record<string, unknown> = {},
      ) =>
        post(api, property.id, {
          action: "repair",
          ticketId,
          version,
          intent,
          ...other,
        });
      await created(
        await repair(manager.api, 0, "dispatch", { assignee: tech.id }),
      );
      assert.equal((await tech.api.get(photoRoute)).status(), 200);
      await created(await repair(tech.api, 1, "work"));
      await created(
        await repair(tech.api, 2, "resolve", { note: "Joint remplacé" }),
      );
      assert.equal(
        (await workspace(manager.id, property.id)).rooms[0].readiness,
        "BLOCKED",
      );
      assert.equal((await repair(tech.api, 3, "close")).status(), 409);
      await created(await repair(manager.api, 3, "close"));
      assert.equal(
        (await workspace(manager.id, property.id)).rooms[0].readiness,
        "IN_PROGRESS",
      );
      await created(
        await clean(keeper.api, 4, "submit", { checked: [0, 1, 2, 3] }),
      );
      await created(await clean(manager.api, 5, "approve"));
      assert.equal(
        (await workspace(manager.id, property.id)).rooms[0].readiness,
        "READY",
      );
      const report = await manager.api.get(
        "/api/properties/" + property.id + "/report?lang=ar",
      );
      assert.equal(report.status(), 200);
      assert.match(await report.text(), /جاهزة/);
      assert.ok(
        (await db.activity.count({ where: { propertyId: property.id } })) >= 10,
      );

      await db.property.update({
        where: { id: property.id },
        data: { summaryAt: "18:00", timezone: "UTC" },
      });
      const early = new Date("2026-12-15T17:59:00Z");
      const due = new Date("2026-12-15T18:00:00Z");
      assert.equal(eligibleForSummary(early, "UTC", "18:00"), false);
      await enqueueSummaries(early, property.id);
      assert.equal(
        await db.summaryJob.count({ where: { propertyId: property.id } }),
        0,
      );
      await Promise.all([
        enqueueSummaries(due, property.id),
        enqueueSummaries(due, property.id),
      ]);
      assert.equal(
        await db.summaryJob.count({ where: { propertyId: property.id } }),
        2,
      );
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST ?? "127.0.0.1",
        port: Number(process.env.SMTP_PORT ?? 1025),
      });
      const deliveries: string[] = [];
      const deliver = async (job: {
        id: string;
        recipient: string;
        payload: string;
        subject: string;
      }) => {
        deliveries.push(job.recipient);
        if (
          job.recipient === manager.email &&
          deliveries.filter((x) => x === manager.email).length === 1
        )
          throw new Error("Simulated transient SMTP outage");
        await transporter.sendMail({
          from: "ops@riadops.test",
          to: job.recipient,
          subject: job.subject,
          text: job.payload,
          messageId: "<" + job.id + "@riadops.local>",
        });
      };
      await Promise.all([
        sendPending(deliver, due, property.id),
        sendPending(deliver, due, property.id),
      ]);
      assert.equal(deliveries.length, 2);
      assert.equal(
        await db.summaryJob.count({
          where: { propertyId: property.id, sentAt: { not: null } },
        }),
        1,
      );
      assert.equal(
        await sendPending(
          deliver,
          new Date(due.getTime() + 60_500),
          property.id,
        ),
        1,
      );
      assert.equal(
        await sendPending(
          deliver,
          new Date(due.getTime() + 120_000),
          property.id,
        ),
        0,
      );
      const inbox = await fetch(
        "http://localhost:8025/api/v1/search?query=" +
          encodeURIComponent("subject:" + key),
      );
      assert.equal(inbox.status, 200);
      assert.equal((await inbox.json()).messages.length, 2);
    } finally {
      await cleanup();
      await db.$disconnect();
    }
  },
);
