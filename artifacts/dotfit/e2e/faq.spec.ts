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
