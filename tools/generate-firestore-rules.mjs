/**
 * @file firestore.rules.template の許可メール一覧を環境変数から埋め込み、firestore.rules を生成する。
 * 公開リポジトリにメールアドレスを置かないため、生成物は Git 管理しない。
 *
 * 使い方: ALLOWED_SYNC_EMAILS="a@example.com,b@example.com" node tools/generate-firestore-rules.mjs <アプリのディレクトリ>
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PLACEHOLDER = '__ALLOWED_SYNC_EMAILS__';
// ルールの文字列リテラルを壊す文字（引用符・バックスラッシュ等）は許可しない。
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

export function renderRules(template, rawEmails) {
  const emails = (rawEmails ?? '')
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean);
  if (emails.length === 0) {
    throw new Error('環境変数 ALLOWED_SYNC_EMAILS が未設定か空です');
  }
  // エラーメッセージは CI のログに残るため、値そのものは出力しない。
  const invalid = emails.findIndex((email) => !EMAIL_PATTERN.test(email));
  if (invalid !== -1) {
    throw new Error(
      `ALLOWED_SYNC_EMAILS の ${invalid + 1} 件目がメールアドレスの形式ではありません`,
    );
  }
  if (!template.includes(PLACEHOLDER)) {
    throw new Error(`テンプレートに ${PLACEHOLDER} がありません`);
  }
  return template.replaceAll(PLACEHOLDER, emails.map((email) => `'${email}'`).join(', '));
}

function main(appDir) {
  const output = join(appDir, 'firestore.rules');
  // 失敗した場合に古い生成物がそのままデプロイされないよう、先に消す。
  rmSync(output, { force: true });
  const template = readFileSync(join(appDir, 'firestore.rules.template'), 'utf8');
  writeFileSync(output, renderRules(template, process.env['ALLOWED_SYNC_EMAILS']));
  console.log('[firestore-rules] firestore.rules を生成しました');
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  try {
    main(resolve(process.argv[2] ?? '.'));
  } catch (error) {
    console.error(`[firestore-rules] ${error.message}`);
    process.exit(1);
  }
}
