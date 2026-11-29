import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Slider } from "./slider";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe("Slider", () => {
  it("gives the focusable thumb the provided accessible name", () => {
    render(<Slider aria-label="Volume" min={0} max={100} step={1} value={[50]} />);

    expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
  });
});
