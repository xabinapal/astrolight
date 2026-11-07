.DEFAULT_GOAL := help

.PHONY: help bootstrap dev fmt fmt-check lint security test build preview ci release-gates

help: ## Show the canonical repository commands.
	@awk 'BEGIN {FS = ":.*## "; print "Astrolight commands:"} /^[a-zA-Z0-9_-]+:.*## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

bootstrap: ## Install locked project dependencies.
	@node -e 'const [major, minor, patch] = process.versions.node.split(".").map(Number); if (major !== 26 || minor < 8 || (minor === 8 && patch < 1)) { console.error(`Node.js 26.8.1+ is required (found $${process.versions.node})`); process.exit(1) }'
	@npm_version="$$(npm --version)"; case "$$npm_version" in 12.*) ;; *) echo "npm 12 is required (found $$npm_version)" >&2; exit 1 ;; esac
	@npm ci

node_modules/.package-lock.json: package.json package-lock.json
	@$(MAKE) bootstrap

dev: node_modules/.package-lock.json ## Install dependencies if needed and start the local development server.
	@npm run dev

fmt: ## Format the website source.
	@npm run format

fmt-check: ## Check source formatting.
	@npm run format:check

lint: ## Run ESLint and Astro diagnostics.
	@npm run lint
	@npm run check

security: ## Check dependencies for known vulnerabilities.
	@npm audit --audit-level=high

test: build ## Test the built website routes and URLs.
	@npm test

build: ## Build the static website.
	@npm run build

preview: ## Preview the production build locally.
	@npm run preview

ci: fmt-check lint security test ## Run the website checks used in CI.

release-gates: ci ## Run all pre-release checks.
