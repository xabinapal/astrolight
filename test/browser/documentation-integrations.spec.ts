import { documentationPath } from "../../src/data/documentation.ts";
import { expect, expectNoticeInView, test } from "./site-fixture";

const base = (process.env.ASTRO_BASE_PATH || "").replace(/\/$/, "");

test("documentation and website share consent preferences", async ({
  page,
}) => {
  await page.goto(`${base}/`);
  await page
    .getByRole("region", { name: "Cookie preferences" })
    .getByRole("button", { name: "Reject optional" })
    .click();
  const footer = page.locator('.site-footer [data-cc="show-preferencesModal"]');
  const dialog = page.getByRole("dialog");
  const analytics = dialog.locator('input[value="analytics"]');
  const save = dialog.locator('[data-role="save"]');
  await footer.click();
  await analytics.check();
  await page.keyboard.press("Control+k");
  await expect(page.locator(".site-search-dialog")).not.toHaveAttribute("open");
  await expect(analytics).toBeChecked();
  await save.click();
  await page.goto(`${base}${documentationPath}`);
  await footer.click();
  await expect(analytics).toBeChecked();
  await analytics.uncheck();
  const reloaded = page.waitForEvent("load");
  await save.click();
  await reloaded;
  await page.goto(`${base}/`);
  await footer.click();
  await expect(analytics).not.toBeChecked();
});

test("documentation navigation keeps the cookie notice in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${base}${documentationPath}`);
  const host = page.locator("[data-cookie-consent]");
  const banner = host.locator('[role="region"]');
  await expectNoticeInView(banner);
  await page.getByRole("button", { name: "Search documentation" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expectNoticeInView(banner, page.locator(".site-search-dialog"));
  await page.keyboard.press("Escape");
  await expectNoticeInView(banner);

  await page.getByRole("button", { name: "Documentation navigation" }).click();
  await expect(host).toHaveAttribute("inert", "");
  await expectNoticeInView(banner, page.locator("#starlight__sidebar"));
  await page.keyboard.press("Escape");
  await expect(host).not.toHaveAttribute("inert");
  await expectNoticeInView(banner);

  await page.setViewportSize({ width: 844, height: 320 });
  await expectNoticeInView(banner, page.locator("#starlight__sidebar"));
});
