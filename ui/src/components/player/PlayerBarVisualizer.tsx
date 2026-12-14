import { memo, useEffect, useRef } from "react";
import {
  BarVisualizer,
  type BarVisualizerActions,
} from "@/components/ui/bar-visualizer";
import { telemetryRuntime } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

interface PlayerBarVisualizerProps {
  active: boolean;
  className?: string;
}

const BAR_COUNT = 24;
const BAND_COUNT = 5;
const MIN_LEVEL = 0.08;
const REST_LEVELS = new Float32Array(BAR_COUNT);

/**
 * audiocn bar visualizer (24 bars, demo defaults) fed by the engine's 5-band
 * telemetry, expanded into a waveform-shaped 24-bar frame inside rAF
 * (zero React setState per frame).
 */
export const PlayerBarVisualizer = memo(function PlayerBarVisualizer({
  active,
  className,
}: PlayerBarVisualizerProps) {
  const actionsRef = useRef<BarVisualizerActions | null>(null);
  const levelsRef = useRef(new Float32Array(BAR_COUNT));

  useEffect(() => {
    if (!active) {
      actionsRef.current?.paint(REST_LEVELS);
      return;
    }

    const levels = levelsRef.current;
    const smoothed = new Float32Array(telemetryRuntime.levels);
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - lastTime)) / 16.667;
      lastTime = now;
      if (!document.hidden) {
        phase += 0.05 * dt;
        const alpha = 1 - Math.pow(1 - 0.3, dt);
        const source = telemetryRuntime.levels;

        for (let band = 0; band < BAND_COUNT; band++) {
          const target = Math.min(1, source[band] * 1.35);
          smoothed[band] += (target - smoothed[band]) * alpha;
        }

        for (let index = 0; index < BAR_COUNT; index++) {
          const x = (index / (BAR_COUNT - 1)) * (BAND_COUNT - 1);
          const lower = Math.floor(x);
          const upper = Math.min(BAND_COUNT - 1, lower + 1);
          const mix = x - lower;
          const base = smoothed[lower] * (1 - mix) + smoothed[upper] * mix;
          const movement =
            0.72 +
            0.28 *
              (0.5 +
                0.5 *
                  Math.sin(
                    phase * 2.8 + index * 0.62 + Math.sin(phase * 0.9 + index * 0.21) * 1.9,
                  ));
          levels[index] = Math.min(1, Math.max(MIN_LEVEL, base * movement * 1.35));
        }

        actionsRef.current?.paint(levels);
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
      className={cn(
        "h-12 w-28 min-w-0 shrink text-ink-primary [--bar-gap:1.5px] [--bar-width:3px]",
        className,
      )}
    />
  );
});
