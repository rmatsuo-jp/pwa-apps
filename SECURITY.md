# Security Policy

## Supported Versions

各アプリ（`apps/*`）とも、セキュリティ対応は最新リリースのみを対象とします。過去バージョンへのバックポートは行いません。

## Reporting a Vulnerability

脆弱性を発見した場合は、公開 Issue を立てず、GitHub の
[Private vulnerability reporting](https://github.com/rmatsuo-jp/pwa-apps/security/advisories/new) から報告してください。

報告時は以下の情報を含めていただけると調査がスムーズです。

- 対象のアプリ（`eibun-lab` / `lunch-roulette` / `media-log`）
- 再現手順
- 影響範囲（該当するページ・機能）
- 想定される影響

報告後、可能な範囲で速やかに調査・対応します。個人開発プロジェクトのため、即時対応をお約束するものではありません。

## 公開されている設定値について

`apps/*/src/environments/` にある Firebase の `apiKey` などは、ブラウザに配信されるクライアント用の公開設定値で、秘密情報ではありません。
データは Firestore セキュリティルール（許可メールのホワイトリスト・本人 UID のみ・既定拒否）で保護しています。
Firestore ルールに埋め込む許可メールアドレスは環境変数 `ALLOWED_SYNC_EMAILS` から生成し、リポジトリには置きません。
