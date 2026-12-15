import { auth, demoAllowed, demoEmail } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000")
    .origin;
  if (
    !demoAllowed() ||
    request.headers.get("origin") !== origin ||
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname)
  ) {
    return Response.json({ error: "permission" }, { status: 403 });
  }
  const user = await db.user.findUnique({
    where: { email: demoEmail },
    select: { memberships: { select: { organizationId: true } } },
  });
  if (
    user?.memberships.length !== 1 ||
    user.memberships[0].organizationId !== "demo-org"
  )
    return Response.json({ error: "notFound" }, { status: 404 });
  return auth.api.signInEmail({
    body: { email: demoEmail, password: process.env.RIADOPS_DEMO_PASSWORD! },
    headers: request.headers,
    asResponse: true,
  });
}
