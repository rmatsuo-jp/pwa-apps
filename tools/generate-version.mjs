/**
 * @file リリース時に <アプリ>/src/version.ts を生成する。
 * <アプリ>/package.json の version を読み取り、実行当日（JST）をリリース日として埋め込む。
 * tools/release.mjs から呼ばれる。通常の起動やビルドでは実行しない（毎回差分が出るのを防ぐため）。
 *
 * 使い方: node tools/generate-version.mjs <アプリのディレクトリ>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function generateVersion(appDir) {
  const { version } = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8'));
  // JST の YYYY-MM-DD。'sv-SE' ロケールは ISO 形式（年-月-日）で返るため整形が楽。
  const releaseDate = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const file = join(appDir, 'src/version.ts');

  writeFileSync(
    file,
    `// このファイルは tools/generate-version.mjs により自動生成されます（手動編集しない）。
export const APP_VERSION = '${version}';
export const RELEASE_DATE = '${releaseDate}';
`,
  );
  return file;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  generateVersion(resolve(process.argv[2] ?? '.'));
}
