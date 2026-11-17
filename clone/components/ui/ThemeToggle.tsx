"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemeMode = "system" | "dark" | "light";

const STORAGE_KEY = "founderos.clone.theme";
const CYCLE: ThemeMode[] = ["system", "dark", "light"];

const MODE_LABEL: Record<ThemeMode, string> = {
  system: "System default",
  dark: "Dark",
  light: "Light",
};

function resolve(mode: ThemeMode): "dark" | "light" {
  if (mode !== "system") return mode;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function apply(mode: ThemeMode): void {
  document.documentElement.dataset.theme = resolve(mode);
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>("dark");

  useEffect(() => {
    function read() {
      try {
        const stored = localStorage[STORAGE_KEY];
        if (stored === "dark" || stored === "light" || stored === "system") {
          setMode(stored);
        }
      } catch {
        setMode("dark");
      }
    }
    read();
    return undefined;
  }, []);

  const next = CYCLE[(CYCLE.indexOf(mode) + 1) % CYCLE.length];

  function cycle() {
    try {
      localStorage[STORAGE_KEY] = next;
    } catch {
      // storage blocked: the visual switch still works until reload
    }
    apply(next);
    setMode(next);
  }

  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;

  return (
    <button
      type="button"
      aria-label={`Theme is ${MODE_LABEL[mode].toLowerCase()}. Switch to ${MODE_LABEL[next].toLowerCase()}.`}
      onClick={cycle}
      className="flex h-10 w-10 items-center justify-center rounded-pill text-text-muted hover:bg-surface hover:text-text focus-ring transition duration-fast ease-standard"
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
