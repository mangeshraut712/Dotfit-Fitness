import { expect, test } from "@playwright/test";

for (const outcome of ["server error", "network error", "success"]) {
  test(`lead status follows refreshed data after a ${outcome}`, async ({ page }) => {
    const lead = {
      id: 1,
      name: "Sample Lead",
      email: "lead@example.com",
      phone: "9000000000",
      plan: "1 Month",
      createdAt: "2026-01-01T12:00:00Z",
      status: "New",
    };
    await page.route("**/api/contacts", (route) => route.fulfill({ json: [lead] }));
    await page.route("**/api/contacts/1/status", (route) => {
      if (outcome === "server error") return route.fulfill({ status: 503 });
      if (outcome === "network error") return route.abort();
      lead.status = "Contacted";
      return route.fulfill({ json: lead });
    });

    await page.goto("/admin");
    await page.getByLabel("Admin password").fill("local-fixture");
    await page.getByRole("button", { name: "Unlock Dashboard" }).click();
    const status = (value: string) =>
      page.getByRole("button", { name: `Lead status is ${value}. Activate to change it.` });
    await status("New").click();
    await expect(status(outcome === "success" ? "Contacted" : "New")).toBeEnabled();

    const warning = page.getByRole("alert").filter({ hasText: "Status change unconfirmed" });
    if (outcome !== "success") await expect(warning).toBeVisible();

    // A different staff member converts the lead before the next refresh.
    lead.status = "Converted";
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(status("Converted")).toBeVisible();

    await expect(warning).toHaveCount(0);

    // Filter the refreshed row without cycling its status again.
    await page.getByRole("button", { name: "New", exact: true }).click();
    await expect(page.getByText("No results match your filters")).toBeVisible();
    const convertedFilter = page.getByRole("button", { name: "Converted", exact: true });
    await convertedFilter.click();
    await expect(convertedFilter).toHaveAttribute("aria-pressed", "true");
    await expect(status("Converted")).toBeVisible();
  });
}
