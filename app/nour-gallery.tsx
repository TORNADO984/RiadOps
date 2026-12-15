"use client";

import { useState } from "react";
import { Camera, Expand } from "lucide-react";
import { designFor } from "@/lib/nour";
import type { RoomData } from "@/lib/workspace";
import { RoomImage, type T } from "./ui";

export function NourGallery({ room, t }: { room: RoomData; t: T }) {
  const [index, setIndex] = useState(0);
  const design = designFor(room.id);
  if (!design) return null;
  const roof = room.zone === "Terrasse";
  const photos = [
    { image: design.room, label: t("Chambre", "غرفة النوم") },
    { image: design.bath, label: t("Salle de bain", "الحمام") },
    {
      image: roof ? "terrace" : "riad-nour",
      label: roof
        ? t("Toit-terrasse", "السطح")
        : t("Cour intérieure", "الفناء الداخلي"),
    },
  ];
  const current = photos[index];
  return (
    <div className="nour-gallery">
      <a
        className="nour-feature"
        href={"/images/" + current.image + ".webp"}
        target="_blank"
        rel="noreferrer"
        aria-label={
          t("Agrandir la photo", "تكبير الصورة") + " · " + current.label
        }
      >
        <RoomImage
          key={current.image}
          photo={current.image}
          alt={room.name + " · " + current.label}
          sizes="(max-width:850px) 100vw, 62vw"
        />
        <span>
          <Expand size={17} />
        </span>
      </a>
      <div className="nour-gallery-track">
        {photos.map(({ image, label }, i) => (
          <button
            type="button"
            key={image}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <RoomImage
              photo={image}
              alt=""
              sizes="(max-width:600px) 29vw, 20vw"
            />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="gallery-caption">
        <Camera size={16} />
        {t("Vues illustratives du riad", "صور توضيحية للرياض")}
      </div>
    </div>
  );
}
