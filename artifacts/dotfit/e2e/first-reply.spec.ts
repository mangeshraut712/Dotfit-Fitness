import { expect, test } from "@playwright/test";

for (const order of ["before", "after", "clearing"]) {
  test(order === "clearing" ? "clearing a pending coach reply removes both sessions" : `coach keeps the first reply when initialization finishes ${order} the reply`, async ({ page }) => {
    let release!: () => void;
    const hold = new Promise<void>((resolve) => { release = resolve; });
    let finish!: () => void;
    const response = new Promise<void>((resolve) => { finish = resolve; });
    let created = 0;
    const ids: number[] = [];
    const removed: number[] = [];
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.route("**/*", route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort(),
    );
    await page.route("**/api/openrouter/conversations", async route => {
      const id = ++created;
      if (id === 1) await hold;
      await route.fulfill({ status: 201, json: { id, accessToken: "fixture-" + id } });
    });
    const session = () => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id"));
    await page.route("**/api/openrouter/conversations/*/messages", async route => {
      ids.push(Number(route.request().url().split("/").at(-2)));
      if (order !== "after" && ids.length === 1) {
        release();
        if (order === "clearing") await response;
        else await expect.poll(session).toBe(JSON.stringify({ id: 1, token: "fixture-1" }));
      }
      await route.fulfill({
        contentType: "text/event-stream",
        body: `data: {"content":"Reply ${ids.length}"}\n\ndata: {"done":true}\n\n`,
      });
    });
    await page.route("**/api/openrouter/conversations/*", async route => {
      if (route.request().method() === "DELETE") {
        removed.push(Number(route.request().url().split("/").at(-1)));
      }
      await route.fulfill({ status: 204 });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    await expect.poll(() => created).toBe(1);
    const input = page.getByLabel("Message the AI coach");
    await input.fill("First question");
    await input.press("Enter");
    if (order === "clearing") {
      await expect.poll(session).toBe(JSON.stringify({ id: 1, token: "fixture-1" }));
      await page.getByRole("button", { name: "Clear conversation" }).click();
      finish();
      await expect.poll(() => [...removed].sort()).toEqual([1, 2]);
      expect(await session()).toBeNull();
      return;
    }
    await expect(page.getByText("Reply 1", { exact: true })).toBeVisible();
    release();
    await expect.poll(() => removed).toEqual([1]);
    await expect.poll(session).toBe(JSON.stringify({ id: 2, token: "fixture-2" }));
    await input.fill("Follow up");
    await input.press("Enter");
    await expect(page.getByText("Reply 2", { exact: true })).toBeVisible();
    expect(ids).toEqual([2, 2]);
  });
}
