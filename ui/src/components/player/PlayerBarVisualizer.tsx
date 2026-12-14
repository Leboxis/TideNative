import { memo, useEffect, useRef } from "react";
import {
  BarVisualizer,
  type BarVisualizerActions,
} from "@/components/ui/bar-visualizer";
import { telemetryRuntime } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

interface PlayerBarVisualizerProps {
  active: boolean;
  accentColor?: string;
  className?: string;
}

const BAR_COUNT = 7;
const MIN_LEVEL = 0.16;
const REST_LEVELS = new Float32Array(BAR_COUNT);
const ATTACK_TAU_SEC = 0.085;
const RELEASE_TAU_SEC = 0.21;

function computeTargets(
  source: Float32Array,
  out: Float32Array,
  state: { floor: number; ceiling: number },
) {
  const b0 = source[0] ?? 0;
  const b1 = source[1] ?? 0;
  const b2 = source[2] ?? 0;
  const b3 = source[3] ?? 0;
  const b4 = source[4] ?? 0;

  const raw0 = b0 * 0.92;
  const raw1 = b0 * 0.45 + b1 * 0.55;
  const raw2 = b1 * 0.7 + b2 * 0.3;
  const raw3 = b2 * 1.12;
  const raw4 = b2 * 0.3 + b3 * 0.7;
  const raw5 = b3 * 0.45 + b4 * 0.55;
  const raw6 = b4 * 1.15;

  const avg = (raw0 + raw1 + raw2 + raw3 + raw4 + raw5 + raw6) / 7;
  const max = Math.max(raw0, raw1, raw2, raw3, raw4, raw5, raw6);

  state.floor = state.floor * 0.96 + avg * 0.04;
  state.ceiling = Math.max(0.14, max > state.ceiling ? max : state.ceiling * 0.985);

  const base = state.floor * 0.42;
  const span = Math.max(0.08, state.ceiling - base);

  const vals = [raw0, raw1, raw2, raw3, raw4, raw5, raw6];
  for (let i = 0; i < BAR_COUNT; i++) {
    const norm = Math.max(0, Math.min(1, (vals[i] - base) / span));
    out[i] = Math.pow(norm, 1.25);
  }
}

export const PlayerBarVisualizer = memo(function PlayerBarVisualizer({
  active,
  accentColor,
  className,
}: PlayerBarVisualizerProps) {
  const actionsRef = useRef<BarVisualizerActions | null>(null);
  const targetsRef = useRef(new Float32Array(BAR_COUNT));
  const displayRef = useRef(new Float32Array(BAR_COUNT));

  useEffect(() => {
    const targets = targetsRef.current;
    const display = displayRef.current;

    if (!active) {
      targets.fill(0);
      display.fill(0);
      actionsRef.current?.paint(REST_LEVELS);
      return;
    }

    const range = { floor: 0.08, ceiling: 0.3 };
    let rafId = 0;
    let lastMs = performance.now();

    const tick = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      if (!document.hidden) {
        computeTargets(telemetryRuntime.levels, targets, range);
        const attackAlpha = 1 - Math.exp(-dtSec / ATTACK_TAU_SEC);
        const releaseAlpha = 1 - Math.exp(-dtSec / RELEASE_TAU_SEC);

        for (let i = 0; i < BAR_COUNT; i++) {
          const target = targets[i];
          const prev = display[i];
          const alpha = target > prev ? attackAlpha : releaseAlpha;
          display[i] = prev + (target - prev) * alpha;
        }

        actionsRef.current?.paint(display);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  return (
    <BarVisualizer
      aria-hidden="true"
      actionsRef={actionsRef}
      align="center"
      barCount={BAR_COUNT}
      minLevel={MIN_LEVEL}
      style={accentColor ? { color: accentColor } : undefined}
      className={cn(
        "h-8 w-16 min-w-0 shrink-0 text-ink-primary transition-[color,opacity] duration-300 [--bar-gap:4px] [--bar-radius:9999px] [--bar-width:5px]",
        active ? "opacity-95" : "opacity-40",
        className,
      )}
    />
  );
});
