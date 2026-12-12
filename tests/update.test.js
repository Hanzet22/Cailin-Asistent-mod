/**
 * Automated tests for core/updater.js OTA logic (Node built-in test runner).
 * Run: node --test tests/
 * No network access is required — network-facing paths are gated behind
 * preflight checks that fail first in the sandboxed scenarios below.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const {
  parseBehindCount,
  decideUpdate,
  performOtaUpdate,
} = await import('../core/updater.js');

// ----------------------------------------------------------- parseBehindCount
test('parseBehindCount extracts commit count from git status output', () => {
  assert.equal(
    parseBehindCount("On branch main\nYour branch is behind 'origin/main' by 12 commits, and can be fast-forwarded.\n"),
    12,
  );
  assert.equal(
    parseBehindCount("On branch main\nYour branch is behind 'origin/main' by 1 commit, and can be fast-forwarded.\n"),
    1,
  );
  assert.equal(parseBehindCount("On branch main\nYour branch is up to date with 'origin/main'.\n"), 0);
  assert.equal(parseBehindCount(''), 0);
  assert.equal(parseBehindCount(null), 0);
});

// --------------------------------------------------------------- decideUpdate
test('decideUpdate refuses non-repo, wrong branch and dirty tree', () => {
  assert.equal(decideUpdate({ isRepo: false, branch: 'main', dirty: false, behind: 5 }).ok, false);
  assert.equal(decideUpdate({ isRepo: true, branch: 'dev', dirty: false, behind: 5 }).ok, false);
  assert.equal(decideUpdate({ isRepo: true, branch: 'main', dirty: true, behind: 5 }).ok, false);
  assert.match(decideUpdate({ isRepo: true, branch: 'main', dirty: true, behind: 5 }).reason, /kotor/i);
});

test('decideUpdate allows clean main branch and detects no-op', () => {
  const ok = decideUpdate({ isRepo: true, branch: 'main', dirty: false, behind: 3 });
  assert.equal(ok.ok, true);
  assert.equal(ok.action, 'apply');

  const noop = decideUpdate({ isRepo: true, branch: 'main', dirty: false, behind: 0 });
  assert.equal(noop.ok, true);
  assert.equal(noop.action, 'none');
});

// --------------------------------------------------------- performOtaUpdate
function makeGitRepo(dir) {
  execFileSync('git', ['init', '-b', 'main', dir], { stdio: 'ignore' });
  execFileSync('git', ['-C', dir, 'config', 'user.email', 'test@test.local'], { stdio: 'ignore' });
  execFileSync('git', ['-C', dir, 'config', 'user.name', 'test'], { stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'README.md'), 'x\n');
  execFileSync('git', ['-C', dir, 'add', '-A'], { stdio: 'ignore' });
  execFileSync('git', ['-C', dir, 'commit', '-m', 'init'], { stdio: 'ignore' });
}

test('performOtaUpdate aborts safely when cwd is not a git repo', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ota-nonrepo-'));
  const r = await performOtaUpdate({ repoDir: tmp });
  assert.equal(r.ok, false);
  assert.equal(r.step, 'preflight');
  assert.match(r.error, /bukan git repository/i);
  assert.ok(Array.isArray(r.log));
});

test('performOtaUpdate aborts on dirty working tree before any network call', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ota-dirty-'));
  makeGitRepo(tmp);
  fs.writeFileSync(path.join(tmp, 'local-edit.txt'), 'uncommitted\n');
  const r = await performOtaUpdate({ repoDir: tmp });
  assert.equal(r.ok, false);
  assert.equal(r.step, 'preflight');
  assert.match(r.error, /kotor/i);
});

test('performOtaUpdate aborts on non-main branch', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ota-branch-'));
  makeGitRepo(tmp);
  execFileSync('git', ['-C', tmp, 'checkout', '-b', 'dev'], { stdio: 'ignore' });
  const r = await performOtaUpdate({ repoDir: tmp });
  assert.equal(r.ok, false);
  assert.equal(r.step, 'preflight');
  assert.match(r.error, /bukan 'main'/);
});
