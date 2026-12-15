import type { Prisma, Role } from "../generated/prisma/client";
import { auth } from "./auth";
import { db } from "./db";
import { supervisor } from "./domain";

export class OpsError extends Error {
  constructor(
    public code: string,
    public status = 422,
  ) {
    super(code);
  }
}

export async function identity(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  if (!session) throw new OpsError("auth", 401);
  return session.user;
}

export function propertyScope(userId: string): Prisma.PropertyWhereInput {
  return {
    organization: { members: { some: { userId } } },
    OR: [
      { organization: { members: { some: { userId, role: "OWNER" } } } },
      { grants: { some: { userId } } },
    ],
  };
}

export async function getAccess(
  client: Prisma.TransactionClient,
  userId: string,
  propertyId: string,
) {
  const property = await client.property.findFirst({
    where: { id: propertyId, ...propertyScope(userId) },
    include: {
      organization: {
        select: {
          name: true,
          members: { where: { userId }, select: { role: true } },
        },
      },
    },
  });
  const role = property?.organization.members[0]?.role;
  if (!property || !role) throw new OpsError("permission", 403);
  return { property, role };
}

export function requireRole(role: Role, level: "supervisor" | "owner") {
  if (level === "owner" ? role !== "OWNER" : !supervisor(role))
    throw new OpsError("permission", 403);
}

export async function requireAssignee(
  client: Prisma.TransactionClient,
  property: { id: string; organizationId: string },
  userId: string,
  role: Role,
) {
  const person = await client.propertyGrant.findFirst({
    where: {
      propertyId: property.id,
      userId,
      user: {
        memberships: {
          some: { organizationId: property.organizationId, role },
        },
      },
    },
  });
  if (!person) throw new OpsError("assignee");
}

export async function propertiesFor(userId: string) {
  return db.property.findMany({
    where: propertyScope(userId),
    select: { id: true, name: true, city: true },
    orderBy: { name: "asc" },
  });
}
