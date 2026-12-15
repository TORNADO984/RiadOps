import { designFor } from "./nour";
import { db } from "./db";
import { getAccess, propertiesFor } from "./access";
import {
  dayRange,
  localDateTime,
  localDay,
  readiness,
  supervisor,
} from "./domain";

const accountName = { select: { id: true, name: true } } as const;
const photoId = { select: { id: true } } as const;
const actorName = { select: { name: true } } as const;

export async function workspace(
  userId: string,
  propertyId: string,
  report = false,
  subject?: string,
) {
  const { property, role } = await getAccess(db, userId, propertyId);
  const lead = supervisor(role);
  const day = localDay(new Date(), property.timezone);
  const [rooms, activity, grants, properties, members] = await Promise.all([
    db.room.findMany({
      where: {
        propertyId,
        archivedAt: null,
        ...(role === "HOUSEKEEPER"
          ? {
              tasks: {
                some: { assigneeId: userId, status: { not: "APPROVED" } },
              },
            }
          : {}),
        ...(role === "TECHNICIAN"
          ? { tickets: { some: { assigneeId: userId } } }
          : {}),
      },
      orderBy: { number: "asc" },
      include: {
        tasks: {
          where: lead
            ? undefined
            : role === "HOUSEKEEPER"
              ? { assigneeId: userId, status: { not: "APPROVED" } }
              : { id: "" },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: lead ? 8 : 1,
          include: { assignee: accountName, photos: photoId },
        },
        tickets: {
          where: lead
            ? undefined
            : role === "TECHNICIAN"
              ? { assigneeId: userId }
              : { id: "" },
          orderBy: { createdAt: "desc" },
          include: { assignee: accountName, photos: photoId },
        },
      },
    }),
    lead
      ? db.activity.findMany({
          where: {
            propertyId,
            ...(report
              ? { at: dayRange(day, property.timezone) }
              : subject
                ? { OR: [{ roomId: subject }, { subjectId: subject }] }
                : {}),
          },
          orderBy: { at: "desc" },
          take: report || subject ? undefined : 40,
          include: {
            actor: actorName,
            room: { select: { name: true, number: true } },
          },
        })
      : Promise.resolve([]),
    lead
      ? db.propertyGrant.findMany({
          where: { propertyId },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                memberships: {
                  where: { organizationId: property.organizationId },
                  select: { role: true },
                },
              },
            },
          },
        })
      : Promise.resolve([]),
    propertiesFor(userId),
    role === "OWNER"
      ? db.membership.findMany({
          where: { organizationId: property.organizationId },
          select: {
            role: true,
            user: { select: { id: true, name: true, email: true } },
          },
        })
      : Promise.resolve([]),
  ]);
  const ticketIds =
    role === "TECHNICIAN"
      ? rooms.flatMap((room) => (room.tickets ?? []).map((ticket) => ticket.id))
      : [];
  const ownActivity = ticketIds.length
    ? await db.activity.findMany({
        where: {
          propertyId,
          subjectId: {
            in: subject ? ticketIds.filter((id) => id === subject) : ticketIds,
          },
        },
        orderBy: { at: "desc" },
        take: subject ? undefined : 40,
        include: {
          actor: actorName,
          room: { select: { name: true, number: true } },
        },
      })
    : [];
  const events = lead ? activity : ownActivity;
  const dates = [
    ...rooms.flatMap((room) => [
      room.arrival,
      room.departure,
      ...room.tasks.map((task) => task.updatedAt),
    ]),
    ...events.map((event) => event.at),
  ];
  const localDates = Object.fromEntries(
    dates
      .filter((date): date is Date => date !== null)
      .map((date) => [
        date.toISOString(),
        localDateTime(date, property.timezone),
      ]),
  );
  return {
    property: {
      id: property.id,
      name: property.name,
      city: property.city,
      timezone: property.timezone,
      language: property.language,
      demo: property.demo,
      summaryAt: lead ? property.summaryAt : null,
      checklist: lead ? property.checklist : [],
      checklistAr: lead ? property.checklistAr : [],
    },
    properties,
    role,
    organizationName: property.organization.name,
    day,
    localDates,
    rooms: rooms.map((room) => ({
      ...room,
      photo: property.demo ? designFor(room.id)?.room ?? room.photo : null,
      tasks: room.tasks ?? [],
      tickets: room.tickets ?? [],
      readiness: lead
        ? readiness(room.tasks?.[0]?.status, room.tickets ?? [])
        : null,
    })),
    activity: events,
    staff: grants.map(({ user }) => ({
      id: user.id,
      name: user.name,
      role: user.memberships[0]?.role,
    })),
    members,
  };
}

export type Workspace = Awaited<ReturnType<typeof workspace>>;
type Serialized<T> = T extends Date
  ? string
  : T extends (infer E)[]
    ? Serialized<E>[]
    : T extends object
      ? { [K in keyof T]: Serialized<T[K]> }
      : T;
export type WorkspaceData = Serialized<Workspace>;
export type RoomData = WorkspaceData["rooms"][number];
