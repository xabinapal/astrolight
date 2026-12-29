import { documentationPath } from "../../src/data/documentation.ts";
import { site } from "../../src/lib/site.ts";
import { expect, test } from "./site-fixture";
const base = (process.env.ASTRO_BASE_PATH || "").replace(/\/$/, "");
const docs = documentationPath ?? "/docs/";

// Expose the gutter shift that headless Chromium normally hides.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

test("the header stays aligned on short pages and guides", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${base}/404.html`);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true);
  const controls = () =>
    page
      .locator("header :is(.site-name, .desktop-nav, .site-search-trigger)")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return [x, y, width, height];
        }),
      );
  await page.evaluate(() => document.fonts.ready);
  const shortPage = await controls();
  await page.goto(`${base}${docs}`);
  await page.evaluate(() => document.fonts.ready);
  expect(await controls()).toEqual(shortPage);
  for (const width of [799, 800, 1024, 1152, 1280]) {
    await page.setViewportSize({ width, height: 360 });
    await expect(page.locator(".documentation-menu-toggle")).toBeVisible({
      visible: width < 800,
    });
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    await expect
      .poll(() =>
        page.evaluate(() => {
          const footer = document
            .querySelector(".site-footer")
            ?.getBoundingClientRect();
          return Array.from(
            document.querySelectorAll(".sidebar-pane, .right-sidebar"),
          ).every((node) => {
            const box = node.getBoundingClientRect();
            return (
              footer &&
              box.bottom <= footer.top + 1 &&
              box.right <= innerWidth + 1
            );
          });
        }),
      )
      .toBe(true);
  }
});

test("documentation search opens and closes by keyboard", async ({ page }) => {
  await page.goto(`${base}${docs}`);
  const search = page.getByRole("button", { name: /Search documentation/ });
  await expect(search).toBeEnabled();
  await search.focus();
  await page.setViewportSize({ width: 1280, height: 360 });
  await page.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
  const position = () =>
    page.locator("main").evaluate((article) => {
      const { x, y, width, height } = article.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    });
  const before = await position();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Search documentation" });
  await expect(dialog).toBeVisible();
  await page.mouse.move(8, 200);
  await page.mouse.wheel(0, 160);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(search).toBeFocused();
  expect(await position()).toEqual(before);
});

test("documentation search is available and returns results throughout the site", async ({
  page,
}) => {
  await page.goto(`${base}${docs}`);
  const heading = (await page.locator("main h1").textContent())?.trim();
  if (!heading) throw new Error("Documentation heading is missing");
  const query = heading.match(/[\p{L}\p{N}]{3,}/u)?.[0] ?? heading;
  await page.goto(`${base}/`);
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search documentation" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("searchbox", { name: "Search terms" }).fill(query);
  await expect(
    dialog.locator(`a[href^="${base}${docs}"]`).first(),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Close search" }).click();
  await expect(dialog).not.toBeVisible();
});

test("documentation search ignores an older response", async ({ page }) => {
  await page.route("**/pagefind/pagefind.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        export async function search(query, options) {
          if (query === 'old') {
            window.oldSearchStarted = true;
            await new Promise(resolve => { window.finishOldSearch = resolve; });
            setTimeout(() => { window.oldSearchSettled = true; }, 0);
            return { results: [] };
          }
          window.searchFilter = options?.filters?.section;
          return { results: [{ data: async () => ({
            url: '${base}${docs}', meta: { title: 'Matching documentation' }, excerpt: 'Match'
          }) }] };
        }
      `,
    }),
  );
  await page.goto(`${base}/`);
  await page.getByRole("button", { name: "Search documentation" }).click();
  const search = page.getByRole("searchbox", { name: "Search terms" });
  await search.fill("old");
  await page.waitForFunction(() => Reflect.get(window, "oldSearchStarted"));
  await search.fill("new");
  await expect(
    page.getByRole("link", { name: "Matching documentation" }),
  ).toBeVisible();
  await page.evaluate(() =>
    (Reflect.get(window, "finishOldSearch") as () => void)(),
  );
  await page.waitForFunction(() => Reflect.get(window, "oldSearchSettled"));
  await expect(page.locator(".site-search-status")).toHaveText(
    "1 result found.",
  );
  expect(await page.evaluate(() => Reflect.get(window, "searchFilter"))).toBe(
    "documentation",
  );
});

test("documentation navigation follows the compact header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 300 });
  await page.goto(`${base}${docs}`);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await expect(page.locator(".site-header")).toHaveClass(/nav-compact/);
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const header = document.querySelector(".site-header");
        const sidebar = document.querySelector(".sidebar-pane");
        if (!header || !sidebar)
          throw new Error("Documentation navigation is missing");
        return Math.abs(
          header.getBoundingClientRect().bottom -
            sidebar.getBoundingClientRect().top,
        );
      }),
    )
    .toBeLessThan(2);
});

test("documentation uses the website's visual tokens and navigation", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${base}/`);
  const styles = () =>
    page.locator("h1").evaluate((heading) => {
      const root = getComputedStyle(document.documentElement);
      const title = getComputedStyle(heading);
      const footer = document.querySelector(".site-footer");
      if (!footer) throw new Error("The shared footer is missing");
      return {
        background: root.getPropertyValue("--background").trim(),
        foreground: root.getPropertyValue("--foreground").trim(),
        font: root.getPropertyValue("--font-heading-family").trim(),
        titleColor: title.color,
        titleFont: title.fontFamily,
        scrollbar: root.scrollbarColor,
        scrollbarGutter: root.scrollbarGutter,
        footerBackground: getComputedStyle(footer).backgroundColor,
      };
    });
  const website = await styles();
  await page.goto(`${base}${docs}`);
  const documentationNav = page.getByRole("navigation", {
    name: "Documentation",
    exact: true,
  });
  await expect(documentationNav.locator(".sidebar-pane")).toBeVisible();
  expect(await styles()).toEqual(website);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    site.name,
  );
  await expect(
    page.getByRole("link", { name: `${site.name} home` }),
  ).toHaveAttribute("href", `${base}/`);
});

test("documentation and site navigation remain distinct on mobile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}${docs}`);
  const docsMenu = page.getByRole("button", {
    name: "Documentation navigation",
  });
  const siteMenu = page.getByRole("button", { name: "Open menu" });
  const sidebar = page.locator("#starlight__sidebar");
  const footer = page.locator(".site-footer");
  await expect(
    page.getByRole("button", { name: /Search documentation/ }),
  ).toBeVisible();
  await docsMenu.focus();
  await page.evaluate(() => {
    document.querySelector("main")?.setAttribute("style", "min-height: 2000px");
    window.scrollTo({ top: 250, behavior: "instant" });
  });
  await expect(page.locator(".site-header")).toHaveClass(/nav-compact/);
  await page.keyboard.press("Enter");
  await expect(sidebar).toBeVisible();
  await expect(docsMenu).toBeInViewport();
  await expect(footer).toHaveAttribute("inert", "");
  await expect(siteMenu).toHaveAttribute("inert", "");
  await sidebar.evaluate((pane) => {
    pane.scrollTop = pane.scrollHeight;
  });
  await page.mouse.move(80, 320);
  await page.mouse.wheel(0, 240);
  await page.keyboard.press("Escape");
  await expect(sidebar).toBeHidden();
  await expect(footer).not.toHaveAttribute("inert");
  await siteMenu.click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(docsMenu).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(siteMenu).toBeFocused();
});

test("documentation uses the shared keyboard skip link", async ({ page }) => {
  await page.goto(`${base}${docs}`);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute("href", "#_top");
});
