import { defineConfig } from "astro/config";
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
        PageFrame: "./src/integrations/starlight/PageFrame.astro",
        SkipLink: "./src/components/site/SkipLink.astro",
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
