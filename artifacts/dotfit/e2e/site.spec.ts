import { expect, test } from "@playwright/test";

test("homepage exposes the trial form and rejects an invalid lead", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Strength.*Cardio.*Classes/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeAttached();

  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.getByLabel("Full Name").fill("A");
  await page.getByLabel("Phone / WhatsApp").fill("123");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: /Submit/i }).click();
  await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
  await expect(page.getByText("Enter a valid phone number")).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
});

test("mobile navigation includes the fitness guide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("link", { name: "Guide", exact: true })).toBeVisible();
});

test("selecting a mobile section moves keyboard focus to the destination", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Go to About section" }).press("Enter");
  await expect(page.locator("#about").getByRole("heading", { level: 2 })).toBeFocused();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});

test("guide and unknown routes have their own titles", async ({ page }) => {
  await page.goto("/guide");
  await expect(page.getByRole("heading", { name: /Progression/i })).toBeVisible();
  await expect(page).toHaveTitle(/Fitness Progression Guide/);
  await page.getByRole("button", { name: "Level 2" }).click();
  await expect(page.getByText("Currently viewing Level 2")).toBeVisible();

  await page.goto("/missing-page");
  await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
  await expect(page).toHaveTitle(/Page Not Found/);
});

test("BMI calculator explains an empty submission", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Calculate My BMI" }).click();
  await expect(page.getByRole("alert")).toContainText("weight");
  await page.getByLabel("Weight (kg)").fill("70");
  await expect(page.getByRole("alert")).toBeHidden();
});

test("BMI results expire when the inputs change", async ({ page }) => {
  await page.goto("/");
  const calculate = page.getByRole("button", { name: "Calculate My BMI" });
  const plan = page.getByText("Recommended Dotfit Plan", { exact: true });
  await page.getByLabel("Weight (kg)").fill("75");
  await page.getByLabel("Height (cm)").fill("170");
  await calculate.click();
  await expect(plan).toBeVisible();

  await page.getByLabel("Weight (kg)").fill("60");
  await expect(plan).toBeHidden();
  await calculate.click();
  await expect(plan).toBeVisible();

  for (const [label, value] of [["Height (cm)", "175"], ["Age", "35"]]) {
    await page.getByLabel(label, { exact: true }).fill(value);
    await expect(plan).toBeHidden();
    await calculate.click();
    await expect(plan).toBeVisible();
  }
  await page.getByRole("button", { name: "Male", exact: true }).click();
  await expect(plan).toBeVisible();
  await page.getByRole("button", { name: "Female", exact: true }).click();
  await expect(plan).toBeHidden();
});

test("coach uses its local fallback when the conversation API is unavailable", async ({ page }) => {
  await page.route("**/api/openrouter/conversations", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Coach unavailable" }),
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();

  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Message the AI coach").fill("Fix my squat");
  await dialog.getByRole("button", { name: "Send message" }).click();

  await expect(dialog.getByText(/progressive overload/i)).toBeVisible();
  await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
  await expect(dialog.getByText(/Offline coach mode/i)).toBeVisible();
  await expect(dialog.getByText(/couldn't connect to the coaching service/i)).toHaveCount(0);
});

test("coach uses its local fallback when the streaming provider returns an error", async ({ page }) => {
  await page.route("**/api/openrouter/conversations", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ id: 22, accessToken: "test-conversation-token" }),
    }),
  );
  await page.route("**/api/openrouter/conversations/22/messages", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: 'data: {"error":"AI service temporarily unavailable"}\n\n',
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();

  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id"))).not.toBeNull();
  await dialog.getByLabel("Message the AI coach").fill("Fix my squat");
  await dialog.getByRole("button", { name: "Send message" }).click();

  await expect(dialog.getByText(/progressive overload/i)).toBeVisible();
  await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
  await expect(dialog.getByText(/AI service temporarily unavailable/i)).toHaveCount(0);
});

