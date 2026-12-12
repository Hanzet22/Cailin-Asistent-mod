/**

   * WhatsApp bot MinisterAgent using baileys (@wishkeysocket/baileys)
   * Type plugins  | Modules ESM
   * Creator Mommy kyu
   * Follow https://whatsapp.com/channel/0029Vb7gcbuLdQelWzrTzD3D
   * Follow https://whatsapp.com/channel/0029VbCsmdMC1Fu6NbIaaY2T

   ** Dilarang menjual   script ini.*

   ** [ID] - Baca file README.md untuk melihat panduan!
   ** [ENG] -  Read the README.md file to see the guide!

   ** Copyright (©) Mommy kyu 2026 **

**/

import { execFile } from 'child_process';
import util from 'util';
import chalk from 'chalk';
import axios from 'axios';

const execFileAsync = util.promisify(execFile);

const OTA_REPO = 'Hanzet22/Cailin-Asistent-mod';

// --------------------------------------------------------------- pure helpers
// (exported for unit tests — no git/network involved)

/**
 * Parse "Your branch is behind 'origin/main' by N commits" from
 * `git status -uno` output. Returns 0 when the branch is not behind.
 */
export function parseBehindCount(statusOutput) {
  if (typeof statusOutput !== 'string' || !statusOutput) return 0;
  const m = statusOutput.match(/behind\b[^\n]*by (\d+) commits?/);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Decide whether an OTA update may proceed. Guards run in order; the first
 * failure wins so callers can surface a precise reason to the operator.
 */
export function decideUpdate({ isRepo = false, branch = '', dirty = false, behind = 0 }) {
  if (!isRepo) return { ok: false, reason: 'bukan git repository — OTA tidak tersedia' };
  if (branch !== 'main') return { ok: false, reason: `branch '${branch || '(kosong)'}' bukan 'main' — OTA hanya untuk branch main` };
  if (dirty) return { ok: false, reason: 'working tree kotor (perubahan lokal belum di-commit) — OTA dibatalkan demi keamanan' };
  if (behind === 0) return { ok: true, action: 'none', message: 'sudah versi terbaru' };
  return { ok: true, action: 'apply' };
}

// --------------------------------------------------------------- update check
export async function checkGitHubUpdate() {
  try {
    // The original upstream repository (RynnStecu/Cailin-Asistent) has been
    // deleted by its owner along with the account, so update checks now point
    // to this maintained fork instead.
    const repo = OTA_REPO;
    const currentVersion = global.version || '2.1.0';

    const res = await axios.get(`https://api.github.com/repos/${repo}/commits?per_page=1`, {
      headers: { 'User-Agent': 'MinisterAgent-AutoUpdate-Checker' },
      timeout: 10000
    });

    if (Array.isArray(res.data) && res.data.length > 0) {
      const latestCommit = res.data[0];
      const commitSha = latestCommit.sha.slice(0, 7);
      const commitMessage = latestCommit.commit?.message || 'Update baru tersedia';

      try {
        await execFileAsync('git', ['fetch', 'origin', 'main'], { timeout: 10000 });
        const { stdout: status } = await execFileAsync('git', ['status', '-uno']);

        if (status.includes('behind')) {
          console.log(chalk.yellow(`\n[📢 UPDATE GITHUB TERSEDIA]`));
          console.log(chalk.cyan(` ├─ Repo    : ${repo}`));
          console.log(chalk.cyan(` ├─ Commit  : ${commitSha}`));
          console.log(chalk.cyan(` ├─ Info    : ${commitMessage.split('\n')[0]}`));
          console.log(chalk.green(` └─ Gunakan '!update' (OTA) atau 'git pull' untuk memperbarui script.\n`));
          return { available: true, commitSha, commitMessage };
        }
      } catch (_) {
        console.log(chalk.cyan(`[GitHub Updater] Local version: v${currentVersion} | Latest Commit: ${commitSha}`));
      }
    }
  } catch (e) {
    console.error(chalk.red('[AutoUpdateChecker] Gagal memeriksa update GitHub:'), e.message);
  }
  return { available: false };
}

// -------------------------------------------------------------- OTA mechanism
// Over-the-air update: preflight git checks → fetch → compare → hard-reset
// tracked files → `npm ci` when dependency files changed. Untracked runtime
// data (session/, data/, .env, media/) is NEVER touched by `git reset --hard`.
// All subprocess calls use execFile argument arrays (no shell interpolation).

const GIT_TIMEOUT = 30_000;
const NPM_TIMEOUT = 300_000;

function git(repoDir, args, timeout = GIT_TIMEOUT) {
  return execFileAsync('git', ['-C', repoDir, ...args], { timeout, maxBuffer: 10 * 1024 * 1024 });
}

async function npm(repoDir, args, timeout = NPM_TIMEOUT) {
  return execFileAsync('npm', ['--prefix', repoDir, ...args], { timeout, maxBuffer: 10 * 1024 * 1024 });
}

/**
 * Perform an OTA update from origin/<branch> into repoDir.
 * Returns a structured report; never throws (all failures become
 * { ok: false, step, error }) so the WhatsApp plugin can relay them.
 *
 * Safety guarantees:
 *  - refuses when cwd is not a git repo, branch != main, or the working
 *    tree has uncommitted changes (local edits are never overwritten);
 *  - only tracked files are modified (runtime data & secrets stay intact);
 *  - every subprocess has a hard timeout.
 */
export async function performOtaUpdate(opts = {}) {
  const repoDir = opts.repoDir || process.cwd();
  const branch = opts.branch || 'main';
  const log = [];

  const fail = (step, error) => ({ ok: false, step, error, log });

  try {
    // 1. Preflight: inside a git work tree? (not-a-repo is a preflight
    //    failure, not an unexpected error)
    let isRepo = false;
    try {
      const { stdout: isRepoOut } = await git(repoDir, ['rev-parse', '--is-inside-work-tree']);
      isRepo = isRepoOut.trim() === 'true';
    } catch {
      return fail('preflight', 'bukan git repository — OTA tidak tersedia');
    }
    log.push(`preflight: git repo = ${isRepo}`);

    // 2. Preflight: current branch
    let currentBranch = '';
    if (isRepo) {
      const { stdout: bOut } = await git(repoDir, ['rev-parse', '--abbrev-ref', 'HEAD']);
      currentBranch = bOut.trim();
    }

    // 3. Preflight: dirty working tree (BEFORE any network call)
    let dirty = false;
    if (isRepo) {
      const { stdout: stOut } = await git(repoDir, ['status', '--porcelain']);
      dirty = stOut.trim().length > 0;
    }
    if (isRepo) {
      log.push(`preflight: branch=${currentBranch} dirty=${dirty}`);
    }

    // 4. Fetch remote state (network) — only if preflight basics passed
    if (isRepo && currentBranch === branch && !dirty) {
      try {
        await git(repoDir, ['fetch', 'origin', branch]);
        log.push(`fetch: origin/${branch} OK`);
      } catch (e) {
        return fail('fetch', `gagal fetch origin/${branch}: ${e.message}`);
      }
    }

    // 5. Behind count
    let behind = 0;
    if (isRepo && currentBranch === branch && !dirty) {
      const { stdout: behindOut } = await git(repoDir, ['rev-list', '--count', `HEAD..origin/${branch}`]);
      behind = parseInt(behindOut.trim(), 10) || 0;
      log.push(`compare: ${behind} commit di belakang origin/${branch}`);
    }

    // 6. Decision
    const decision = decideUpdate({ isRepo, branch: currentBranch, dirty, behind });
    log.push(`decision: ${decision.ok ? decision.action : decision.reason}`);
    if (!decision.ok) {
      return { ok: false, step: 'preflight', error: decision.reason, log };
    }
    if (decision.action === 'none') {
      return { ok: true, updated: false, behind: 0, from: null, to: null, log };
    }

    // 7. Record current SHA
    const { stdout: fromOut } = await git(repoDir, ['rev-parse', '--short', 'HEAD']);
    const from = fromOut.trim();

    // 8. Detect dependency changes → npm ci needed?
    const { stdout: diffOut } = await git(repoDir, ['diff', '--name-only', `HEAD..origin/${branch}`]);
    const changed = diffOut.split('\n').map((s) => s.trim());
    const needInstall = changed.includes('package.json') || changed.includes('package-lock.json');
    log.push(`deps changed: ${needInstall}`);

    // 9. Apply: hard reset of TRACKED files only
    await git(repoDir, ['reset', '--hard', `origin/${branch}`]);
    log.push(`reset --hard origin/${branch} OK (file runtime tak tersentuh)`);

    // 10. Reinstall dependencies when needed
    if (needInstall) {
      try {
        await npm(repoDir, ['ci', '--omit=dev', '--no-audit', '--no-fund']);
        log.push('npm ci OK');
      } catch (e) {
        return fail('npm-ci', `update code OK (v${from} → baru) tapi npm ci gagal: ${e.message}`);
      }
    }

    // 11. Record new SHA
    const { stdout: toOut } = await git(repoDir, ['rev-parse', '--short', 'HEAD']);
    const to = toOut.trim();
    log.push(`selesai: ${from} → ${to}`);

    return { ok: true, updated: true, behind, from, to, needInstall, log };
  } catch (e) {
    return fail('unexpected', e.message);
  }
}
