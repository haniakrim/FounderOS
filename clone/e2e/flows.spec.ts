import path from "node:path";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SCREENS_OUT = path.resolve(__dirname, "../../replica/clone-screens");

function attachGuards(page: Page) {
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Browser logs expected 401 responses on negative-case auth assertions
      if (text.includes("status of 401")) return;
      throw new Error(`Console error: ${text}`);
    }
  });
  page.on("response", (res) => {
    if (res.status() >= 500 && !res.url().includes("/api/billing/checkout")) {
      throw new Error(`5xx response (${res.status()}) on ${res.url()}`);
    }
  });
}

async function expectZeroAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test.describe("Match & Co. end-to-end flows & accessibility", () => {
  test.beforeEach(async ({ page }) => {
    attachGuards(page);
  });

  test("Public launch, pricing, and legal pages pass axe a11y", async ({ page }) => {
    await page.goto("/welcome");
    await expect(
      page.getByRole("heading", { name: /run your company with agents/i })
    ).toBeVisible();
    await expectZeroAxeViolations(page);

    await page.goto("/pricing");
    await expect(
      page.getByRole("heading", { name: /flat workspace pricing/i })
    ).toBeVisible();
    await expectZeroAxeViolations(page);

    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: /privacy policy/i })).toBeVisible();
    await expectZeroAxeViolations(page);
  });

  test("F03 gated redirect + F01 password sign-in + wrong password negative case", async ({
    page,
  }) => {
    // Unauthenticated visit to /deals redirects to /login?next=%2Fdeals
    await page.goto("/deals");
    await expect(page).toHaveURL(/\/login\?next=%2Fdeals/);
    await page.screenshot({ path: path.join(SCREENS_OUT, "S02-login.png") });
    await expectZeroAxeViolations(page);

    // Negative case: wrong password shows inline role="alert" error
    await page.getByLabel(/Email/i).fill("demo@workspace.test");
    await page.getByLabel(/^Password/i).fill("wrong-password-attempt");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page.locator("#login-error")).toContainText(/did not match/i);

    // Happy path: seeded demo credentials sign in and honor ?next=/deals
    await page.getByLabel(/^Password/i).fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/deals$/);
    await expect(page.getByRole("heading", { name: /Client funnel/i })).toBeVisible();
    await expectZeroAxeViolations(page);
  });

  test("F02 magic-link company signup -> name company -> dashboard + mobile 390px check", async ({
    page,
  }) => {
    const uniqueEmail = `founder-${Date.now()}@matchco.test`;

    await page.goto("/signup");
    await page.screenshot({ path: path.join(SCREENS_OUT, "S03-signup.png") });
    await expectZeroAxeViolations(page);

    await page.getByLabel(/Work email/i).fill(uniqueEmail);
    await page.getByRole("button", { name: /Email me a verification link/i }).click();

    const devLink = page.getByRole("link", { name: /Continue with local verification link/i });
    await expect(devLink).toBeVisible();
    await devLink.click();

    await expect(page).toHaveURL(/\/name-company/);
    await expectZeroAxeViolations(page);

    await page.getByLabel(/Company name/i).fill("Meridian Labs");
    await page.getByRole("button", { name: /Open workspace/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: /Company overview/i })).toBeVisible();
    await expectZeroAxeViolations(page);

    // Mobile width check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("heading", { name: /Your agents/i })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });

    // Trigger a review-gated agent run, verify approval banner, and approve it
    await page.getByRole("button", { name: /^Start run$/i }).first().click();
    await expect(
      page.getByRole("heading", { name: /waiting for your approval/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Approve & execute/i }).click();
    await expect(page.getByText(/Succeeded/i).first()).toBeVisible();

    // Quick capture (Command+K) creates a deal in 1 step
    await page.getByRole("button", { name: /Quick capture/i }).click();
    await page.getByRole("tab", { name: /Client deal/i }).click();
    await page.getByLabel(/Client or deal name/i).fill("Aether Systems Pilot");
    await page.getByRole("button", { name: /Save to workspace/i }).click();

    // Export JSON & CSV return 200 with valid content
    const jsonExport = await page.request.get("/api/export");
    expect(jsonExport.status()).toBe(200);
    expect(await jsonExport.text()).toContain("Aether Systems Pilot");

    const csvExport = await page.request.get("/api/export?format=csv&table=deals");
    expect(csvExport.status()).toBe(200);
    expect(await csvExport.text()).toContain("Aether Systems Pilot");

    // Account deletion cascades and redirects to /signup?deleted=1
    await page.goto("/settings");
    await expectZeroAxeViolations(page);
    await page.getByRole("button", { name: /Permanently delete account/i }).click();
    await expect(page).toHaveURL(/\/signup\?deleted=1/);
  });

  test("Walks every signed-in workspace screen, checks axe a11y, and saves clone screenshots", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/Email/i).fill("demo@workspace.test");
    await page.getByLabel(/^Password/i).fill("correct-horse-battery-staple");
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const routes: Array<{ path: string; heading: RegExp; shot?: string }> = [
      { path: "/dashboard", heading: /Company overview/i, shot: "S05-company-now.png" },
      { path: "/agents", heading: /Agents, lanes & run history/i, shot: "S08-agents.png" },
      { path: "/approvals", heading: /Approvals & run limits/i, shot: "S12-approvals.png" },
      { path: "/workflows", heading: /Saved workflows/i, shot: "S16-workflows.png" },
      { path: "/people", heading: /People, roles & caps/i, shot: "S07-people.png" },
      { path: "/timeline", heading: /Activity timeline & audit log/i, shot: "S11-timeline.png" },
      { path: "/inbox", heading: /Unified inbox/i },
      { path: "/deals", heading: /Client funnel/i },
      { path: "/tasks", heading: /Task board/i },
      { path: "/knowledge", heading: /Knowledge core/i, shot: "S15-knowledge-base.png" },
      { path: "/finance", heading: /Finance & billing/i, shot: "S10-spend.png" },
      { path: "/social", heading: /Growth, campaigns & studio/i },
      { path: "/integrations", heading: /Integrations/i },
      { path: "/roadmap", heading: /Product roadmap/i },
      { path: "/settings", heading: /Workspace settings/i, shot: "S18-settings.png" },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByRole("heading", { name: r.heading })).toBeVisible();
      await expectZeroAxeViolations(page);
      if (r.shot) {
        await page.screenshot({ path: path.join(SCREENS_OUT, r.shot) });
      }
    }
  });
});
