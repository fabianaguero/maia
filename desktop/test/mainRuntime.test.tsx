import { beforeEach, describe, expect, it, vi } from "vitest";

const { createRootSpy, renderSpy } = vi.hoisted(() => {
  const render = vi.fn();
  return {
    renderSpy: render,
    createRootSpy: vi.fn(() => ({ render })),
  };
});

vi.mock("react-dom/client", () => ({
  default: {
    createRoot: createRootSpy,
  },
  createRoot: createRootSpy,
}));

import { renderDesktopApp, shouldRenderAudioSelfTestHarness } from "../src/mainRuntime";

describe("mainRuntime", () => {
  beforeEach(() => {
    createRootSpy.mockClear();
    renderSpy.mockClear();
    window.history.replaceState({}, "", "/");
  });

  it("boots the desktop app into a root element", () => {
    const root = document.createElement("div");

    renderDesktopApp(root);

    expect(createRootSpy).toHaveBeenCalledWith(root);
    expect(renderSpy).toHaveBeenCalledTimes(1);
  });

  it("recognizes only the explicit audio self-test route", () => {
    expect(shouldRenderAudioSelfTestHarness("?maiaAudioSelfTest=1")).toBe(true);
    expect(shouldRenderAudioSelfTestHarness("?maiaAudioSelfTest=0")).toBe(false);
    expect(shouldRenderAudioSelfTestHarness("")).toBe(false);
  });

  it("boots the isolated audio harness when requested", () => {
    window.history.replaceState({}, "", "/?maiaAudioSelfTest=1");
    const root = document.createElement("div");
    renderDesktopApp(root);
    expect(createRootSpy).toHaveBeenCalledWith(root);
    expect(renderSpy).toHaveBeenCalledTimes(1);
    window.history.replaceState({}, "", "/");
  });
});
