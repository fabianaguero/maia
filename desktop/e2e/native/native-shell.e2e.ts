import { expect } from "@wdio/globals";

describe("Maia native shell", () => {
  it("boots into a visible, non-crashed desktop surface", async () => {
    const body = await $("body");
    await body.waitForDisplayed({ timeout: 30_000 });
    await expect(body).not.toHaveText(expect.stringContaining("UI runtime error"));
    await expect($("#root")).toBeDisplayed();
    const dimensions = await browser.getWindowSize();
    expect(dimensions.width).toBeGreaterThanOrEqual(1_120);
    expect(dimensions.height).toBeGreaterThanOrEqual(760);
  });
});
