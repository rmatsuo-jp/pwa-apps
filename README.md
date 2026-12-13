# pwa-apps

Angular PWA をまとめるモノレポ。

| アプリ         | 場所                                         | 概要                                        |
| -------------- | -------------------------------------------- | ------------------------------------------- |
| eibun-lab      | [`apps/eibun-lab`](apps/eibun-lab)           | 英作文の添削・ドリル（Gemini API）          |
| lunch-roulette | [`apps/lunch-roulette`](apps/lunch-roulette) | ランチの店をくじで選ぶ（Google Places API） |
| media-log      | [`apps/media-log`](apps/media-log)           | マンガ・アニメの視聴記録                    |

現在は各リポジトリの履歴を取り込んだ段階で、依存関係・CI の統合は未実施です。各アプリは各ディレクトリで `npm ci` して実行します。

## 注意事項

- `apps/*/.github/` のワークフローと Dependabot 設定は旧リポジトリから取り込んだもので、このリポジトリでは動きません（GitHub はルートの `.github/` だけを読みます）。Dependabot はルートの [`.github/dependabot.yml`](.github/dependabot.yml) で設定しています。
- `apps/*/src/environments/` の Firebase 設定値はクライアント公開用の値です。保護の仕組みは [SECURITY.md](SECURITY.md) を参照してください。
- Gemini・Google Places・Google Books の API キーはリポジトリに含めず、利用者が各アプリの設定画面から入力するか、デプロイ時に設定します。

## ライセンス

[MIT License](LICENSE)
