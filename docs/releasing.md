# Releasing Astrolight

Release Please maintains a release pull request from Conventional Commits on
`main`. Review and merge that pull request when ready to publish. Release Please
then creates a GitHub release and a `v<major>.<minor>.<patch>` tag. Ordinary
pushes to `main` do not deploy the site.

The first release is `0.1.0`. Before 1.0, features and breaking changes advance
the minor version; fixes advance the patch version. The Node release strategy
updates `package.json`, `package-lock.json`, the release manifest, and the
changelog together. Package publication to npm is not part of this workflow.

## Setup

- In the repository's **Settings → Pages**, select **GitHub Actions** as the
  publishing source. If using a custom domain, configure it there before
  changing DNS, follow [GitHub's domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site),
  and enable HTTPS when available. A `CNAME` file is not needed for an Actions
  deployment.
- Configure the `RELEASE_PLEASE_TOKEN` repository secret with a token permitted
  to create release pull requests, tags, and GitHub releases. A separate token is
  required so Release Please's tag creation triggers the release workflow.
  Configure repository settings to permit the token to create pull requests.
- Protect `main` and the `github-pages` environment according to the repository's
  review and deployment policy. If the environment restricts deployment refs,
  allow release tags matching `v*`; the environment can require approval.

## Release gates

The tag workflow checks that the tag is a stable SemVer version, matches the
package, lockfile, and release manifest versions, identifies the checked-out
commit, and points to a commit reachable from `main`. It refuses to publish an
older stable version when a newer stable tag exists. Releases are serialized.
It then runs `make release-gates`, which checks formatting, ESLint, Astro and
TypeScript diagnostics, dependency security, and the generated site's routes
and URLs. Deployment uses the exact static artifact built by those gates.

CI also tests a build under a project base path. The release build obtains the
site origin and base path from GitHub Pages, so its canonical URLs, sitemap,
assets, and navigation reflect the configured custom domain. For a local build,
the defaults are the placeholder `https://example.com/` and `/`. To test another
origin or project path:

```sh
ASTRO_SITE_ORIGIN=https://example.com ASTRO_BASE_PATH=/project make test
```

A GitHub release may already exist when a release gate or Pages deployment
fails. Inspect the release workflow and resolve the failure before considering
the site published. The repository does not provide an automatic rollback;
restoring an older site requires a deliberate new release of the desired content.
