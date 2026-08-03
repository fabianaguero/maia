import { expect } from "@wdio/globals";

describe("Maia audio diagnostics", () => {
  it("renders, mutates, and recovers a deterministic signal", async () => {
    await browser.url("http://127.0.0.1:1421/?maiaAudioSelfTest=1");
    const harness = await $("[data-testid='audio-self-test-harness']");
    await expect(harness).toBeDisplayed();

    await $("[data-testid='run-audio-self-test']").click();
    const result = await $("[data-testid='audio-self-test-result']");
    await result.waitForDisplayed({ timeout: 20_000 });
    await expect(result).toHaveAttribute("data-passed", "true");
    const recovery = Number(await $("[data-testid='audio-self-test-recovery']").getText());
    expect(recovery).toBeGreaterThanOrEqual(0.995);
  });
});