for (const [variant, body] of [
  ["done event only", 'data: {"done":true}\n\n'],
  ["whitespace until EOF", 'data: {"content":" "}\n\n'],
  ["buffered done event", 'data: {"done":true}'],
] as const) {
  test(`coach falls back after an empty successful stream: ${variant}`, async ({ page }) => {
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.hostname === "127.0.0.1" ? route.continue() : route.abort();
    });
    await page.route("**/api/openrouter/conversations", (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 26, accessToken: "synthetic-conversation-token" }),
      }),
    );
    await page.route("**/api/openrouter/conversations/26/messages", (route) =>
      route.fulfill({ status: 200, contentType: "text/event-stream", body }),
    );

    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();

    const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    const input = dialog.getByLabel("Message the AI coach");
    const question = "Where can I find Dotfit?";
    await input.fill(question);
    await dialog.getByRole("button", { name: "Send message" }).click();

    await expect(dialog.getByText(question, { exact: true })).toHaveCount(1);
    await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
    await expect(dialog.getByText(/Use the website for gym timing/i)).toBeVisible();
    await expect(input).toBeEnabled();
  });
}

test("clearing a coach session deletes its server conversation without creating a replacement", async ({ page }) => {
  let createdCount = 0;
  let deletedToken: string | null = null;

  await page.route("**/api/openrouter/conversations", (route) => {
    if (route.request().method() === "POST") {
      createdCount += 1;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 23, accessToken: "test-conversation-token" }),
      });
    }
    return route.fallback();
  });
  await page.route("**/api/openrouter/conversations/23", (route) => {
    if (route.request().method() === "DELETE") {
      deletedToken = route.request().headers()["x-conversation-token"] ?? null;
      return route.fulfill({ status: 204 });
    }
    return route.fallback();
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  await expect.poll(() => createdCount).toBe(1);

  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await dialog.getByLabel("Message the AI coach").fill("Private draft");
  await dialog.getByRole("button", { name: "Clear conversation" }).click();

  await expect.poll(() => deletedToken).toBe("test-conversation-token");
  await expect(dialog.getByLabel("Message the AI coach")).toHaveValue("");
  expect(createdCount).toBe(1);
});

test("clearing while a conversation is being created discards the late server session", async ({ page }) => {
  let resolveCreation: (() => void) | undefined;
  let deletedToken: string | null = null;

  await page.route("**/api/openrouter/conversations", async (route) => {
    if (route.request().method() === "POST") {
      await new Promise<void>((resolve) => {
        resolveCreation = resolve;
      });
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 24, accessToken: "late-conversation-token" }),
      });
    }
    return route.fallback();
  });
  await page.route("**/api/openrouter/conversations/24", (route) => {
    if (route.request().method() === "DELETE") {
      deletedToken = route.request().headers()["x-conversation-token"] ?? null;
      return route.fulfill({ status: 204 });
    }
    return route.fallback();
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  await expect.poll(() => typeof resolveCreation).toBe("function");

  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await dialog.getByRole("button", { name: "Clear conversation" }).click();
  resolveCreation!();

  await expect.poll(() => deletedToken).toBe("late-conversation-token");
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")))
    .toBeNull();
});

test("clearing while a stored conversation loads deletes the stored server session", async ({ page }) => {
  let resolveLoad: (() => void) | undefined;
  let deletedToken: string | null = null;

  await page.addInitScript(() => {
    sessionStorage.setItem(
      "dotfit_chat_conv_id",
      JSON.stringify({ id: 25, token: "stored-conversation-token" }),
    );
  });
  await page.route("**/api/openrouter/conversations/25", async (route) => {
    if (route.request().method() === "GET") {
      await new Promise<void>((resolve) => {
        resolveLoad = resolve;
      });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ messages: [] }),
      });
    }
    if (route.request().method() === "DELETE") {
      deletedToken = route.request().headers()["x-conversation-token"] ?? null;
      return route.fulfill({ status: 204 });
    }
    return route.fallback();
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  await expect.poll(() => typeof resolveLoad).toBe("function");

  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await dialog.getByRole("button", { name: "Clear conversation" }).click();
  resolveLoad!();

  await expect.poll(() => deletedToken).toBe("stored-conversation-token");
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")))
    .toBeNull();
});

test("trial form hands the lead to WhatsApp when the site cannot save it", async ({ page }) => {
  await page.route("**/api/contacts", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill({
      status: 405,
      contentType: "text/html",
      body: "<html><title>405 Not Allowed</title></html>",
    });
  });

  await page.goto("/");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.getByLabel("Full Name").fill("Asha Patil");
  await page.getByLabel("Phone / WhatsApp").fill("9527237213");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "Free Trial (No payment required)" }).click();
  await page.getByRole("button", { name: /Submit/i }).click();

  const handoff = page.getByRole("link", { name: "Send on WhatsApp" });
  await expect(handoff).toBeVisible();
  const href = await handoff.getAttribute("href");
  expect(href).toContain("https://wa.me/919527237213?text=");
  expect(decodeURIComponent(href ?? "")).toContain("Name: Asha Patil");
  expect(decodeURIComponent(href ?? "")).toContain("Plan: Free Trial");
  await expect(page.getByText("You're In")).toHaveCount(0);

  await page
    .getByRole("heading", { name: "3 Months", exact: true })
    .locator("..")
    .getByRole("button", { name: "Select Plan" })
    .click();
  await expect(page.getByRole("link", { name: "Send on WhatsApp" })).toHaveCount(0);
  await expect(page.getByRole("combobox")).toContainText("3 Months");
  await expect(page.getByLabel("Full Name")).toHaveValue("Asha Patil");
});

