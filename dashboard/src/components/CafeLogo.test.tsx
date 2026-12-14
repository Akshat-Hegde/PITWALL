// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { App } from "../App";
import { DEFAULT_MOCK_OPTIONS, MockHub } from "../mock/sim";
import type { SnapshotMessage } from "../schema";
import { DashboardStore } from "../state/store";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("LIVE shows the cafe's logo in the corner, the first letter when it fails or is missing, and retries a new URL", () => {
  const hub = new MockHub({ ...DEFAULT_MOCK_OPTIONS, rigs: 2 }, () => 1_791_300_000_000);
  const store = new DashboardStore("mock");
  const show = (logo: string | null) => {
    const s = hub.snapshot() as SnapshotMessage;
    store.dispatch({ ...s, cafe: { ...s.cafe, name: "Lap Lab", logo } });
  };
  const corner = () => host.querySelector<HTMLImageElement>(".pw-corner__logo");
  const letter = () => host.querySelector(".pw-cafe__badge")?.textContent ?? null;

  show("/api/cafe/logo?v=a.png");
  act(() => root.render(<App store={store} />));
  expect(corner()?.getAttribute("src")).toBe("/api/cafe/logo?v=a.png");
  expect(letter()).toBeNull();
  expect(host.querySelector(".pw-cafe__name")?.textContent).toBe("LAP LAB");

  act(() => { corner()!.dispatchEvent(new Event("error")); });
  expect(corner()).toBeNull();
  expect(letter()).toBe("L");

  act(() => show("/api/cafe/logo?v=b.png"));
  expect(corner()?.getAttribute("src")).toBe("/api/cafe/logo?v=b.png");
  expect(letter()).toBeNull();

  act(() => show(null));
  expect(corner()).toBeNull();
  expect(letter()).toBe("L");
});
