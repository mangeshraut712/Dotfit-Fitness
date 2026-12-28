import { expect, test } from "@playwright/test";

test("CSV stays unavailable while a failed refresh hides the leads", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const lead = {
    id: 1, name: "Example", phone: "9000000000", email: "lead@example.org",
    createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
  };
  let offline = false;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.endsWith("/api/contacts")) return route.continue();
    return offline ? route.fulfill({ status: 503 }) : route.fulfill({ json: [lead] });
  });
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const csv = page.getByRole("button", { name: /Export CSV/ });
  await expect(csv).toBeEnabled();
  offline = true;
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("Failed to load contacts")).toBeVisible({ timeout: 15_000 });
  await expect(csv).toBeDisabled({ timeout: 1500 });

  offline = false;
  lead.status = "Converted";
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /^Lead status is Converted/ })).toBeVisible();
  await expect(csv).toBeEnabled();
  const download = page.waitForEvent("download");
  await csv.click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  expect(Buffer.concat(chunks).toString()).toContain('"Converted"');
});
