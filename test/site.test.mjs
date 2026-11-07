import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { URL } from 'node:url'

const base =
  `/${(process.env.ASTRO_BASE_PATH || '').replace(/^\/+|\/+$/g, '')}`.replace(
    /\/$/,
    '',
  )
const origin = (process.env.ASTRO_SITE_ORIGIN || 'https://example.com').replace(
  /\/$/,
  '',
)

async function output(path) {
  return readFile(new URL(`../dist/${path}`, import.meta.url), 'utf8')
}

test('the product page links to the documentation at the configured base path', async () => {
  const page = await output('index.html')
  assert.ok(page.includes('Hello, world!'))
  assert.ok(page.includes(`href="${base}/docs/"`))
})

test('the documentation and sitemap use the configured public URL', async () => {
  const docs = await output('docs/index.html')
  const sitemap = await output('sitemap-0.xml')
  assert.ok(docs.includes('Welcome to the documentation.'))
  assert.ok(docs.includes('Search documentation'))
  assert.ok(docs.includes(`${origin}${base}/docs/`))
  assert.ok(docs.includes(`${base}/_astro/`))
  assert.ok(sitemap.includes(`${origin}${base}/docs/`))
})

test('the not-found page links to the home page and documentation', async () => {
  const page = await output('404.html')
  assert.ok(page.includes('Page not found'))
  assert.ok(page.includes(`href="${base}/"`))
  assert.ok(page.includes(`href="${base}/docs/"`))
})
