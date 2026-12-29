import AxeBuilder from "@axe-core/playwright";
import { documentationPath } from "../../src/data/documentation.ts";
import { site } from "../../src/lib/site.ts";
import { expect, localPages, test } from "./site-fixture";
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
  await page.goto(`${base}/`);
  await page.evaluate(() => document.fonts.ready);
  const home = await controls();
  await page.goto(`${base}${docs}`);
  await page.evaluate(() => document.fonts.ready);
  expect(await controls()).toEqual(home);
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

for (const width of [320, 1440]) {
  test(`documentation is accessible and reflows at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${base}${docs}`);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("documentation search opens and closes by keyboard", async ({ page }) => {
  await page.goto(`${base}${docs}`);
  const search = page.getByRole("button", { name: /Search documentation/ });
  await expect(search).toBeEnabled();
  await search.focus();
  await page.evaluate(() => {
    document.querySelector("main")?.setAttribute("style", "min-height: 2000px");
    window.scrollTo({ top: 250, behavior: "instant" });
  });
  await expect(page.locator(".site-header")).toHaveClass(/nav-compact/);
  const position = () =>
    page.locator("main").evaluate((article) => {
      const { x, y, width, height } = article.getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    });
  const before = await position();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Search documentation" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  await page.mouse.move(8, 200);
  await page.mouse.wheel(0, 160);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(search).toBeFocused();
  expect(await position()).toEqual(before);
  expect(await page.evaluate(() => window.scrollY)).toBe(250);
});

test("documentation search is available and returns results throughout the site", async ({
  page,
}) => {
  await page.goto(`${base}${docs}`);
  const heading = (await page.locator("main h1").textContent())?.trim();
  if (!heading) throw new Error("Documentation heading is missing");
  const query = heading.match(/[\p{L}\p{N}]{3,}/u)?.[0] ?? heading;
  for (const route of [...new Set([...localPages, "/404.html", docs])]) {
    await page.goto(`${base}${route}`);
    await expect(
      page.getByRole("button", { name: "Search documentation" }),
    ).toBeVisible();
  }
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
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}${docs}`);
  await page.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "2000px";
    const main = document.querySelector("main");
    if (!main) throw new Error("Documentation main content is missing");
    main.append(spacer);
    window.scrollTo({ top: 300, behavior: "instant" });
  });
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
  const website = await page.locator("h1").evaluate((heading) => {
    const root = getComputedStyle(document.documentElement);
    const title = getComputedStyle(heading);
    const footer = document.querySelector(".site-footer");
    if (!footer) throw new Error("The shared footer is missing");
    return {
      background: root.getPropertyValue("--background").trim(),
      foreground: root.getPropertyValue("--foreground").trim(),
      font: root.getPropertyValue("--font-heading-family").trim(),
      titleColor: title.color,
      scrollbar: root.scrollbarColor,
      scrollbarGutter: root.scrollbarGutter,
      footerBackground: getComputedStyle(footer).backgroundColor,
    };
  });
  await page.goto(`${base}${docs}`);
  const documentationNav = page.getByRole("navigation", {
    name: "Documentation",
    exact: true,
  });
  await expect(documentationNav.locator(".sidebar-pane")).toBeVisible();
  const documentation = await page.locator("h1").evaluate((heading) => {
    const root = getComputedStyle(document.documentElement);
    const title = getComputedStyle(heading);
    const footer = document.querySelector(".site-footer");
    if (!footer) throw new Error("The shared footer is missing");
    return {
      background: root.getPropertyValue("--background").trim(),
      foreground: root.getPropertyValue("--foreground").trim(),
      font: root.getPropertyValue("--font-heading-family").trim(),
      titleColor: title.color,
      scrollbar: root.scrollbarColor,
      scrollbarGutter: root.scrollbarGutter,
      footerBackground: getComputedStyle(footer).backgroundColor,
    };
  });
  expect(documentation).toEqual(website);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    "content",
    site.name,
  );
  await expect(
    page.getByRole("link", { name: `${site.name} home` }),
  ).toHaveAttribute("href", `${base}/`);
});

for (const width of [390, 1280]) {
  test(`documentation headings use shared typography at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const styles = async () => {
      const headings = [
        "main h1",
        "[data-test-h2]",
        "[data-test-h3]",
        "[data-test-h4]",
      ];
      return Promise.all(
        headings.map((selector) =>
          page
            .locator(selector)
            .first()
            .evaluate((heading) => {
              const style = getComputedStyle(heading);
              return {
                family: style.fontFamily,
                size: style.fontSize,
                weight: style.fontWeight,
                lineHeight: style.lineHeight,
                spacing: style.letterSpacing,
                wrapping: style.textWrap,
              };
            }),
        ),
      );
    };
    await page.goto(`${base}/`);
    await page.locator("main").evaluate((main) => {
      main.insertAdjacentHTML(
        "beforeend",
        '<h2 class="display-2" data-test-h2>Section</h2><h3 class="display-3" data-test-h3>Subsection</h3><h4 class="display-3" data-test-h4>Detail</h4>',
      );
    });
    const website = await styles();
    await page.goto(`${base}${docs}`);
    await page.locator(".sl-markdown-content").evaluate((main) => {
      main.insertAdjacentHTML(
        "beforeend",
        "<h2 data-test-h2>Section</h2><h3 data-test-h3>Subsection</h3><h4 data-test-h4>Detail</h4>",
      );
    });
    expect(await styles()).toEqual(website);
  });
}

