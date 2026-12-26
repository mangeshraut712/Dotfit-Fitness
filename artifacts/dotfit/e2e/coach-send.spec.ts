import { expect, test } from "@playwright/test";

for (const outcome of ["online", "offline"]) {
  test(
    "coach accepts only one pending send after Clear when " + outcome,
    async ({ page }) => {
      let release = () => {};
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      let creations = 0;
      const messages: string[] = [];
      await page.route("**/api/openrouter/conversations", async (route) => {
        const id = ++creations;
        if (id > 1) {
          await pending;
          if (outcome === "offline") return route.fulfill({ status: 503 });
        }
        return route.fulfill({
          status: 201,
          json: { id, accessToken: "test-conversation-token" },
        });
      });
      await page.route("**/api/openrouter/conversations/1", (route) =>
        route.fulfill({ status: 204 }),
      );
      await page.route(
        "**/api/openrouter/conversations/*/messages",
        (route) => {
          messages.push(route.request().postDataJSON().content);
          return route.fulfill({
            contentType: "text/event-stream",
            body: 'data: {"content":"Test response"}\n\ndata: {"done":true}\n\n',
          });
        },
      );
      await page.goto("/");
      await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
      const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
      await expect
        .poll(() =>
          page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
        )
        .not.toBeNull();
      await dialog.getByRole("button", { name: "Clear conversation" }).click();
      const input = dialog.getByLabel("Message the AI coach");
      const send = dialog.getByRole("button", { name: "Send message" });
      const prompt = "When is the gym open?";
      await input.fill(prompt);
      await input.press("Enter");
      await expect.poll(() => creations).toBe(2);
      await page.keyboard.press("Enter");
      const locked = (await input.isDisabled()) && (await send.isDisabled());
      release();
      await expect(input).toBeEnabled();
      await expect(
        dialog.getByText(prompt, { exact: true }).first(),
      ).toBeVisible();
      await expect(
        dialog
          .getByText(outcome === "online" ? "Test response" : "Offline", {
            exact: true,
          })
          .first(),
      ).toBeVisible();
      expect.soft(creations).toBe(2);
      expect.soft(messages).toEqual(outcome === "online" ? [prompt] : []);
      await expect
        .soft(dialog.getByText(prompt, { exact: true }))
        .toHaveCount(1);
      expect(locked).toBe(true);
    },
  );
}