test("coach offers jump-to-latest after the transcript is scrolled up", async ({ page }) => {
  const paragraph = "Keep the rep controlled and stop if the joint hurts. ".repeat(30);
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "dotfit_chat_conv_id",
      JSON.stringify({ id: 41, token: "scroll-token" }),
    );
  });
  await page.route("**/api/openrouter/conversations/41", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: 41,
        messages: Array.from({ length: 8 }, (_, index) => ({
          role: index % 2 === 0 ? "user" : "assistant",
          content: paragraph,
        })),
      }),
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect(dialog.getByText(/Keep the rep controlled/).first()).toBeVisible();
  const scroller = dialog.locator(".scroll-smooth");
  await expect
    .poll(() => scroller.evaluate((el) => el.scrollHeight - el.clientHeight))
    .toBeGreaterThan(80);
  await scroller.evaluate((el) => {
    el.scrollTop = 0;
    // Element scroll events are UIEvents that do not bubble; mirror that faithfully.
    el.dispatchEvent(new UIEvent("scroll"));
  });
  await expect(dialog.getByRole("button", { name: "Scroll to latest messages" })).toBeVisible();
});


for (const status of [401, 404, 503]) {
  test(`coach recovers after an HTTP ${status} message failure`, async ({
    page,
  }) => {
    let createdCount = 0;
    const messageIds: string[] = [];
    await page.route("**/api/openrouter/conversations", (route) => {
      createdCount += 1;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: 29 + createdCount,
          accessToken: `test-token-${createdCount}`,
        }),
      });
    });
    await page.route(
      /\/api\/openrouter\/conversations\/\d+\/messages$/,
      (route) => {
        messageIds.push(
          new URL(route.request().url()).pathname.split("/").at(-2)!,
        );
        const invalidSession = status === 401 || status === 404;
        return (invalidSession && messageIds.at(-1) === "30") ||
          messageIds.length === 1
          ? route.fulfill({
              status,
              contentType: "application/json",
              body: JSON.stringify({ error: "Session unavailable" }),
            })
          : route.fulfill({
              status: 200,
              contentType: "text/event-stream",
              body: 'data: {"content":"The connection recovered."}\n\ndata: {"done":true}\n\n',
            });
      },
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    await expect.poll(() => createdCount).toBe(1);
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
      )
      .not.toBeNull();
    await dialog.getByLabel("Message the AI coach").fill("Fix my squat");
    await dialog.getByRole("button", { name: "Send message" }).click();
    await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
    await dialog.getByLabel("Message the AI coach").fill("Try the coach again");
    await dialog.getByRole("button", { name: "Send message" }).click();
    await expect(
      dialog.getByText("The connection recovered.", { exact: true }),
    ).toBeVisible();
    const invalidSession = status === 401 || status === 404;
    expect(createdCount).toBe(invalidSession ? 2 : 1);
    expect(messageIds).toEqual(invalidSession ? ["30", "31"] : ["30", "30"]);
  });
}

for (const failure of ["503", "network"]) {
  test(`coach retains a stored session after a ${failure} restore failure`, async ({
    page,
  }) => {
    let createdCount = 0;
    await page.addInitScript(() =>
      sessionStorage.setItem(
        "dotfit_chat_conv_id",
        JSON.stringify({ id: 31, token: "valid-stored-token" }),
      ),
    );
    await page.route("**/api/openrouter/conversations/31", (route) =>
      failure === "network"
        ? route.abort()
        : route.fulfill({
            status: 503,
            contentType: "application/json",
            body: "{}",
          }),
    );
    await page.route("**/api/openrouter/conversations", (route) => {
      createdCount += 1;
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 44, accessToken: "replacement-token" }),
      });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
    expect(createdCount).toBe(0);
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
      )
      .toBe(JSON.stringify({ id: 31, token: "valid-stored-token" }));
  });
}

