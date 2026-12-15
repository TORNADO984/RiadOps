import "dotenv/config";
import nodemailer from "nodemailer";
import { setTimeout as delay } from "node:timers/promises";
import { db } from "../lib/db";
import { enqueueSummaries, sendPending } from "../lib/summaries";

const port = Number(process.env.SMTP_PORT ?? 1025);
const smtp = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "127.0.0.1",
  port,
  secure: process.env.SMTP_SECURE === "true",
  requireTLS: process.env.SMTP_REQUIRE_TLS === "true",
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    : undefined,
  connectionTimeout: 15_000,
  greetingTimeout: 15_000,
  socketTimeout: 35_000,
});
const control = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => control.abort());
async function run() {
  const once = process.argv.includes("--once");
  do {
    try {
      await enqueueSummaries();
      const sent = await sendPending((job) =>
        smtp.sendMail({
          from: process.env.SMTP_FROM ?? "RiadOps <ops@riadops.test>",
          to: job.recipient,
          subject: job.subject,
          text: job.payload,
          messageId: "<" + job.id + "@riadops.local>",
        }),
      );
      if (sent || once) console.log("Manager summaries sent:", sent);
    } catch (error) {
      console.error(error);
      if (once) process.exitCode = 1;
    }
    if (!once)
      await delay(30_000, undefined, { signal: control.signal }).catch(
        () => {},
      );
  } while (!once && !control.signal.aborted);
}
void run().finally(() => db.$disconnect());
