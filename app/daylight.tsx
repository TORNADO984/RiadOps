"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const event = "nour-light";
export function isNight() {
  return document.documentElement.dataset.light === "night";
}
export function onLight(fn: () => void) {
  window.addEventListener(event, fn);
  return () => window.removeEventListener(event, fn);
}
function setLight(night: boolean) {
  document.documentElement.dataset.light = night ? "night" : "morning";
  window.dispatchEvent(new Event(event));
}
export function LightSwitch({ ar = false }: { ar?: boolean }) {
  const night = useSyncExternalStore(onLight, isNight, () => false);
  useEffect(() => {
    if (document.documentElement.dataset.light) return;
    try {
      setLight(localStorage.getItem(event) === "night");
    } catch {
      setLight(false);
    }
  }, []);
  return (
    <div
      className="nour-light"
      role="group"
      aria-label={ar ? "الإضاءة" : "Éclairage"}
    >
      {[false, true].map((dark) => {
        const Icon = dark ? Moon : Sun;
        const label = ar ? (dark ? "ليل" : "صباح") : dark ? "Nuit" : "Matin";
        return (
          <button
            type="button"
            title={label}
            aria-label={label}
            key={label}
            aria-pressed={night === dark}
            onClick={() => {
              setLight(dark);
              try {
                localStorage.setItem(event, dark ? "night" : "morning");
              } catch {}
            }}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
