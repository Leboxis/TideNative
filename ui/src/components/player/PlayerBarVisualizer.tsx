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
const ATTACK_TAU_SEC = 0.032;
const RELEASE_TAU_SEC = 0.125;

function computeTargets(
  source: Float32Array,
  out: Float32Array,
  prevRaw: Float32Array,
  state: { floor: number; ceiling: number },
) {
  const b0 = source[0] ?? 0;
  const b1 = source[1] ?? 0;
  const b2 = source[2] ?? 0;
  const b3 = source[3] ?? 0;
  const b4 = source[4] ?? 0;

  const vals = [
    b0 * 0.95,
    b0 * 0.4 + b1 * 0.6,
    b1 * 0.7 + b2 * 0.3,
    b2 * 1.15,
    b2 * 0.3 + b3 * 0.7,
    b3 * 0.4 + b4 * 0.6,
    b4 * 1.2,
  ];

  let sum = 0;
  let max = 0;
  for (let i = 0; i < BAR_COUNT; i++) {
    sum += vals[i];
    if (vals[i] > max) max = vals[i];
  }
  const avg = sum / BAR_COUNT;

  state.floor = state.floor * 0.93 + avg * 0.07;
  state.ceiling = Math.max(0.12, max > state.ceiling ? max : state.ceiling * 0.975);

  const base = state.floor * 0.55;
  const span = Math.max(0.06, state.ceiling - base);

  for (let i = 0; i < BAR_COUNT; i++) {
    const v = vals[i];
    const transient = Math.max(0, v - prevRaw[i]) * 1.6;
    prevRaw[i] = v;
    const norm = Math.max(0, Math.min(1, (v + transient - base) / span));
    out[i] = Math.pow(norm, 1.1);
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
  const prevRawRef = useRef(new Float32Array(BAR_COUNT));

  useEffect(() => {
    const targets = targetsRef.current;
    const display = displayRef.current;
    const prevRaw = prevRawRef.current;

    if (!active) {
      targets.fill(0);
      display.fill(0);
      prevRaw.fill(0);
      actionsRef.current?.paint(REST_LEVELS);
      return;
    }

    const range = { floor: 0.06, ceiling: 0.24 };
    let rafId = 0;
    let lastMs = performance.now();

    const tick = (nowMs: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      if (!document.hidden) {
        computeTargets(telemetryRuntime.levels, targets, prevRaw, range);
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
