"use client";

import { LightSwitch } from "./daylight";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  X,
  Play,
  Menu,
  Plus,
  ScanEye,
  Pause,
} from "lucide-react";
import { designs } from "@/lib/nour";
import "./maison.css";

const Walk = dynamic(() => import("./walk").then((m) => m.Walk), {
  ssr: false,
});
const rooms = designs.map((d, i) => ({
  ...d,
  id: "nour-" + (101 + i),
  number: String(101 + i),
}));
const scenes = [
  ["courtyard", "Le patio", "court"],
  ["aerial", "La médina", "approach"],
  ["ambre", "Suite Ambre", "suite"],
  ["night", "La nuit", ""],
];
const floors = ["Rez-de-chaussée", "Premier étage", "Toit-terrasse"];
const gallery = [
  ["garden", "Le jardin des orangers"],
  ["spa", "Le hammam"],
  ["roof", "Les terrasses"],
  ["night", "Le patio de nuit"],
  ["ambre", "Suite Ambre"],
  ["aerial", "La médina"],
];
const film = [1, 0, 2];
const src = (name: string) => "/nour/" + name + ".webp";
function Photo({
  name,
  alt = "",
  priority = false,
}: {
  name: string;
  alt?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={src(name)}
      alt={alt}
      fill
      unoptimized
      priority={priority}
      className="n-photo"
      draggable={false}
    />
  );
}
function Seal() {
  return (
    <svg
      width="44"
      height="48"
      viewBox="0 0 48 52"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden
    >
      <path d="M4 46V24Q4 12 24 3Q44 12 44 24V46ZM8 46V25Q8 14 24 7Q40 14 40 25V46" />
      <path d="M24 15L27 21L34 19L32 26L38 29L32 32L34 39L27 37L24 43L21 37L14 39L16 32L10 29L16 26L14 19L21 21Z" />
      <path d="M24 15V43M10 29H38M14 19L34 39M14 39L34 19" />
    </svg>
  );
}
function Overlay({
  children,
  close,
  label,
}: {
  children: ReactNode;
  close: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog className="n-overlay" aria-label={label} ref={ref} onCancel={close}>
      {children}
      <button aria-label="Fermer" className="n-circle n-close" onClick={close}>
        <X />
      </button>
    </dialog>
  );
}
function Arrows({ step }: { step: (d: number) => void }) {
  return (
    <div className="n-arrows">
      {[-1, 1].map((d) => (
        <button
          key={d}
          className="n-circle"
          aria-label={d < 0 ? "Précédent" : "Suivant"}
          onClick={() => step(d)}
        >
          {d < 0 ? <ArrowLeft /> : <ArrowRight />}
        </button>
      ))}
    </div>
  );
}
export function Maison() {
  const [approaching, approach] = useState(false);
  const [scene, change] = useState(0);
  const [floor, select] = useState(0);
  const [suite, enter] = useState<number | null>(null);
  const [slide, show] = useState<number | null>(null);
  const [clip, play] = useState<number | null>(null);
  const [tour, visit] = useState<string | null>(null);
  const [menu, toggle] = useState(false);
  const [motion, animate] = useState(false);
  const [visible, observe] = useState(true);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => animate(!pref.matches);
    update();
    pref.addEventListener("change", update);
    const io = new IntersectionObserver(([e]) => observe(e.isIntersecting));
    io.observe(hero.current!);
    return () => {
      io.disconnect();
      pref.removeEventListener("change", update);
    };
  }, []);
  const active = rooms.slice(floor * 4, floor * 4 + 4);
  const room = suite === null ? null : rooms[suite];
  const [photo, title, video] = scenes[scene];
  const playing =
    motion &&
    visible &&
    tour === null &&
    clip === null &&
    slide === null &&
    !room;
  return (
    <main className="maison" dir="ltr" lang="fr">
      <section className="n-hero" id="accueil" ref={hero}>
        <div className="n-back" key={scene}>
          <Photo name={photo} alt={title + " · Riad Nour"} priority />
          {playing && video && (
            <video
              autoPlay
              muted
              loop
              playsInline
              poster={src(photo)}
              src={"/nour/" + video + ".mp4"}
              onError={() => animate(false)}
            />
          )}
        </div>
        <header className="n-head">
          <a className="n-brand" href="#accueil">
            <Seal />
            Riad Nour
          </a>
          <nav className={menu ? "is-open" : ""} onClick={() => toggle(false)}>
            <a href="#maison">Le riad</a>
            <a href="#suites">Chambres & suites</a>
            <a href="#galerie">Galerie</a>
          </nav>
          <Link prefetch={false} className="n-staff" href="/?staff=1">
            Espace équipe <ArrowUpRight size={16} />
          </Link>
          <button
            className="n-mobile"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </header>
        <div className="n-intro">
          <div className="n-kicker">Marrakech · Maroc</div>
          <h1>Riad Nour</h1>
          <div className="n-actions">
            <a
              className="n-action"
              href="#maison"
              onClick={() => approach(motion)}
            >
              Explorer le riad <ArrowDown size={17} />
            </a>
            <button className="n-link" onClick={() => play(0)}>
              <span className="n-circle">
                <Play fill="currentColor" />
              </span>
              Voir le film
            </button>
          </div>
        </div>
        <div className="n-bottom">
          <div className="n-scene">
            <Arrows
              step={(d) => change((scene + d + scenes.length) % scenes.length)}
            />
            <span aria-live="polite">
              0{scene + 1} <i /> {title}
            </span>
          </div>
          <div className="n-shots">
            {scenes.map(([id, name], i) => (
              <button
                key={id}
                aria-label={name}
                aria-pressed={i === scene}
                onClick={() => change(i)}
              >
                <Photo name={id} />
              </button>
            ))}
          </div>
          {video && (
            <button
              className="n-motion n-circle"
              onClick={() => animate(!motion)}
              aria-label={motion ? "Pause" : "Animer"}
            >
              {motion ? <Pause /> : <Play />}
            </button>
          )}
        </div>
      </section>
      <section id="maison" className="n-map">
        <LightSwitch />
        <Photo name="aerial" alt="Les trois niveaux du riad" />
        {approaching && (
          <video
            className="n-descent"
            playsInline
            autoPlay
            muted
            onEnded={() => approach(false)}
            onError={() => approach(false)}
            src="/nour/approach.mp4"
          />
        )}
        <div className="n-maptext">
          <p className="n-tag">01 &nbsp; / &nbsp; La maison</p>
          <h2>Le riad</h2>
          <p>Choisissez un étage pour découvrir ses chambres.</p>
          <button className="n-tour" onClick={() => visit("")}>
            <ScanEye /> Visiter le patio à 360°
          </button>
        </div>
        {floors.map((f, i) => (
          <a
            href="#suites"
            className={"n-pin pin" + i}
            key={f}
            onClick={() => select(i)}
          >
            <span>
              <Plus />
            </span>
            {f}
          </a>
        ))}
      </section>
      <section id="suites" className="n-section">
        <LightSwitch />
        <p className="n-tag">02 &nbsp; / &nbsp; Les douze clés</p>
        <h2>
          Chambres <em>&</em> suites
        </h2>
        <div className="n-levels">
          {floors.map((f, i) => (
            <button
              key={f}
              aria-pressed={floor === i}
              onClick={() => select(i)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="n-rooms" key={floor}>
          {active.map((r, i) => (
            <button key={r.id} onClick={() => enter(4 * floor + i)}>
              <div>
                <Photo name={"tour/" + r.number + "-bed"} />
                <span className="n-circle">
                  <ArrowUpRight />
                </span>
              </div>
              <small>
                N° {r.number} &nbsp; · &nbsp; {r.area} m²
              </small>
              <strong>{r.name}</strong>
            </button>
          ))}
        </div>
      </section>
      <section id="galerie" className="n-section">
        <p className="n-tag">03 &nbsp; / &nbsp; Galerie</p>
        <h2>
          Instants de <em>Nour</em>
        </h2>
        <div className="n-gallery">
          {gallery.map(([pic, label], i) => (
            <button key={pic} onClick={() => show(i)}>
              <Photo name={pic} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>
      <footer>
        <a className="n-brand" href="#accueil">
          <Seal />
          Riad Nour
        </a>
        <span>Maison fictive · Marrakech</span>
        <Link prefetch={false} href="/?staff=1">
          RiadOps ↗
        </Link>
      </footer>
      {room && suite !== null && (
        <Overlay close={() => enter(null)} label={room.name}>
          <LightSwitch />
          <Photo key={room.id} name={"tour/" + room.number + "-bed"} />
          <div className="n-caption">
            <p className="n-tag">
              {floors[Math.floor(suite / 4)]} · {room.number} · {room.area} m²
            </p>
            <h2>{room.name}</h2>
            <p>{room.fr}</p>
            <button className="n-action" onClick={() => visit(room.id)}>
              Entrer à 360° <ScanEye />
            </button>
            {suite === 0 && (
              <button className="n-link" onClick={() => play(2)}>
                <Play /> Voir la suite en film
              </button>
            )}
          </div>
          <Arrows
            step={(d) => {
              const next = (suite + d + 12) % 12;
              enter(next);
              select(Math.floor(next / 4));
            }}
          />
        </Overlay>
      )}
      {slide !== null && (
        <Overlay close={() => show(null)} label="Galerie">
          <LightSwitch />
          <Photo name={gallery[slide][0]} key={slide} />
          <div className="n-caption">
            <h2>{gallery[slide][1]}</h2>
          </div>
          <Arrows
            step={(d) => show((slide + d + gallery.length) % gallery.length)}
          />
        </Overlay>
      )}
      {clip !== null && (
        <Overlay close={() => play(null)} label="Le film">
          <video
            key={clip}
            controls
            autoPlay
            playsInline
            muted
            poster={src(scenes[film[clip]][0])}
            src={"/nour/" + scenes[film[clip]][2] + ".mp4"}
            onEnded={() => play(clip === film.length - 1 ? null : clip + 1)}
          />
        </Overlay>
      )}
      {tour !== null && (
        <Walk
          rooms={rooms}
          initial={tour}
          ar={false}
          close={() => visit(null)}
        />
      )}
    </main>
  );
}
