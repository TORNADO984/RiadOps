import "dotenv/config";
import { designs } from "../lib/nour";
import { randomUUID } from "node:crypto";
import { Role, Cleaning } from "../generated/prisma/client";
import { z } from "zod";
import { db } from "../lib/db";
import { auth, demoEmail } from "../lib/auth";
import { fromLocal, localDay } from "../lib/domain";

async function provision(name: string, email: string, password: string) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return existing;
  const id = randomUUID();
  const hashed = await (await auth.$context).password.hash(password);
  return db.user.create({
    data: {
      id,
      name,
      email,
      accounts: {
        create: {
          id: randomUUID(),
          providerId: "credential",
          accountId: id,
          password: hashed,
        },
      },
    },
  });
}
const account = z.object({
  email: z.email(),
  name: z.string().trim().min(1),
  password: z.string().min(10).max(128),
});

async function demo() {
  const password = z
    .string()
    .min(10)
    .max(128)
    .parse(process.env.RIADOPS_DEMO_PASSWORD);
  if (await db.property.findUnique({ where: { id: "riad-nour" } }))
    return console.log("Riad Nour already exists.");
  const people = [
    { name: "Amal Benali", email: demoEmail, role: Role.OWNER },
    {
      name: "Samir Idrissi",
      email: "gestion@riadnour.test",
      role: Role.MANAGER,
    },
    {
      name: "Fatima Zahra",
      email: "fatima@riadnour.test",
      role: Role.HOUSEKEEPER,
    },
    {
      name: "Khadija Alaoui",
      email: "khadija@riadnour.test",
      role: Role.HOUSEKEEPER,
    },
    {
      name: "Amina El Fassi",
      email: "amina@riadnour.test",
      role: Role.HOUSEKEEPER,
    },
    {
      name: "Youssef Taleb",
      email: "maintenance@riadnour.test",
      role: Role.TECHNICIAN,
    },
  ];
  const ids = await Promise.all(
    people.map(
      async (person) =>
        (await provision(person.name, person.email, password)).id,
    ),
  );
  const timezone = "Africa/Casablanca";
  const day = localDay(new Date(), timezone);
  const at = (time: string) => fromLocal(day + "T" + time, timezone)!;
  const activityAt = (minutes: number) =>
    new Date(Date.now() - minutes * 60_000);
  const names = designs.map((design) => design.name);
  const statuses: Cleaning[] = [
    "APPROVED",
    "INSPECTION",
    "IN_PROGRESS",
    "TODO",
    "APPROVED",
    "REWORK",
    "APPROVED",
    "IN_PROGRESS",
    "APPROVED",
    "APPROVED",
    "APPROVED",
    "APPROVED",
  ];
  const cleaners = [2, 3, 2, 4, 4, 3, 4, 2, 4, 3, 4, 3];
  await db.$transaction(async (tx) => {
    await tx.organization.create({
      data: {
        id: "demo-org",
        name: "Maison Nour",
        members: {
          create: people.map((person, i) => ({
            role: person.role,
            userId: ids[i],
          })),
        },
      },
    });
    const property = await tx.property.create({
      data: {
        id: "riad-nour",
        organizationId: "demo-org",
        name: "Riad Nour",
        city: "Marrakech",
        demo: true,
        summaryAt: "18:00",
        grants: { create: ids.slice(1).map((userId) => ({ userId })) },
      },
    });
    for (let i = 0; i < names.length; i++) {
      const room = await tx.room.create({
        data: {
          id: "nour-" + (i + 101),
          propertyId: property.id,
          name: names[i],
          number: String(i + 101),
          zone: i < 4 ? "Patio" : i < 8 ? "Étage 1" : "Terrasse",
          photo: designs[i].room,
          arrival:
            i < 5 ? at(["14:00", "14:30", "15:00", "16:00", "17:00"][i]) : null,
          departure: i > 7 ? at("11:00") : null,
          occupancy: i > 9 ? "OCCUPIED" : "VACANT",
          instructions:
            "Aérer les pièces puis essuyer le tadelakt avec un chiffon doux. Déposer deux bouteilles d’eau sur le plateau.",
          equipment:
            "Climatisation, coffre-fort, plateau à thé et sèche-cheveux.",
        },
      });
      const status = statuses[i];
      const task = await tx.task.create({
        data: {
          roomId: room.id,
          status,
          assigneeId: ids[cleaners[i]],
          checklist: property.checklist,
          checklistAr: property.checklistAr,
          checked:
            status === "APPROVED" || status === "INSPECTION"
              ? [0, 1, 2, 3]
              : status === "IN_PROGRESS"
                ? [0, 1]
                : [],
          reworkReason:
            status === "REWORK"
              ? "Vérifier les serviettes de la salle de bain."
              : undefined,
          createdAt: activityAt(170 + i),
        },
      });
      await tx.activity.create({
        data: {
          propertyId: property.id,
          roomId: room.id,
          subjectId: task.id,
          actorId: ids[1],
          event: "assigned",
          detail: people[cleaners[i]].name,
          at: activityAt(170 + i),
        },
      });
      if (status !== "TODO")
        await tx.activity.create({
          data: {
            propertyId: property.id,
            roomId: room.id,
            subjectId: task.id,
            actorId:
              ids[
                status === "APPROVED" || status === "REWORK" ? 1 : cleaners[i]
              ],
            event: {
              APPROVED: "approve",
              REWORK: "rework",
              INSPECTION: "submit",
              IN_PROGRESS: "start",
            }[status],
            at: activityAt(23 + i * 6),
          },
        });
      if (i === 0 || i === 7 || i === 8) {
        const title = [
          "Fuite sous le lavabo",
          "Applique à remplacer",
          "Réglage de la climatisation",
        ][i === 0 ? 0 : i - 6];
        const ticket = await tx.ticket.create({
          data: {
            roomId: room.id,
            title,
            description:
              i === 0
                ? "Une fuite est visible sous le lavabo. Couper l’arrivée d’eau avant toute intervention."
                : "Vérifier l’équipement lors de la prochaine intervention.",
            blocking: i === 0,
            priority: i === 0 ? "URGENT" : "NORMAL",
            assigneeId: ids[5],
            status: i === 7 ? "WORKING" : "OPEN",
          },
        });
        await tx.activity.create({
          data: {
            propertyId: property.id,
            roomId: room.id,
            subjectId: ticket.id,
            actorId: ids[2],
            event: "issue",
            detail: title,
            at: activityAt(i === 0 ? 8 : 100 + i),
          },
        });
      }
    }
  });
  console.log("Riad Nour provisioned with 12 fictional rooms.");
}

