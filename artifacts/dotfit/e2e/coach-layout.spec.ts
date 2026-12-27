import { expect, test } from "@playwright/test";

for (const [width, height] of [[320, 568], [375, 812], [415, 320], [480, 320], [667, 375], [812, 375], [1280, 720]]) {
  test(`coach controls stay reachable at ${width} × ${height}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open AI Fitness Coach" });
    await open.click();
    const panel = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    await expect(panel.getByText("Offline", { exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Clear conversation" })).toBeInViewport({ ratio: 1 });
    await panel.getByRole("button", { name: "Clear conversation" }).click({ trial: true });
    await expect(panel.getByRole("button", { name: "Scroll to latest messages" })).toHaveCount(0);
    await panel.getByLabel("Message the AI coach").fill("First line\nSecond line\nThird line\nFourth line\nFifth line");
    await expect(panel.getByRole("button", { name: "Send message" })).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "Close AI Coach" }).click({ timeout: 3000 });
    await expect(panel).toBeHidden();
    await expect(open).toBeVisible();
  });
}
