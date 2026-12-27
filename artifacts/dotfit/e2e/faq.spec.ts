import { expect, test } from "@playwright/test";

test("collapsed FAQ answers stay out of the accessibility tree", async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.goto("/");
  const name = "Is parking available?";
  const section = page.locator("#faq");
  const question = section.getByRole("button", { name });
  const answer = section.getByRole("region", { name });

  await expect(question).toHaveAttribute("aria-expanded", "false");
  await expect(answer).toHaveCount(0);

  await question.focus();
  await question.press("Enter");
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(answer).toContainText(/at no extra charge/i);

  await question.press("Space");
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await expect(answer).toHaveCount(0);
  await expect(question).toBeFocused();
});

test("an expanded FAQ keeps its full answer when the viewport narrows", async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/");
  const name = "Where is Dotfit Fitness located?";
  const question = page.getByRole("button", { name });
  const answer = page.getByRole("region", { name });
  await question.press("Enter");
  for (const [width, fontSize] of [[1280, ""], [320, ""], [320, "32px"], [1280, ""]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, fontSize);
    await expect.poll(() => answer.evaluate((el) =>
      el.firstElementChild!.scrollHeight - el.clientHeight,
    )).toBeLessThanOrEqual(1);
    await expect(question).toBeFocused();
  }
  await question.press("Space");
  await expect(answer).toHaveCount(0);
  await expect(question).toBeFocused();
});
