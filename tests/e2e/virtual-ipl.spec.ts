import { test, expect } from "@playwright/test";

test.describe("VIRTUAL IPL End-to-End Multi-Role Suite", () => {
  test("dashboard renders 10 franchises without horizontal overflow on desktop and mobile", async ({
    page,
  }) => {
    await page.goto("/");
    const skipBtn = page.getByRole("button", { name: /Skip Intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }

    await expect(page.getByRole("heading", { name: /VIRTUAL IPL/i })).toBeVisible();
    await expect(page.getByText("Chennai Super Kings").first()).toBeVisible();
    await expect(page.getByText("Lucknow Super Giants").first()).toBeVisible();

    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflowDesktop).toBe(false);

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    const overflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflowMobile).toBe(false);
  });

  test("franchise owner manages own Playing XI & tactics, blocked from editing rival franchise", async ({
    page,
  }) => {
    await page.goto("/login");
    const skipBtn = page.getByRole("button", { name: /Skip Intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }

    await page.getByRole("button", { name: /CSK Owner/i }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15000 });

    // Navigate to Playing XI
    await page.goto("/team/playing-xi");
    await expect(page.getByText("Owner Control")).toBeVisible();
    await expect(page.getByText("Selected: 11 / 11")).toBeVisible();

    await page.getByRole("button", { name: /Save Draft/i }).click();
    await expect(page.getByText(/Playing XI draft saved/i)).toBeVisible();

    // Navigate to Tactics and save
    await page.goto("/team/tactics");
    await page.getByRole("button", { name: /Save Tactics/i }).click();
    await expect(page.getByText(/Tactical draft saved/i)).toBeVisible();

    // Inspect rival MI Playing XI -> strictly read-only
    await page.goto("/team/playing-xi?franchise=MI");
    await expect(page.getByText("Read-Only View")).toBeVisible();
    await expect(page.getByRole("button", { name: /Submit Final XI/i })).toHaveCount(0);
  });

  test("host advances live match ball-by-ball and spectator sees real-time SSE updates without host controls", async ({
    browser,
  }) => {
    const hostContext = await browser.newContext();
    const spectatorContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const spectatorPage = await spectatorContext.newPage();

    // Sign in Host
    await hostPage.goto("/login");
    const skipBtn = hostPage.getByRole("button", { name: /Skip Intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await hostPage.getByRole("button", { name: /Match Host/i }).click();
    await expect(hostPage).toHaveURL(/\/$/, { timeout: 15000 });

    // Open Match 1 in both Host and Spectator tabs
    await hostPage.goto("/match/match-1");
    await spectatorPage.goto("/match/match-1");
    const specSkip = spectatorPage.getByRole("button", { name: /Skip Intro/i });
    if (await specSkip.isVisible().catch(() => false)) {
      await specSkip.click();
    }

    // Spectator must NOT see Host controls
    await expect(
      spectatorPage.getByText("Host Broadcast Controls")
    ).toHaveCount(0);
    await expect(
      spectatorPage.getByText("Realtime Synced")
    ).toBeVisible({ timeout: 10000 });

    // Host starts match if still scheduled
    const startBtn = hostPage.getByRole("button", { name: /Start Match/i });
    if (await startBtn.isVisible().catch(() => false)) {
      await startBtn.click();
    }

    const nextBtn = hostPage.getByRole("button", { name: /Next Event/i });
    await expect(nextBtn).toBeVisible({ timeout: 10000 });

    // Host advances 3 deliveries
    for (let i = 0; i < 3; i++) {
      await nextBtn.click();
      await hostPage.waitForTimeout(350);
    }

    // Spectator sees live updated delivery chips & commentary without refresh
    await expect(
      spectatorPage.getByText(/Awaiting opening delivery/i)
    ).toHaveCount(0, { timeout: 10000 });

    const spectatorScoreBeforeReload = await spectatorPage
      .locator(".font-display.text-5xl")
      .first()
      .innerText();

    // Reload spectator page -> state persists deterministically from DB
    await spectatorPage.reload();
    const spectatorScoreAfterReload = await spectatorPage
      .locator(".font-display.text-5xl")
      .first()
      .innerText();
    expect(spectatorScoreAfterReload).toBe(spectatorScoreBeforeReload);

    await hostContext.close();
    await spectatorContext.close();
  });

  test("fixtures, standings, stats, awards, and admin pages render live data", async ({
    page,
  }) => {
    await page.goto("/fixtures");
    const skipBtn = page.getByRole("button", { name: /Skip Intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await expect(page.getByText(/Showing 74 of 74 matches/i)).toBeVisible();

    await page.goto("/standings");
    await expect(page.getByText("Points Table")).toBeVisible();

    await page.goto("/stats");
    await expect(page.getByText("Player Statistics Centre")).toBeVisible();

    await page.goto("/awards");
    await expect(page.getByText("Orange Cap", { exact: true })).toBeVisible();

    // Admin login & console verification
    await page.goto("/login");
    await page.getByRole("button", { name: /Commissioner/i }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15000 });

    await page.goto("/admin");
    await expect(page.getByText("Tournament Admin Control")).toBeVisible();
    await expect(page.getByText("TOURNAMENT_INITIALIZED")).toBeVisible();
  });
});
