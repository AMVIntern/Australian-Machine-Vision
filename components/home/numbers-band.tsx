import * as React from "react";
import { cn } from "@/lib/utils";

interface ScaleFigure {
  id: string;
  figure: string;
  suffix?: string;
  label: string;
}

interface RangeFigure {
  id: string;
  figure: string;
  unit: string;
  unitSpoken: string;
  label: string;
  note: string;
}

const scale: ScaleFigure[] = [
  { id: "years", figure: "25", suffix: "+", label: "Years delivering machine vision" },
  { id: "products", figure: "1M", suffix: "+", label: "Products inspected per year" },
  { id: "hours", figure: "24/7", label: "Operation on live production lines" },
];

// Precision and speed come from different systems, so each figure names the
// system it was achieved on rather than reading as one combined spec.
const range: RangeFigure[] = [
  {
    id: "accuracy",
    figure: "0.1",
    unit: "mm",
    unitSpoken: "millimetres",
    label: "Measurement accuracy",
    note: "On our most precise system to date.",
  },
  {
    id: "speed",
    figure: "600",
    unit: "m/min",
    unitSpoken: "metres per minute",
    label: "Line speed",
    note: "On the fastest line we inspect, 10 metres every second.",
  },
];

// Dark tiles break up the board; one per row.
const DARK_TILES = new Set(["products", "speed"]);

const tileClass = (dark: boolean) =>
  cn(
    "flex min-h-[16rem] flex-col justify-end border p-7 sm:p-8",
    dark ? "tile-3d-dark border-ink bg-ink text-white" : "tile-3d border-border bg-background text-foreground"
  );
const figureClass = "font-display text-6xl font-extrabold leading-none lg:text-[4.5rem]";

export function NumbersBand() {
  return (
    <section
      className="overflow-x-clip border-b border-border bg-white py-20 sm:py-24"
      aria-labelledby="numbers-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2
            id="numbers-heading"
            className="font-display text-4xl font-extrabold leading-none text-foreground sm:text-5xl lg:col-span-6"
          >
            Proven on the line
          </h2>
          <p className="max-w-xl text-lg leading-relaxed text-foreground-muted lg:col-span-6 lg:justify-self-end">
            The experience, scale, speed and precision behind the systems we
            build and support.
          </p>
        </div>

        <div className="tile-scene mt-14">
          {/* Tiles tilt up into place as they scroll in (see .tile-board in globals.css) */}
          <ul className="tile-board grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="list">
            {scale.map((item, i) => {
              const dark = DARK_TILES.has(item.id);
              return (
                <li key={item.id} className={tileClass(dark)} style={{ "--i": i } as React.CSSProperties}>
                  <p className={figureClass}>
                    {item.figure}
                    {item.suffix && (
                      <span className={dark ? "text-accent-logo" : "text-accent-primary"}>{item.suffix}</span>
                    )}
                  </p>
                  <p className="mt-4 font-semibold">{item.label}</p>
                </li>
              );
            })}

            <li
              className="flex min-h-[16rem] flex-col justify-end border border-[#cfe7e4] bg-background-tint p-7 tile-3d sm:p-8"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              <h3 className="font-mono text-sm uppercase tracking-wide text-accent-deep">
                Designed for each line
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-foreground-muted">
                Precision and speed depend on the product, the optics and the
                setup, so we engineer both for every system. These are the
                furthest we have taken them so far.
              </p>
            </li>

            {range.map((item, i) => {
              const dark = DARK_TILES.has(item.id);
              return (
                <li key={item.id} className={tileClass(dark)} style={{ "--i": i + 4 } as React.CSSProperties}>
                  <p className={figureClass}>
                    {item.figure}
                    <span
                      className={cn(
                        "ml-2 text-[0.36em] font-bold tracking-normal",
                        dark ? "text-accent-logo" : "text-accent-primary"
                      )}
                      aria-hidden
                    >
                      {item.unit}
                    </span>
                    <span className="sr-only"> {item.unitSpoken}</span>
                  </p>
                  <p className="mt-4 font-semibold">{item.label}</p>
                  <p className={cn("mt-1.5 text-[15px] leading-relaxed", dark ? "text-ink-soft" : "text-foreground-muted")}>
                    {item.note}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
