import { expect, test } from "./site-fixture";
import { documentationPath } from "../../src/data/documentation.ts";
const base = (process.env.ASTRO_BASE_PATH || "").replace(/\/$/, "");

test("documentation and website share consent preferences", async ({
  page,
}) => {
  test.skip(
    process.env.RUN_INTEGRATION_TESTS !== "true",
    "Requires the non-delivering fixture build",
  );
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => false }),
  );
  await page.goto(`${base}/`);
  await page
    .getByRole("region", { name: "Cookie preferences" })
    .getByRole("button", { name: "Reject optional" })
    .click();
  const preferences = page.getByRole("dialog", { name: "Cookie preferences" });
  const open = () =>
    page
      .locator(".site-footer")
      .getByRole("button", { name: "Cookie preferences" })
      .click();
  await open();
  await preferences.getByRole("checkbox", { name: "Analytics" }).check();
  await page.keyboard.press("Control+k");
  await expect(page.locator(".site-search-dialog")).not.toHaveAttribute("open");
  await expect(preferences).toBeVisible();
  await expect(
    preferences.getByRole("checkbox", { name: "Analytics" }),
  ).toBeChecked();
  await preferences.getByRole("button", { name: "Save preferences" }).click();
  await page.goto(`${base}${documentationPath}`);
  const docsPreferencesButton = page.getByRole("button", {
    name: "Cookie preferences",
  });
  await expect(docsPreferencesButton).toBeVisible();
  await docsPreferencesButton.click();
  const docsPreferences = page.getByRole("dialog", {
    name: "Cookie preferences",
  });
  await expect(
    docsPreferences.getByRole("checkbox", { name: "Analytics" }),
  ).toBeChecked();
  await docsPreferences.getByRole("checkbox", { name: "Analytics" }).uncheck();
  const reloaded = page.waitForEvent("load");
  await docsPreferences
    .getByRole("button", { name: "Save preferences" })
    .click();
  await reloaded;
  await page.goto(`${base}/`);
  await open();
  await expect(
    preferences.getByRole("checkbox", { name: "Analytics" }),
  ).not.toBeChecked();
});

test("documentation navigation keeps the consent banner out of its modal", async ({
  page,
}) => {
  test.skip(
    process.env.RUN_INTEGRATION_TESTS !== "true",
    "Requires the non-delivering fixture build",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "webdriver", { get: () => false }),
  );
  await page.goto(`${base}${documentationPath}`);
  const host = page.locator("[data-cookie-consent]");
  const banner = page.getByRole("region", { name: "Cookie preferences" });
  await expect(banner).toBeVisible();
  await page.getByRole("button", { name: "Documentation navigation" }).click();
  await expect(host).toHaveAttribute("inert", "");
  await expect(banner).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(host).not.toHaveAttribute("inert");
  await expect(banner).toBeVisible();
});
