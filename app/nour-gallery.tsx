"use client";

import { useState } from "react";
import Image from "next/image";
import { tourImage } from "@/lib/visit";
import { Camera, Expand } from "lucide-react";
import { designFor } from "@/lib/nour";
import type { RoomData } from "@/lib/workspace";
import { type T } from "./ui";

export function NourGallery({ room, t }: { room: RoomData; t: T }) {
  const [index, setIndex] = useState(0);
  const design = designFor(room.id);
  if (!design) return null;
  const photos = [
    { image: tourImage(room.id, "bed")!, label: t("Chambre", "غرفة النوم") },
    { image: tourImage(room.id, "bath")!, label: t("Salle de bain", "الحمام") },
    { image: tourImage(room.id, "salon")!, label: t("Salon", "الصالون") },
    { image: tourImage(room.id, "out")!, label: t("Extérieur", "الخارج") },
  ];
  const current = photos[index];
  return (
    <div className="nour-gallery">
      <a
        className="nour-feature"
        href={current.image}
        target="_blank"
        rel="noreferrer"
        aria-label={
          t("Agrandir la photo", "تكبير الصورة") + " · " + current.label
        }
      >
        <div className="room-image">
          <Image
            fill
            unoptimized
            key={current.image}
            src={current.image}
            alt={room.name + " · " + current.label}
            sizes="(max-width:850px) 100vw, 62vw"
          />
        </div>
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
            <div className="room-image">
              <Image
                fill
                unoptimized
                src={image}
                alt=""
                sizes="(max-width:600px) 29vw, 20vw"
              />
            </div>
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
