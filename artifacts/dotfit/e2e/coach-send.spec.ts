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
      const locked = !(await input.isEditable()) && (await send.isDisabled());
      release();
      await expect(input).toBeEditable();
      await expect(
        dialog.getByText(prompt, { exact: true }).first(),
      ).toBeVisible();
      const reply =
        outcome === "online"
          ? dialog.getByText("Test response", { exact: true })
          : dialog.getByText(/your gym-side fitness assistant/);
      await expect(reply).toBeVisible();
      await expect(reply).toHaveCount(1);
      if (outcome === "offline") {
        await expect(dialog.getByText(/Sunday: 6 AM–12 PM only/)).toBeVisible();
        await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
      }
      expect.soft(creations).toBe(2);
      expect.soft(messages).toEqual(outcome === "online" ? [prompt] : []);
      await expect
        .soft(dialog.getByText(prompt, { exact: true }))
        .toHaveCount(1);
      expect(locked).toBe(true);
    },
  );
}

test("clearing a restored chat can be retried when browser storage is unavailable", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const errors: string[] = [];
  const calls: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/openrouter/conversations/41") {
      calls.push(route.request().method());
      return route.request().method() === "GET"
        ? route.fulfill({ json: { id: 41, messages: [{ role: "user", content: "Example question" }] } })
        : route.fulfill({ status: 204 });
    }
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.goto("/");
  await page.evaluate(() => {
    sessionStorage.setItem("dotfit_chat_conv_id", JSON.stringify({ id: 41, token: "synthetic" }));
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (key) {
      if (key === "dotfit_chat_conv_id") {
        Storage.prototype.removeItem = remove;
        throw new DOMException("Storage disabled", "SecurityError");
      }
      return remove.call(this, key);
    };
  });
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const coach = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  const clear = coach.getByRole("button", { name: "Clear conversation" });
  await expect(coach.getByText("Example question")).toBeVisible();
  await clear.click();
  await expect(coach.getByText("Example question")).toHaveCount(0);
  await expect(coach.getByRole("alert")).toContainText("Clear again");
  await expect(coach.getByText("Offline", { exact: true })).toBeVisible();
  await expect(coach.getByText(/Local knowledge only/)).toBeVisible();
  const input = coach.getByLabel("Message the AI coach");
  await input.fill("When is the gym open?");
  await input.press("Enter");
  await expect(coach.getByText(/your gym-side fitness assistant/)).toBeVisible();
  expect(calls).toEqual(["GET"]);
  await clear.click();
  await expect.poll(() => calls).toEqual(["GET", "DELETE"]);
  await expect(coach.getByRole("alert")).toHaveCount(0);
  await expect(coach.getByText("Online", { exact: true })).toBeVisible();
  await expect(coach.getByText(/Local knowledge only/)).toHaveCount(0);
  expect(errors).toEqual([]);
});
