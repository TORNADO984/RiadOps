import { Temporal } from "@js-temporal/polyfill";
import type { Cleaning, Repair, Role } from "../generated/prisma/client";

export const supervisor = (role: Role) =>
  role === "OWNER" || role === "MANAGER";
export const canReadTask = (
  role: Role,
  user: string,
  assignee: string | null,
) => supervisor(role) || (role === "HOUSEKEEPER" && user === assignee);
export const canReadTicket = (
  role: Role,
  user: string,
  assignee: string | null,
) => supervisor(role) || (role === "TECHNICIAN" && user === assignee);

export function readiness(
  status: Cleaning | undefined,
  tickets: { blocking: boolean; status: Repair }[],
) {
  if (tickets.some((ticket) => ticket.blocking && ticket.status !== "CLOSED"))
    return "BLOCKED";
  return status === "APPROVED" ? "READY" : (status ?? "TODO");
}

export function cleaningNext(status: Cleaning, intent: string, role: Role) {
  if (role === "HOUSEKEEPER") {
    if (intent === "start" && (status === "TODO" || status === "REWORK"))
      return "IN_PROGRESS";
    if (intent === "submit" && status === "IN_PROGRESS") return "INSPECTION";
    if (intent === "save" && status === "IN_PROGRESS") return "IN_PROGRESS";
  }
  if (supervisor(role) && status === "INSPECTION") {
    if (intent === "approve") return "APPROVED";
    if (intent === "rework") return "REWORK";
  }
  return null;
}

export function repairNext(status: Repair, intent: string, role: Role) {
  if (role === "TECHNICIAN") {
    if (intent === "work" && status === "OPEN") return "WORKING";
    if (intent === "resolve" && (status === "OPEN" || status === "WORKING"))
      return "RESOLVED";
  }
  return supervisor(role) && intent === "close" && status === "RESOLVED"
    ? "CLOSED"
    : null;
}

export function localDay(instant: Date, timezone: string) {
  return Temporal.Instant.fromEpochMilliseconds(instant.getTime())
    .toZonedDateTimeISO(timezone)
    .toPlainDate()
    .toString();
}

export function localTime(instant: Date, timezone: string) {
  return Temporal.Instant.fromEpochMilliseconds(instant.getTime())
    .toZonedDateTimeISO(timezone)
    .toPlainTime()
    .toString({ smallestUnit: "minute" });
}

export function localDateTime(instant: Date, timezone: string) {
  return Temporal.Instant.fromEpochMilliseconds(instant.getTime())
    .toZonedDateTimeISO(timezone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}

export function dayRange(day: string, timezone: string) {
  const date = Temporal.PlainDate.from(day);
  const toInstant = (value: Temporal.PlainDate) =>
    new Date(value.toZonedDateTime(timezone).epochMilliseconds);
  return { gte: toInstant(date), lt: toInstant(date.add({ days: 1 })) };
}

export function fromLocal(value: string | undefined, timezone: string) {
  return value
    ? new Date(
        Temporal.PlainDateTime.from(value).toZonedDateTime(timezone, {
          disambiguation: "reject",
        }).epochMilliseconds,
      )
    : null;
}

export function csvCell(value: unknown) {
  const raw = String(value ?? "");
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}