test("a late rejected send preserves a newer initialized session", async ({
  page,
}) => {
  let createdCount = 0;
  let releaseInitial = () => {};
  let releaseRejected = () => {};
  const initialGate = new Promise<void>((resolve) => {
    releaseInitial = resolve;
  });
  const rejectedGate = new Promise<void>((resolve) => {
    releaseRejected = resolve;
  });
  let messageStarted = () => {};
  const messageReady = new Promise<void>((resolve) => {
    messageStarted = resolve;
  });
  await page.route("**/api/openrouter/conversations", async (route) => {
    createdCount += 1;
    const number = createdCount;
    if (number === 1) await initialGate;
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: 30 + number,
        accessToken: `valid-token-${number}`,
      }),
    });
  });
  await page.route(
    "**/api/openrouter/conversations/32/messages",
    async (route) => {
      messageStarted();
      await rejectedGate;
      return route.fulfill({
        status: 401,
        contentType: "application/json",
        body: "{}",
      });
    },
  );
  await page.route("**/api/openrouter/conversations/31/messages", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: 'data: {"content":"The newer session still works."}\n\ndata: {"done":true}\n\n',
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect.poll(() => createdCount).toBe(1);
  await dialog.getByLabel("Message the AI coach").fill("Fix my squat");
  await dialog.getByRole("button", { name: "Send message" }).click();
  await messageReady;
  releaseInitial();
  const expected = JSON.stringify({ id: 31, token: "valid-token-1" });
  await expect
    .poll(() =>
      page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
    )
    .toBe(expected);
  releaseRejected();
  await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Fix my squat", { exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
    )
    .toBe(expected);
  await dialog
    .getByLabel("Message the AI coach")
    .fill("Continue with the valid session");
  await dialog.getByRole("button", { name: "Send message" }).click();
  await expect(
    dialog.getByText("The newer session still works.", { exact: true }),
  ).toBeVisible();
  expect(createdCount).toBe(2);
});

for (const restoreStatus of [200, 401, 404, 503]) {
  test(`a late ${restoreStatus} restore preserves a newly created session`, async ({
    page,
  }) => {
    let releaseRestore = () => {};
    const restoreGate = new Promise<void>((resolve) => {
      releaseRestore = resolve;
    });
    let restored = () => {};
    const restoreFinished = new Promise<void>((resolve) => {
      restored = resolve;
    });
    const messageIds: string[] = [];
    const messageTokens: string[] = [];
    await page.addInitScript(() =>
      sessionStorage.setItem(
        "dotfit_chat_conv_id",
        JSON.stringify({ id: 31, token: "old-stored-token" }),
      ),
    );
    await page.route("**/api/openrouter/conversations/31", async (route) => {
      await restoreGate;
      await route.fulfill({
        status: restoreStatus,
        contentType: "application/json",
        body: JSON.stringify({ messages: [] }),
      });
      restored();
    });
    await page.route("**/api/openrouter/conversations", (route) =>
      route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 32, accessToken: "new-session-token" }),
      }),
    );
    await page.route(
      /\/api\/openrouter\/conversations\/\d+\/messages$/,
      (route) => {
        const id = new URL(route.request().url()).pathname.split("/").at(-2)!;
        messageIds.push(id);
        messageTokens.push(
          route.request().headers()["x-conversation-token"] ?? "",
        );
        return route.fulfill({
          status: 200,
          contentType: "text/event-stream",
          body: `data: {"content":"Response ${messageIds.length} from ${id}."}\n\ndata: {"done":true}\n\n`,
        });
      },
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
    await dialog.getByLabel("Message the AI coach").fill("Fix my squat");
    await dialog.getByRole("button", { name: "Send message" }).click();
    await expect(
      dialog.getByText("Response 1 from 32.", { exact: true }),
    ).toBeVisible();
    releaseRestore();
    await restoreFinished;
    await dialog
      .getByLabel("Message the AI coach")
      .fill("Continue the new session");
    await dialog.getByRole("button", { name: "Send message" }).click();
    await expect(
      dialog.getByText("Response 2 from 32.", { exact: true }),
    ).toBeVisible();
    expect(messageIds).toEqual(["32", "32"]);
    expect(messageTokens).toEqual(["new-session-token", "new-session-token"]);
    await expect
      .poll(() =>
        page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id")),
      )
      .toBe(JSON.stringify({ id: 32, token: "new-session-token" }));
  });
}
