# pwa-apps

Angular PWA をまとめる Nx モノレポ。

| アプリ         | 場所                                         | 概要                                        |
| -------------- | -------------------------------------------- | ------------------------------------------- |
| eibun-lab      | [`apps/eibun-lab`](apps/eibun-lab)           | 英作文の添削・ドリル（Gemini API）          |
| lunch-roulette | [`apps/lunch-roulette`](apps/lunch-roulette) | ランチの店をくじで選ぶ（Google Places API） |
| media-log      | [`apps/media-log`](apps/media-log)           | マンガ・アニメの視聴記録                    |

開発ポートは eibun-lab 4200、lunch-roulette 4202、media-log 4203 です。

## コマンド

依存はルートの `package.json` にまとめています。すべてルートで実行します。

```bash
npm ci
npx nx serve eibun-lab          # 開発サーバー
npx nx test media-log           # 1 アプリのテスト
npx nx affected -t lint build   # 変更の影響を受けるアプリだけ
npm run lint                    # 全アプリの lint
npm test                        # 全アプリのテスト
npm run build                   # 全アプリのビルド（出力先は dist/apps/<アプリ>）
npm run release -- --dry-run    # 次のバージョンと CHANGELOG の確認
```

各アプリの文書にある `npm start` などの記述は、移行前のものです。上のコマンドに読み替えてください。

## バージョン

Conventional Commits をもとに、アプリごとに [Nx Release](https://nx.dev/features/manage-releases) が採番します。
タグは `<アプリ>@x.y.z` です。`package.json` の `version` と `src/version.ts` は手で編集しません。

## Firestore ルール

許可するメールアドレスはリポジトリに置きません。`firestore.rules.template` を編集し、
環境変数 `ALLOWED_SYNC_EMAILS`（カンマ区切り）を設定してアプリのディレクトリでデプロイします。

## 注意事項

- CI・リリース・Dependabot はルートの [`.github/`](.github) で設定しています。コードスキャンは GitHub の CodeQL default setup を使います。
- `apps/*/src/environments/` の Firebase 設定値はクライアント公開用の値です。保護の仕組みは [SECURITY.md](SECURITY.md) を参照してください。
- Gemini・Google Places・Google Books の API キーはリポジトリに含めず、利用者が各アプリの設定画面から入力するか、デプロイ時に設定します。

## ライセンス

[MIT License](LICENSE)
