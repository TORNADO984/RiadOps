import {
  Prisma,
  Priority,
  Occupancy,
  type Repair,
} from "../generated/prisma/client";
import { z } from "zod";
import { db } from "./db";
import { getAccess, OpsError, requireAssignee, requireRole } from "./access";
import {
  canReadTask,
  canReadTicket,
  cleaningNext,
  fromLocal,
  repairNext,
  supervisor,
} from "./domain";

const id = z.string().min(1).max(100);
const version = z.number().int().nonnegative();
const text = (max = 2000) => z.string().trim().max(max);
const line = (max = 100) => text(max).min(1);
const timezone = line(80).refine((value) => {
  try {
    new Intl.DateTimeFormat("fr", { timeZone: value });
    return true;
  } catch {
    return false;
  }
});
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const dateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  .or(z.literal(""))
  .optional();
const info = {
  number: line(12),
  name: line(),
  zone: line(),
  instructions: text().optional(),
  equipment: text().optional(),
};
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("assign"), roomId: id, assignee: id, version }),
  z.object({
    action: z.literal("clean"),
    taskId: id,
    version,
    intent: z.enum(["start", "save", "submit", "approve", "rework"]),
    checked: z.array(z.number().int().nonnegative()).max(40).optional(),
    note: text().optional(),
  }),
  z.object({
    action: z.literal("issue"),
    requestId: z.uuid(),
    roomId: id,
    title: line(120),
    description: line(2000),
    priority: z.enum(Priority),
    blocking: z.boolean(),
    assignee: id.optional(),
  }),
  z.object({
    action: z.literal("repair"),
    ticketId: id,
    version,
    intent: z.enum(["work", "resolve", "close", "comment", "dispatch"]),
    note: text().optional(),
    assignee: id.nullable().optional(),
    blocking: z.boolean().optional(),
    priority: z.enum(Priority).optional(),
  }),
  z.object({ action: z.literal("roomCreate"), ...info }),
  z.object({ action: z.literal("roomEdit"), roomId: id, version, ...info }),
  z.object({
    action: z.literal("schedule"),
    roomId: id,
    version,
    occupancy: z.enum(Occupancy),
    arrival: dateTime,
    departure: dateTime,
  }),
  z.object({ action: z.literal("archive"), roomId: id, version }),
  z.object({
    action: z.literal("property"),
    name: line(),
    city: line(),
    timezone,
    language: z.enum(["fr", "ar"]),
    summaryAt: time.or(z.literal("")),
  }),
  z.object({ action: z.literal("propertyCreate"), name: line(), city: line() }),
  z
    .object({
      action: z.literal("template"),
      checklist: z.array(line(180)).min(1).max(40),
      checklistAr: z.array(line(180)).min(1).max(40),
    })
    .refine((value) => value.checklist.length === value.checklistAr.length),
  z.object({
    action: z.literal("member"),
    userId: id,
    role: z.enum(["MANAGER", "HOUSEKEEPER", "TECHNICIAN"]),
    grant: z.boolean(),
  }),
  z.object({ action: z.literal("organization"), name: line() }),
]);
export const parseOperation = (raw: unknown) => {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new OpsError("invalid");
  return parsed.data;
};
type Operation = z.infer<typeof schema>;

function ensureUpdated(count: number) {
  if (count !== 1) throw new OpsError("conflict", 409);
}

