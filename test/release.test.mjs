import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath, URL } from 'node:url'

const fixture = mkdtempSync(join(tmpdir(), 'website-release-test-'))
const script = fileURLToPath(
  new URL('../scripts/verify-release.sh', import.meta.url),
)
const git = (...args) =>
  execFileSync('git', args, { cwd: fixture, encoding: 'utf8' }).trim()
const verify = (tag, sha) =>
  spawnSync('bash', [script], {
    cwd: fixture,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_REF_NAME: tag, GITHUB_SHA: sha },
  })

function writeVersion(version) {
  writeFileSync(join(fixture, 'package.json'), JSON.stringify({ version }))
  writeFileSync(join(fixture, 'package-lock.json'), JSON.stringify({ version }))
  writeFileSync(
    join(fixture, '.release-please-manifest.json'),
    JSON.stringify({ '.': version }),
  )
}

git('init', '--quiet', '--initial-branch=main')
git('config', 'user.name', 'Release fixture')
git('config', 'user.email', 'release-fixture@example.invalid')
writeVersion('0.1.0')
git('add', '.')
git('commit', '--quiet', '-m', 'fixture')
const first = git('rev-parse', 'HEAD')
git('update-ref', 'refs/remotes/origin/main', first)
git('tag', 'v0.1.0')
after(() => rmSync(fixture, { recursive: true, force: true }))

test('accepts the latest versioned commit reachable from main', () => {
  const result = verify('v0.1.0', first)
  assert.equal(result.status, 0, result.stderr)
})

test('rejects invalid tags, mismatched revisions, and mismatched versions', () => {
  assert.notEqual(verify('v0.1', first).status, 0)
  assert.notEqual(
    verify('v0.1.0', '0000000000000000000000000000000000000000').status,
    0,
  )
  writeVersion('0.1.1')
  assert.notEqual(verify('v0.1.0', first).status, 0)
  writeVersion('0.1.0')
})

test('rejects an older tag when a newer stable tag exists', () => {
  git('tag', 'v0.2.0')
  assert.notEqual(verify('v0.1.0', first).status, 0)
  git('tag', '-d', 'v0.2.0')
})

test('rejects a release commit that is not on main', () => {
  writeVersion('0.2.0')
  git('add', '.')
  git('commit', '--quiet', '-m', 'unmerged fixture')
  const unmerged = git('rev-parse', 'HEAD')
  git('tag', 'v0.2.0')
  assert.notEqual(verify('v0.2.0', unmerged).status, 0)
})
