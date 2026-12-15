import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";

export const demoEmail = "direction@riadnour.test";
export const demoAllowed = () =>
  process.env.RIADOPS_DEMO === "true" &&
  Boolean(process.env.RIADOPS_DEMO_PASSWORD) &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").hostname,
  );
export const auth = betterAuth({
  appName: "RiadOps",
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
  },
  rateLimit: { enabled: true },
});
