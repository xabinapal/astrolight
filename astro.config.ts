import { defineConfig } from "astro/config";
import { selectAll } from "@astrojs/starlight/expressive-code/hast";
import starlight from "@astrojs/starlight";
import { createSiteConfig } from "./src/lib/site-config.ts";
import { site } from "./src/lib/site.ts";

export default defineConfig(
  createSiteConfig([
    starlight({
      title: site.name,
      locales: { root: { label: site.language, lang: site.language } },
      head: [
        { tag: "meta", attrs: { name: "author", content: site.name } },
        {
          tag: "meta",
          attrs: { name: "theme-color", content: site.themeColor },
        },
        { tag: "meta", attrs: { name: "robots", content: "index,follow" } },
        { tag: "meta", attrs: { property: "og:locale", content: site.locale } },
      ],
      disable404Route: true,
      customCss: ["./src/styles/starlight.css"],
      components: {
        Head: "./src/integrations/starlight/Head.astro",
        // The site shell renders this header. Omit Starlight's default search styles.
        Header: "./src/components/site/Header.astro",
        PageFrame: "./src/integrations/starlight/PageFrame.astro",
        SkipLink: "./src/components/site/SkipLink.astro",
      },
      expressiveCode: {
        themes: ["starlight-light"],
        plugins: [
          {
            name: "Multiline documentation examples",
            hooks: {
              postprocessRenderedBlockGroup({ renderData: { groupAst } }) {
                // Keep wide examples keyboard-scrollable.
                for (const pre of selectAll("pre", groupAst))
                  pre.properties.tabIndex = 0;

                // Expressive Code uses DEL between lines, which is invalid in HTML.
                for (const { properties } of selectAll(
                  "button[data-code]",
                  groupAst,
                )) {
                  if (typeof properties.dataCode === "string")
                    properties.dataCode = properties.dataCode.replaceAll(
                      "\u007f",
                      "\n",
                    );
                }
              },
            },
          },
        ],
      },
      sidebar: [
        {
          label: "Documentation",
          items: [{ autogenerate: { directory: "docs" } }],
        },
      ],
    }),
  ]),
);
