import { memo, useEffect, useRef } from "react";
import {
  BarVisualizer,
  type BarVisualizerActions,
} from "@/components/ui/bar-visualizer";
import { hexToRgba } from "@/lib/covers";
import { telemetryRuntime } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

interface PlayerBarVisualizerProps {
  active: boolean;
  accentColor?: string;
  className?: string;
}

const REST_LEVELS = new Float32Array(5);

/**
 * audiocn bar visualizer fed by `telemetryRuntime.levels` inside rAF
 * (zero React setState per frame), colored from the track cover palette.
 */
export const PlayerBarVisualizer = memo(function PlayerBarVisualizer({
  active,
  accentColor = "#33F3FF",
  className,
}: PlayerBarVisualizerProps) {
  const actionsRef = useRef<BarVisualizerActions | null>(null);

  useEffect(() => {
    if (!active) {
      actionsRef.current?.paint(REST_LEVELS);
      return;
    }

    let rafId = 0;
    const tick = () => {
      actionsRef.current?.paint(telemetryRuntime.levels);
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
      barCount={5}
      minLevel={0.3}
      className={cn(
        "h-4 w-[21px] shrink-0 [--bar-gap:2px] [--bar-width:2.5px]",
        className,
      )}
      style={{
        color: accentColor,
        filter: `drop-shadow(0 0 5px ${hexToRgba(accentColor, 0.55)})`,
      }}
    />
  );
});