async function owner() {
  const user = account.parse({
    name: process.env.OWNER_NAME,
    email: process.env.OWNER_EMAIL?.trim().toLowerCase(),
    password: process.env.OWNER_PASSWORD,
  });
  const { id } = await provision(user.name, user.email, user.password);
  if (await db.membership.findFirst({ where: { userId: id } }))
    throw new Error("This account already belongs to an organization.");
  const property = z
    .object({ name: z.string().trim().min(1), city: z.string().trim().min(1) })
    .parse({
      name: process.env.PROPERTY_NAME,
      city: process.env.PROPERTY_CITY,
    });
  const org = await db.organization.create({
    data: {
      name: process.env.ORGANIZATION_NAME?.trim() || property.name,
      members: { create: { userId: id, role: "OWNER" } },
      properties: { create: property },
    },
  });
  console.log("Organization created. ID:", org.id);
}

async function staff() {
  const person = account.parse({
    name: process.env.STAFF_NAME,
    email: process.env.STAFF_EMAIL?.trim().toLowerCase(),
    password: process.env.STAFF_PASSWORD,
  });
  const role = z
    .enum(["MANAGER", "HOUSEKEEPER", "TECHNICIAN"])
    .parse(process.env.STAFF_ROLE);
  const organizationId = z.string().min(1).parse(process.env.ORGANIZATION_ID);
  const property = process.env.PROPERTY_ID
    ? await db.property.findFirstOrThrow({
        where: { id: process.env.PROPERTY_ID, organizationId },
      })
    : undefined;
  const user = await provision(person.name, person.email, person.password);
  await db.$transaction(async (tx) => {
    await tx.membership.create({
      data: { organizationId, userId: user.id, role },
    });
    if (property)
      await tx.propertyGrant.create({
        data: { propertyId: property.id, userId: user.id },
      });
  });
  console.log("Team account created.");
}

const mode = process.argv[2];
Promise.resolve()
  .then(() => {
    if (mode === "demo") return demo();
    if (mode === "owner") return owner();
    if (mode === "staff") return staff();
    throw new Error("Expected demo, owner or staff.");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
