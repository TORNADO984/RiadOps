import { designFor, designs } from "./nour";

export const views = ["bed", "bath", "salon", "out"] as const;
export type PhotoView = (typeof views)[number];
export function tourImage(id: string, view: PhotoView | "sphere") {
  if (!designFor(id)) return;
  const suffix = view === "sphere" ? "" : "-" + view;
  return "/nour/tour/" + id.slice(5) + suffix + ".webp";
}
export function roomPhoto(photo: string) {
  const slot = designs.findIndex((d) => d.room === photo || d.bath === photo);
  if (slot < 0) return "/images/" + photo + ".webp";
  return tourImage(
    "nour-" + (101 + slot),
    designs[slot].bath === photo ? "bath" : "bed",
  )!;
}
export const courtyardPhotos = [
  "tour/patio",
  "courtyard",
  "garden",
  "aerial",
  "roof",
].map((key) => "/nour/" + key + ".webp");
