import { expect } from "@wdio/globals";

describe("Maia native audio output", () => {
  it("emits a verifiable signal through the packaged WebView", async () => {
    const currentUrl = new URL(await browser.getUrl());
    currentUrl.searchParams.set("maiaAudioSelfTest", "1");
    await browser.url(currentUrl.toString());
    const harness = await $("[data-testid='audio-self-test-harness']");
    await harness.waitForDisplayed({ timeout: 30_000 });
    await $("[data-testid='run-audio-self-test']").click();
    const result = await $("[data-testid='audio-self-test-result']");
    await result.waitForDisplayed({ timeout: 20_000 });
    await expect(result).toHaveAttribute("data-passed", "true");
    await browser.pause(1_000);
  });
});