export async function operate(
  userId: string,
  propertyId: string,
  operation: Operation,
  paths: string[] = [],
) {
  if (
    paths.length &&
    !(
      operation.action === "issue" ||
      (operation.action === "clean" &&
        ["save", "submit"].includes(operation.intent)) ||
      (operation.action === "repair" &&
        ["comment", "resolve"].includes(operation.intent))
    )
  )
    throw new OpsError("invalid");
  const photos = paths.length
    ? { create: paths.map((path) => ({ path })) }
    : undefined;
  try {
    return await db.$transaction(
      async (tx) => {
        const { property, role } = await getAccess(tx, userId, propertyId);
        const o = operation;
        const log = (
          event: string,
          roomId?: string,
          subjectId?: string,
          detail?: string,
        ) =>
          tx.activity.create({
            data: {
              propertyId,
              actorId: userId,
              roomId,
              subjectId,
              event,
              detail,
            },
          });
        const active = { propertyId, archivedAt: null };
        const findRoom = async (roomId: string) => {
          const room = await tx.room.findFirst({
            where: { id: roomId, ...active },
          });
          if (!room) throw new OpsError("notFound", 404);
          return room;
        };
        const updateRoom = async (
          roomId: string,
          expected: number,
          data: Prisma.RoomUpdateManyMutationInput,
        ) =>
          ensureUpdated(
            (
              await tx.room.updateMany({
                where: { id: roomId, ...active, version: expected },
                data: { ...data, version: { increment: 1 } },
              })
            ).count,
          );
        switch (o.action) {
          case "assign": {
            requireRole(role, "supervisor");
            await requireAssignee(tx, property, o.assignee, "HOUSEKEEPER");
            await updateRoom(o.roomId, o.version, {});
            const current = await tx.task.findFirst({
              where: { roomId: o.roomId },
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            });
            if (
              current &&
              ["IN_PROGRESS", "INSPECTION"].includes(current.status)
            )
              throw new OpsError("activeTask");
            if (
              current &&
              current.status !== "APPROVED" &&
              current.assigneeId === o.assignee
            )
              throw new OpsError("activeTask");
            const task =
              current && current.status !== "APPROVED"
                ? await tx.task.update({
                    where: { id: current.id, version: current.version },
                    data: { assigneeId: o.assignee, version: { increment: 1 } },
                  })
                : await tx.task.create({
                    data: {
                      roomId: o.roomId,
                      assigneeId: o.assignee,
                      checklist: property.checklist,
                      checklistAr: property.checklistAr,
                      checked: [],
                    },
                  });
            await log(
              "assigned",
              o.roomId,
              task.id,
              (await tx.user.findUniqueOrThrow({ where: { id: o.assignee } }))
                .name,
            );
            return { id: task.id };
          }
          case "clean": {
            const task = await tx.task.findFirst({
              where: { id: o.taskId, room: active },
              include: { _count: { select: { photos: true } } },
            });
            if (!task || !canReadTask(role, userId, task.assigneeId))
              throw new OpsError("permission", 403);
            const status = cleaningNext(task.status, o.intent, role);
            if (!status) throw new OpsError("conflict", 409);
            if (o.intent === "rework" && !o.note) throw new OpsError("reason");
            const checked = o.checked ? [...new Set(o.checked)] : task.checked;
            if (
              checked.some((index) => index >= task.checklist.length) ||
              (o.intent === "submit" &&
                checked.length !== task.checklist.length)
            )
              throw new OpsError("checklist");
            if (task._count.photos + paths.length > 9)
              throw new OpsError("photoLimit");
            const editing = o.intent === "save" || o.intent === "submit";
            await tx.task.update({
              where: { id: task.id, version: o.version },
              data: {
                status,
                version: { increment: 1 },
                checked: editing
                  ? checked
                  : o.intent === "rework"
                    ? []
                    : undefined,
                note: editing ? o.note : undefined,
                reworkReason: o.intent === "rework" ? o.note : undefined,
                photos,
              },
            });
            if (o.intent !== "save")
              await log(o.intent, task.roomId, task.id, o.note);
            return { id: task.id };
          }
          case "issue": {
            const room = await findRoom(o.roomId);
            if (!supervisor(role)) {
              const task = await tx.task.findFirst({
                where: { roomId: room.id },
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
              });
              if (
                role !== "HOUSEKEEPER" ||
                task?.assigneeId !== userId ||
                task.status === "APPROVED"
              )
                throw new OpsError("permission", 403);
              if (o.assignee) throw new OpsError("permission", 403);
            }
            const key =
              userId + ":" + propertyId + ":" + room.id + ":" + o.requestId;
            const existing = await tx.issueRequest.findUnique({
              where: { key },
            });
            if (existing) return { id: existing.ticketId, replayed: true };
            if (o.assignee)
              await requireAssignee(tx, property, o.assignee, "TECHNICIAN");
            await updateRoom(room.id, room.version, {});
            const ticket = await tx.ticket.create({
              data: {
                roomId: room.id,
                title: o.title,
                description: o.description,
                priority: o.priority,
                blocking: o.blocking,
                assigneeId: o.assignee,
                photos,
              },
            });
            await tx.issueRequest.create({
              data: { key, ticketId: ticket.id },
            });
            await log("issue", room.id, ticket.id, ticket.title);
            return { id: ticket.id };
          }
          case "repair": {
            const ticket = await tx.ticket.findFirst({
              where: { id: o.ticketId, room: { propertyId } },
              include: { _count: { select: { photos: true } } },
            });
            if (!ticket || !canReadTicket(role, userId, ticket.assigneeId))
              throw new OpsError("permission", 403);
            if (ticket.status === "CLOSED") throw new OpsError("conflict", 409);
            if (ticket._count.photos + paths.length > 9)
              throw new OpsError("photoLimit");
            let status: Repair = ticket.status;
            let assigneeId: string | null | undefined;
            if (o.intent === "dispatch") {
              requireRole(role, "supervisor");
              if (o.assignee)
                await requireAssignee(tx, property, o.assignee, "TECHNICIAN");
              assigneeId = o.assignee;
            } else if (o.intent === "comment") {
              if (!o.note && !paths.length) throw new OpsError("reason");
            } else {
              const next = repairNext(status, o.intent, role);
              if (!next) throw new OpsError("conflict", 409);
              status = next;
            }
            await tx.ticket.update({
              where: { id: ticket.id, version: o.version },
              data: {
                status,
                assigneeId,
                photos,
                version: { increment: 1 },
                blocking: o.intent === "dispatch" ? o.blocking : undefined,
                priority: o.intent === "dispatch" ? o.priority : undefined,
              },
            });
            await log(o.intent, ticket.roomId, ticket.id, o.note);
            return { id: ticket.id };
          }
          case "roomCreate": {
            requireRole(role, "owner");
            const room = await tx.room.create({
              data: {
                propertyId,
                number: o.number,
                name: o.name,
                zone: o.zone,
                instructions: o.instructions,
                equipment: o.equipment,
              },
            });
            await log("roomCreate", room.id);
            return { id: room.id };
          }
          case "roomEdit": {
            requireRole(role, "owner");
            await updateRoom(o.roomId, o.version, {
              number: o.number,
              name: o.name,
              zone: o.zone,
              instructions: o.instructions,
              equipment: o.equipment,
            });
            await log("roomEdit", o.roomId);
            break;
          }
          case "schedule": {
            requireRole(role, "supervisor");
            let arrival, departure;
            try {
              arrival = fromLocal(o.arrival, property.timezone);
              departure = fromLocal(o.departure, property.timezone);
            } catch {
              throw new OpsError("date");
            }
            await updateRoom(o.roomId, o.version, {
              occupancy: o.occupancy,
              arrival,
              departure,
            });
            await log("schedule", o.roomId);
            break;
          }
          case "archive": {
            requireRole(role, "owner");
            await updateRoom(o.roomId, o.version, { archivedAt: new Date() });
            const pending = await tx.task.count({
              where: { roomId: o.roomId, status: { not: "APPROVED" } },
            });
            const open = await tx.ticket.count({
              where: { roomId: o.roomId, status: { not: "CLOSED" } },
            });
            if (pending || open) throw new OpsError("archiveActive");
            await log("archive", o.roomId);
            break;
          }
          case "property": {
            requireRole(role, "supervisor");
            if (
              role !== "OWNER" &&
              (property.name !== o.name ||
                property.city !== o.city ||
                property.timezone !== o.timezone)
            )
              throw new OpsError("permission", 403);
            await tx.property.update({
              where: { id: propertyId },
              data: {
                name: o.name,
                city: o.city,
                timezone: o.timezone,
                language: o.language,
                summaryAt: o.summaryAt || null,
              },
            });
            await log("property");
            break;
          }
          case "propertyCreate": {
            requireRole(role, "owner");
            const created = await tx.property.create({
              data: {
                organizationId: property.organizationId,
                name: o.name,
                city: o.city,
              },
            });
            await log("propertyCreate", undefined, created.id, created.name);
            return { id: created.id };
          }
          case "template": {
            requireRole(role, "supervisor");
            await tx.property.update({
              where: { id: propertyId },
              data: { checklist: o.checklist, checklistAr: o.checklistAr },
            });
            await log("template");
            break;
          }
          case "member": {
            requireRole(role, "owner");
            const member = await tx.membership.findUnique({
              where: {
                organizationId_userId: {
                  organizationId: property.organizationId,
                  userId: o.userId,
                },
              },
            });
            if (!member || member.role === "OWNER")
              throw new OpsError("permission", 403);
            if (member.role !== o.role || !o.grant) {
              const propertyFilter =
                member.role !== o.role
                  ? { organizationId: property.organizationId }
                  : { id: propertyId };
              const activeTasks = await tx.task.count({
                where: {
                  assigneeId: o.userId,
                  status: { not: "APPROVED" },
                  room: { archivedAt: null, property: propertyFilter },
                },
              });
              const activeTickets = await tx.ticket.count({
                where: {
                  assigneeId: o.userId,
                  status: { not: "CLOSED" },
                  room: { property: propertyFilter },
                },
              });
              if (activeTasks || activeTickets)
                throw new OpsError("activeTask");
            }
            await tx.membership.update({
              where: {
                organizationId_userId: {
                  organizationId: property.organizationId,
                  userId: o.userId,
                },
              },
              data: { role: o.role },
            });
            if (o.grant)
              await tx.propertyGrant.upsert({
                where: { propertyId_userId: { propertyId, userId: o.userId } },
                create: { propertyId, userId: o.userId },
                update: {},
              });
            else
              await tx.propertyGrant.deleteMany({
                where: { propertyId, userId: o.userId },
              });
            await log("member", undefined, o.userId);
            break;
          }
          case "organization": {
            requireRole(role, "owner");
            await tx.organization.update({
              where: { id: property.organizationId },
              data: { name: o.name },
            });
            await log("organization");
            break;
          }
        }
        return { id: null };
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") throw new OpsError("duplicate", 409);
      if (error.code === "P2034" || error.code === "P2025")
        throw new OpsError("conflict", 409);
    }
    throw error;
  }
}
