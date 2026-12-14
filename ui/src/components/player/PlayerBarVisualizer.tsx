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

const BAR_COUNT = 7;
const MIN_LEVEL = 0.16;
const REST_LEVELS = new Float32Array(BAR_COUNT);

function mapBandsToBars(source: Float32Array, out: Float32Array, peak: number): number {
  const b0 = source[0] ?? 0;
  const b1 = source[1] ?? 0;
  const b2 = source[2] ?? 0;
  const b3 = source[3] ?? 0;
  const b4 = source[4] ?? 0;

  const raw0 = b0 * 0.95;
  const raw1 = (b0 * 0.4 + b1 * 0.6) * 1.05;
  const raw2 = (b1 * 0.7 + b2 * 0.3) * 1.12;
  const raw3 = b2 * 1.2;
  const raw4 = (b2 * 0.3 + b3 * 0.7) * 1.15;
  const raw5 = (b3 * 0.5 + b4 * 0.5) * 1.18;
  const raw6 = b4 * 1.1;

  const frameMax = Math.max(raw0, raw1, raw2, raw3, raw4, raw5, raw6);
  const nextPeak = Math.max(0.25, frameMax > peak ? frameMax : peak * 0.992);
  const invPeak = 1.15 / nextPeak;

  out[0] = Math.tanh(raw0 * invPeak);
  out[1] = Math.tanh(raw1 * invPeak);
  out[2] = Math.tanh(raw2 * invPeak);
  out[3] = Math.tanh(raw3 * invPeak);
  out[4] = Math.tanh(raw4 * invPeak);
  out[5] = Math.tanh(raw5 * invPeak);
  out[6] = Math.tanh(raw6 * invPeak);

  return nextPeak;
}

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

    const bars = levelsRef.current;
    let peak = 0.35;

    const pushFrame = (source: Float32Array) => {
      if (document.hidden) return;
      peak = mapBandsToBars(source, bars, peak);
      actionsRef.current?.paint(bars);
    };

    pushFrame(telemetryRuntime.levels);
    return telemetryRuntime.subscribe((_, source) => pushFrame(source));
  }, [active]);

  return (
    <BarVisualizer
      aria-hidden="true"
      actionsRef={actionsRef}
      align="center"
      barCount={BAR_COUNT}
      minLevel={MIN_LEVEL}
      className={cn(
        "h-8 w-16 min-w-0 shrink-0 text-ink-primary transition-opacity duration-200 [--bar-gap:4px] [--bar-radius:9999px] [--bar-width:5px]",
        active ? "opacity-95" : "opacity-40",
        className,
      )}
    />
  );
});
