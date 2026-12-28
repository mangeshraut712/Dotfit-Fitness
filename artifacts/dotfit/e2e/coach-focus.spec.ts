import { expect, test } from "@playwright/test";

for (const from of ["composer", "send", "move away"]) {
  test(`coach keeps a keyboard user's place across a delayed reply: ${from}`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.route("**/*", (route) =>
      new URL(route.request().url()).hostname === "127.0.0.1"
        ? route.continue()
        : route.abort(),
    );
    await page.route("**/api/openrouter/conversations", (route) =>
      route.fulfill({ status: 201, json: { id: 51, accessToken: "synthetic" } }),
    );
    let release = () => {};
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let sends = 0;
    await page.route("**/api/openrouter/conversations/51/messages", async (route) => {
      sends++;
      await pending;
      await route.fulfill({
        contentType: "text/event-stream",
        body: 'data: {"content":"Example reply"}\n\ndata: {"done":true}\n\n',
      });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id"))).not.toBeNull();
    const input = page.getByLabel("Message the AI coach");
    const send = page.getByRole("button", { name: "Send message" });
    const clear = page.getByRole("button", { name: "Clear conversation" });
    await input.fill("When are you open?");
    try {
      if (from === "composer") {
        const accepted = await input.evaluate((el) =>
          el.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Enter", isComposing: true, bubbles: true, cancelable: true,
          })),
        );
        expect(accepted).toBe(true);
        await expect(input).toHaveValue("When are you open?");
        expect(sends).toBe(0);
      }
      await (from === "send" ? send : input).press("Enter");
      await expect.poll(() => sends).toBe(1);
      await expect(input).not.toBeEditable();
      await page.keyboard.press("Enter");
      if (from === "move away") await clear.focus();
    } finally {
      release();
    }
    await expect(page.getByText("Example reply", { exact: true })).toBeVisible();
    await expect(input).toBeEditable();
    await expect(from === "move away" ? clear : input).toBeFocused();
    expect(sends).toBe(1);
  });
}

for (const inside of [true, false]) {
  test(`coach Escape preserves keyboard navigation from ${inside ? "the panel" : "the page"}`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.route("**/*", (route) =>
      new URL(route.request().url()).hostname === "127.0.0.1"
        ? route.continue()
        : route.abort(),
    );
    await page.route("**/api/openrouter/**", (route) => route.abort());
    await page.goto("/");
    const launcher = page.getByRole("button", { name: "Open AI Fitness Coach" });
    const outside = page.getByRole("menuitem", { name: "Navigate to Location section", exact: true });
    await launcher.press("Enter");
    const input = page.getByLabel("Message the AI coach");
    await expect(input).toBeVisible();
    if (inside) {
      await input.focus();
      await input.dispatchEvent("keydown", { key: "Escape", isComposing: true });
      await expect(launcher).toHaveCount(0);
    }
    await (inside ? input : outside).press("Escape");
    await expect(page.locator("#dotfit-coach-panel")).toHaveCount(0);
    await expect(inside ? launcher : outside).toBeFocused();
  });
}
