/**
 * @file アプリ別のリリース（バージョン決定 → version.ts 生成 → CHANGELOG・コミット・タグ・GitHub Release）。
 * `nx release` コマンドにはバージョン更新とコミットの間で処理を挟む手段がないため、API で組み立てる。
 *
 * 使い方: node tools/release.mjs [--dry-run]
 */
import { execFileSync } from 'node:child_process';
import { releaseChangelog, releaseVersion } from 'nx/release/index.js';
import { generateVersion } from './generate-version.mjs';

const dryRun = process.argv.includes('--dry-run');

// 本実行はコミットとタグを push して GitHub Release を作るため、CI 以外では実行しない
if (!dryRun && !process.env['CI']) {
  console.error('[release] ローカルでは --dry-run を付けて実行してください');
  process.exit(1);
}

const { projectsVersionData, releaseGraph } = await releaseVersion({
  dryRun,
  stageChanges: true,
  gitCommit: false,
  gitTag: false,
});

const released = Object.entries(projectsVersionData).filter(([, data]) => data.newVersion);
if (released.length === 0) {
  console.log('[release] リリース対象の変更はありません');
  process.exit(0);
}

if (!dryRun) {
  for (const [project] of released) {
    const file = generateVersion(`apps/${project}`);
    execFileSync('git', ['add', file]);
  }
}

await releaseChangelog({
  dryRun,
  versionData: projectsVersionData,
  releaseGraph,
  gitCommit: true,
  gitTag: true,
  // GitHub Release の作成にはタグの push が必要
  gitPush: true,
});
