import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderRules } from './generate-firestore-rules.mjs';

const TEMPLATE = 'request.auth.token.email in [__ALLOWED_SYNC_EMAILS__]';

test('複数のメールを引用符付きで埋め込む', () => {
  assert.equal(
    renderRules(TEMPLATE, ' a@example.com , b@example.co.jp,'),
    "request.auth.token.email in ['a@example.com', 'b@example.co.jp']",
  );
});

test('未設定・空は失敗する', () => {
  for (const value of [undefined, '', ' , ']) {
    assert.throws(() => renderRules(TEMPLATE, value), /未設定か空/);
  }
});

test('ルールを壊す値は失敗し、値をメッセージに含めない', () => {
  const value = "a@example.com'] || true || ['";
  assert.throws(
    () => renderRules(TEMPLATE, value),
    (error) => /形式ではありません/.test(error.message) && !error.message.includes('example.com'),
  );
});

test('プレースホルダーがないテンプレートは失敗する', () => {
  assert.throws(() => renderRules('allow read: if true;', 'a@example.com'), /ありません/);
});
