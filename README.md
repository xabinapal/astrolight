# Astrolight

Astrolight is a reusable starting point for a static website and documentation. Astro builds
the site, and Starlight renders the documentation. The homepage and docs are
placeholder content to replace for each project.

## Development

Development requires Node.js 26.8.1 or newer in the Node 26 line, npm 12, and
Make. Start the local site with:

```sh
make dev
```

This installs locked dependencies when needed. `make bootstrap` explicitly
reinstalls them. Run `make help` for the canonical formatting, lint, security,
test, build, and release-gate commands. `make preview` serves the latest build.
Pull-request CI runs formatting, lint, dependency security, tests, and the
production build. It also tests a GitHub Pages project path.

## Structure

Astro pages live in `src/pages/`, shared styles in `src/styles/`, and Starlight
content in `src/content/docs/docs/`. The nested content directory gives the
documentation the `/docs/` path while the homepage remains at `/`. The site owns
its 404 page, and `src/content/i18n/` contains Starlight UI label overrides.
Tests live in `test/` and check the generated site.

## Using the template

Replace the placeholder pages and documentation and adapt the design guidance
for the adopting project. Update the placeholder content assertions in
`test/site.test.mjs` as the pages change. Set a project-specific package name
with npm and update the lockfile:

```sh
npm pkg set name=your-project-name
npm install --package-lock-only
```

The default local site origin, `https://example.com`, is a placeholder used for
canonical URLs and the sitemap. For deployment, configure the actual site URL;
see [docs/releasing.md](docs/releasing.md).

## Releases and deployment

Release Please maintains a version and changelog pull request. Merging that pull
request creates a GitHub release and `v<major>.<minor>.<patch>` tag; the tag
workflow validates the release and deploys the built site to GitHub Pages.
Ordinary pushes do not deploy. See [docs/releasing.md](docs/releasing.md) for
setup, release gates, and the custom domain.

## License

Apache License 2.0. See [LICENSE](LICENSE).
