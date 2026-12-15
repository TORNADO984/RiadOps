import { randomUUID } from "node:crypto";
import type { Prisma } from "../generated/prisma/client";
import { db } from "./db";
import { localDay, localTime, readiness } from "./domain";

export const eligibleForSummary = (
  now: Date,
  timezone: string,
  at: string | null,
) => Boolean(at && localTime(now, timezone) >= at);
const maxAttempts = 8;
const leaseMs = 5 * 60_000;

export async function enqueueSummaries(now = new Date(), propertyId?: string) {
  const properties = await db.property.findMany({
    where: { id: propertyId, summaryAt: { not: null } },
  });
  for (const property of properties) {
    if (!eligibleForSummary(now, property.timezone, property.summaryAt))
      continue;
    const day = localDay(now, property.timezone);
    const [members, rooms] = await Promise.all([
      db.membership.findMany({
        where: {
          organizationId: property.organizationId,
          OR: [
            { role: "OWNER" },
            {
              role: "MANAGER",
              user: { grants: { some: { propertyId: property.id } } },
            },
          ],
        },
        select: { user: { select: { email: true } } },
      }),
      db.room.findMany({
        where: { propertyId: property.id, archivedAt: null },
        orderBy: { number: "asc" },
        select: {
          name: true,
          number: true,
          tasks: {
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: 1,
            select: { status: true },
          },
          tickets: {
            where: { blocking: true, status: { not: "CLOSED" } },
            select: { blocking: true, status: true, title: true },
          },
        },
      }),
    ]);
    if (!members.length) continue;
    const ar = property.language === "ar";
    const states = rooms.map((room) => ({
      room,
      state: readiness(room.tasks[0]?.status, room.tickets),
    }));
    const ready = states.filter((item) => item.state === "READY").length;
    const blocked = states.filter((item) => item.state === "BLOCKED").length;
    const inspections = rooms.filter(
      (room) => room.tasks[0]?.status === "INSPECTION",
    ).length;
    const subject =
      property.name +
      (ar ? " · ملخص العمليات " : " · Bilan des opérations ") +
      day;
    const awaiting = rooms.flatMap((room) =>
      room.tickets.map(
        (ticket) => room.number + " " + room.name + " — " + ticket.title,
      ),
    );
    const payload = [
      subject,
      "",
      ar
        ? "الغرف الجاهزة: " + ready + " / " + rooms.length
        : "Chambres prêtes : " + ready + " / " + rooms.length,
      ar ? "الغرف المحجوبة: " + blocked : "Chambres bloquées : " + blocked,
      ar
        ? "التفتيش المعلّق: " + inspections
        : "Inspections en attente : " + inspections,
      ...(awaiting.length ? ["", ...awaiting] : []),
    ].join("\n");
    await db.summaryJob.createMany({
      data: members.map(({ user }) => ({
        propertyId: property.id,
        day,
        recipient: user.email,
        payload,
        subject,
        nextAt: now,
      })),
      skipDuplicates: true,
    });
  }
}

export async function sendPending(
  deliver: (job: {
    id: string;
    recipient: string;
    payload: string;
    subject: string;
  }) => Promise<unknown>,
  now = new Date(),
  propertyId?: string,
) {
  const startedAt = Date.now();
  const available: Prisma.SummaryJobWhereInput = {
    propertyId,
    sentAt: null,
    nextAt: { lte: now },
    attempts: { lt: maxAttempts },
    OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
  };
  const pending = await db.summaryJob.findMany({
    where: available,
    orderBy: { nextAt: "asc" },
    take: 25,
  });
  let sent = 0;
  for (const job of pending) {
    const claimAt = new Date(now.getTime() + Date.now() - startedAt);
    const leaseToken = randomUUID();
    const claim = await db.summaryJob.updateMany({
      where: { ...available, id: job.id },
      data: {
        attempts: { increment: 1 },
        leaseToken,
        leaseUntil: new Date(claimAt.getTime() + leaseMs),
      },
    });
    if (!claim.count) continue;
    try {
      await deliver(job);
    } catch (error) {
      const wait = Math.min(12 * 3600_000, 60_000 * 2 ** job.attempts);
      await db.summaryJob.updateMany({
        where: { id: job.id, leaseToken },
        data: {
          leaseToken: null,
          leaseUntil: null,
          lastError: error instanceof Error ? error.name : "DeliveryError",
          nextAt: new Date(claimAt.getTime() + wait),
        },
      });
      continue;
    }
    await db.summaryJob.updateMany({
      where: { id: job.id, leaseToken },
      data: {
        sentAt: new Date(),
        leaseToken: null,
        leaseUntil: null,
        lastError: null,
      },
    });
    sent++;
  }
  return sent;
}
