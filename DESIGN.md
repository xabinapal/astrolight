---
name: Astrolight
---

# Astrolight design

## Overview and source of truth

The public site combines an Astro product landing page with Starlight
documentation. The current landing page is a functional placeholder; it is not
an approved visual identity or a finished design system. The implementation is
in `src/pages/index.astro` and `src/styles/global.css`. Starlight owns the
current documentation layout and theme. The site-owned `src/pages/404.astro`
uses the landing page styles and links back to the product page and docs.

## Layout and components

Keep the product page and `/docs/` navigation distinct and linked. Use semantic
page landmarks and headings. Design responsive layouts that fit narrow screens
without horizontal scrolling. Reuse shared components and styles when patterns
emerge instead of duplicating them across pages.

The current placeholder uses a centered content column, system typography, a
light background, dark text, and underlined links. Do not treat these provisional
values as a brand palette, type system, or a requirement for the finished site.

## Accessibility and interaction

All navigation and controls must work by keyboard and have visible focus. Use
meaningful link and control labels, sufficient text contrast, and semantic HTML.
Do not communicate state by color alone. If motion is introduced, respect
`prefers-reduced-motion`. Represent loading, empty, error, and success states
when the corresponding interactive workflows exist.

## Maintenance

Update this document with approved design decisions whenever shared styles,
layout, components, interaction, accessibility, or visual direction change.
Separate future design targets from current implementation; do not present
placeholder styling as approved branding.
