import { expect, test } from "@playwright/test";

test("mobile navigation receives keyboard focus and Escape restores the trigger", async ({ page, baseURL, browserName }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const open = page.getByRole("button", { name: "Open menu" });
  await open.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Mobile navigation menu" });
  await expect(dialog.getByRole("button", { name: "Go to top — Dotfit Fitness" })).toBeFocused();
  const fullKeyboard = browserName === "webkit" && process.platform === "darwin";
  await page.keyboard.press(fullKeyboard ? "Alt+Tab" : "Tab");
  await expect(dialog.getByRole("button", { name: "Go to About section" })).toBeFocused();
  await page.keyboard.press("Escape");

  await expect(dialog).toHaveCount(0);
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(open).toBeFocused();
});

test("short screens can reach the entire menu and resizing closes it", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open menu" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Mobile navigation menu" });
  await dialog.getByRole("link", { name: "LinkedIn" }).click({ trial: true, timeout: 4000 });
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.keyboard.press("Enter");
  const first = dialog.getByRole("button", { name: "Go to top — Dotfit Fitness" });
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport();
  await dialog.getByRole("button", { name: "Go to About section" }).click({ trial: true, timeout: 4000 });

  // Reopen before the browser delivers the previous dialog's queued close event.
  await page.evaluate(async () => {
    const menu = document.querySelector<HTMLDialogElement>("#mobile-menu")!;
    const closed = new Promise<void>((resolve) => menu.addEventListener("close", () => resolve(), { once: true }));
    menu.querySelector<HTMLButtonElement>('[aria-label="Close menu"]')!.click();
    document.querySelector<HTMLButtonElement>('[aria-controls="mobile-menu"]')!.click();
    await closed;
    await new Promise(requestAnimationFrame);
  });
  await expect(dialog).toBeVisible();
  await expect(page.locator('[aria-controls="mobile-menu"]')).toHaveAttribute("aria-expanded", "true");

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('[aria-controls="mobile-menu"]')).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("navigation", { name: "Main navigation" })
    .getByRole("button", { name: "Go to top — Dotfit Fitness" })).toBeFocused();
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(dialog).toBeHidden();
  await open.click();
  await dialog.getByRole("button", { name: "Close menu" }).click();
  await expect(open).toBeFocused();
});

test("the offer countdown pauses while mobile navigation is open", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open menu" });
  await open.focus();
  await page.clock.fastForward(12_000);
  await page.keyboard.press("Enter");
  await expect(page.locator("#mobile-menu")).toBeVisible();
  await page.clock.fastForward(25_000);
  const offer = page.locator("#offer-title");
  await expect(offer).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(offer).toHaveCount(0);
  await page.clock.fastForward(9_000);
  await expect(offer).toBeVisible();
});

test("closing the menu keeps navigation usable when offer storage is unavailable", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open menu" });
  await open.click();
  await page.evaluate(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() { throw new DOMException("Storage disabled", "SecurityError"); },
    });
  });
  await page.keyboard.press("Escape");
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.click();
  await expect(page.getByRole("dialog", { name: "Mobile navigation menu" })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [blocked, when] of [
  ["property", "at startup"], ["read", "at startup"],
  ["property", "after loading"], ["read", "after loading"], ["remove", "after loading"],
]) {
  test(`navigation loads with a local-only coach when storage ${blocked} fails ${when}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:5173").origin;
    const requests: string[] = [];
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.includes("/api/openrouter/")) requests.push(url.pathname);
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    const blockStorage = (mode: string) => {
      const deny = () => { throw new DOMException("Storage disabled", "SecurityError"); };
      if (mode === "property") Object.defineProperty(window, "sessionStorage", { get: deny });
      else if (mode === "remove") Storage.prototype.removeItem = deny;
      else Storage.prototype.getItem = deny;
    };
    if (when === "at startup") await page.addInitScript(blockStorage, blocked);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open menu" });
    await expect(open).toBeVisible();
    await open.click();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    if (when === "after loading") await page.evaluate(blockStorage, blocked);
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
    const input = dialog.getByLabel("Message the AI coach");
    await input.fill("When is the gym open?");
    await input.press("Enter");
    await expect(dialog.getByText(/your gym-side fitness assistant/)).toBeVisible();
    await dialog.getByRole("button", { name: "Clear conversation" }).click();
    await expect(dialog.getByText(/your gym-side fitness assistant/)).toHaveCount(0);
    expect(requests).toEqual([]);
  });
}

test("choosing Contact from the menu uncovers the form behind the coach", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const coach = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect(coach).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Go to Contact section" }).click();
  await expect(page.locator("#contact h2")).toBeFocused();
  await expect(coach).toHaveCount(0);
});
