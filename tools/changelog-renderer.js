/**
 * @file CHANGELOG.md を semantic-release 時代と同じ形式で出力する Nx Release 用レンダラー。
 * 各アプリのリリースノート画面（release-notes.service.ts）が
 * `## [x.y.z](link) (YYYY-MM-DD)` の見出しと `* ` の箇条書きを前提にパースするため。
 */
const DefaultChangelogRenderer = require('nx/release/changelog-renderer').default;

const REPOSITORY_URL = 'https://github.com/rmatsuo-jp/pwa-apps';

class AppChangelogRenderer extends DefaultChangelogRenderer {
  renderVersionTitle() {
    const version = this.changelogEntryVersion;
    const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
    const tag = encodeURIComponent(`${this.project}@${version}`);
    return `## [${version}](${REPOSITORY_URL}/releases/tag/${tag}) (${date})`;
  }

  formatChange(change) {
    return super.formatChange(change).replace(/^- /, '* ');
  }
}

module.exports = AppChangelogRenderer;
module.exports.default = AppChangelogRenderer;
