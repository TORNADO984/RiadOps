import assert from "node:assert/strict";
import test from "node:test";
import {
  canReadTask,
  canReadTicket,
  cleaningNext,
  csvCell,
  dayRange,
  fromLocal,
  readiness,
  repairNext,
} from "../lib/domain";
import { preparePhotos } from "../lib/photos";

test("readiness depends separately on approval and confirmed maintenance closure", () => {
  assert.equal(
    readiness("APPROVED", [{ blocking: true, status: "RESOLVED" }]),
    "BLOCKED",
  );
  assert.equal(
    readiness("IN_PROGRESS", [{ blocking: true, status: "CLOSED" }]),
    "IN_PROGRESS",
  );
  assert.equal(
    readiness("APPROVED", [{ blocking: true, status: "CLOSED" }]),
    "READY",
  );
  assert.equal(
    readiness("APPROVED", [{ blocking: false, status: "OPEN" }]),
    "READY",
  );
  assert.equal(readiness(undefined, []), "TODO");
});
test("assigned staff cannot approve work or cross role boundaries", () => {
  assert.equal(canReadTask("HOUSEKEEPER", "a", "b"), false);
  assert.equal(canReadTask("HOUSEKEEPER", "a", "a"), true);
  assert.equal(canReadTicket("HOUSEKEEPER", "a", "a"), false);
  assert.equal(canReadTicket("TECHNICIAN", "a", "a"), true);
  assert.equal(cleaningNext("INSPECTION", "approve", "HOUSEKEEPER"), null);
  assert.equal(cleaningNext("INSPECTION", "rework", "MANAGER"), "REWORK");
  assert.equal(cleaningNext("REWORK", "start", "HOUSEKEEPER"), "IN_PROGRESS");
  assert.equal(repairNext("RESOLVED", "close", "TECHNICIAN"), null);
  assert.equal(repairNext("OPEN", "close", "MANAGER"), null);
  assert.equal(repairNext("RESOLVED", "close", "OWNER"), "CLOSED");
});
test("CSV neutralizes spreadsheet formulas and escapes quotes", () => {
  assert.equal(csvCell('  =HYPERLINK("x")'), '"\'  =HYPERLINK(""x"")"');
  assert.equal(csvCell("\tcommand"), '"\'\tcommand"');
  assert.equal(csvCell("Suite Ambre"), '"Suite Ambre"');
});
test("Casablanca local days and ambiguous wall-clock inputs", () => {
  const range = dayRange("2026-12-14", "Africa/Casablanca");
  const midday = fromLocal("2026-12-14T12:30", "Africa/Casablanca");
  assert.ok(midday && midday > range.gte && midday < range.lt);
  assert.throws(() => fromLocal("2026-99-99T12:30", "Africa/Casablanca"));
  assert.throws(() => fromLocal("2026-10-25T02:30", "Europe/Paris"));
});
test("image decoding rejects disguised non-raster files and request count overages", async () => {
  const fake = new File(["<svg/>"], "fake.png", { type: "image/png" });
  await assert.rejects(preparePhotos([fake]), /photoType/);
  await assert.rejects(preparePhotos([fake, fake, fake, fake]), /photoLimit/);
});