test("shared components keep their website styles in documentation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const faq = page
    .locator("main section")
    .filter({
      has: page.locator("details > summary"),
    })
    .first();
  const related = page
    .locator("main section")
    .filter({
      has: page.locator("h3"),
    })
    .first();
  for (const route of localPages) {
    await page.goto(`${base}${route}`);
    if ((await faq.count()) && (await related.count())) break;
  }
  test.skip(
    !(await faq.count()) || !(await related.count()),
    "No shared FAQ and related pages are in use",
  );
  const faqStyle = () =>
    faq
      .locator("details")
      .first()
      .evaluate((details) => {
        const summary = details.querySelector("summary");
        if (!summary) throw new Error("FAQ summary is missing");
        const detailStyle = getComputedStyle(details);
        const summaryStyle = getComputedStyle(summary);
        return {
          border: detailStyle.borderInlineStartWidth,
          padding: detailStyle.paddingInlineStart,
          summaryMargin: summaryStyle.marginInlineStart,
          summaryPadding: summaryStyle.paddingInlineStart,
          marker: getComputedStyle(summary, "::before").content,
        };
      });
  const titleStyle = () =>
    related
      .locator("h3")
      .first()
      .evaluate((heading) => {
        const style = getComputedStyle(heading);
        return {
          size: style.fontSize,
          weight: style.fontWeight,
          lineHeight: style.lineHeight,
          spacing: style.letterSpacing,
        };
      });
  const expectedFaq = await faqStyle();
  const expectedTitle = await titleStyle();
  const markup = await Promise.all([
    faq.evaluate((node) => node.outerHTML),
    related.evaluate((node) => node.outerHTML),
  ]);
  await page.goto(`${base}${docs}`);
  await page.locator(".sl-markdown-content").evaluate((node, sections) => {
    node.insertAdjacentHTML("beforeend", sections.join(""));
  }, markup);
  expect(await faqStyle()).toEqual(expectedFaq);
  expect(await titleStyle()).toEqual(expectedTitle);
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
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  await expect(footer).toHaveAttribute("inert", "");
  await expect(siteMenu).toHaveAttribute("inert", "");
  await sidebar.evaluate((pane) => {
    pane.scrollTop = pane.scrollHeight;
  });
  await page.mouse.move(80, 320);
  await page.mouse.wheel(0, 240);
  await page.keyboard.press("Escape");
  await expect(sidebar).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(250);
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
