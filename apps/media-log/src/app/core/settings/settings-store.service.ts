/**
 * @file アプリ設定（テーマ、外部API連携キー）のローカル永続化を担うプラットフォーム共通ストア。
 * 機能固有の設定（作品データ等）は各featureが独自にストアを持つこと。
 * googleBooksApiKeyは localStorage に平文では保存せず、Web Crypto（AES-GCM、非抽出鍵を IndexedDB に保持）で
 * 暗号化した encryptedGoogleBooksApiKey として保存する（eibun-lab の Gemini APIキーと同じ方式）。
 * 復号は非同期のため、アプリ起動時に app.config.ts の APP_INITIALIZER が init() を await し、
 * 起動後は getSettings() が同期でメモリ内の平文を返す。旧形式の平文が残っている場合は init() で暗号化保存に移行する。
 * Web Crypto / IndexedDB 非対応環境ではキーを永続化せず、メモリ内のみで保持する。
 * GoogleBooksApiServiceがこの値を優先し、未設定時はenvironment.googleBooksApiKey
 * （ビルド時埋め込みの共有キー）にフォールバックする。
 */
import { Injectable } from '@angular/core';
import { readJson, writeJson } from '@shared/utils/local-storage.util';
import {
  decryptText,
  encryptText,
  getOrCreateAesKey,
  isCryptoSupported,
} from '@shared/utils/crypto.util';

const SETTINGS_KEY = 'app_settings';

export interface AppSettings {
  theme: 'light' | 'dark';
  googleBooksApiKey: string;
}

// localStorage 上の保存形式。googleBooksApiKey（平文・旧形式）と encryptedGoogleBooksApiKey（暗号文）の両方を持ち得る。
interface StoredSettings extends Partial<AppSettings> {
  encryptedGoogleBooksApiKey?: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  googleBooksApiKey: '',
};

@Injectable({ providedIn: 'root' })
export class SettingsStoreService {
  // 復号済みAPIキーのメモリ内キャッシュ。init() 完了後は常に最新（saveSettings でも更新）。
  private apiKeyCache = '';

  // アプリ起動時に1回だけ呼ばれる。
  // 1. 旧形式の平文 googleBooksApiKey が残っていれば暗号化保存へ移行して平文を除去する。
  // 2. 暗号文があれば復号してメモリにキャッシュする。
  // 復号失敗（鍵の消失等）時はキー未設定として扱い、ユーザーに再入力してもらう。
  async init(): Promise<void> {
    const stored = readJson<StoredSettings>(SETTINGS_KEY, {});
    if (!isCryptoSupported()) {
      this.apiKeyCache = stored.googleBooksApiKey ?? '';
      return;
    }
    try {
      if (stored.googleBooksApiKey) {
        // 旧形式（平文）からの移行: 先に暗号化し、成功してから平文を除いて保存し直す。
        // 暗号化に失敗した場合は平文を残したまま、今回はメモリ上の値で動かす。
        this.apiKeyCache = stored.googleBooksApiKey;
        const key = await getOrCreateAesKey();
        const encryptedGoogleBooksApiKey = await encryptText(key, stored.googleBooksApiKey);
        const migrated: StoredSettings = { ...stored, encryptedGoogleBooksApiKey };
        delete migrated.googleBooksApiKey;
        writeJson(SETTINGS_KEY, migrated);
        return;
      } else if (stored.encryptedGoogleBooksApiKey) {
        const key = await getOrCreateAesKey();
        this.apiKeyCache = await decryptText(key, stored.encryptedGoogleBooksApiKey);
      }
    } catch (e) {
      console.error('[SettingsStoreService] APIキーの暗号化/復号に失敗しました:', e);
      // 平文が残っている（移行に失敗した）場合はそれを使い、暗号文の復号失敗なら再入力してもらう
      this.apiKeyCache = stored.googleBooksApiKey ?? '';
    }
  }

  getSettings(): AppSettings {
    const stored = readJson<StoredSettings>(SETTINGS_KEY, {});
    return {
      theme: stored.theme ?? DEFAULT_SETTINGS.theme,
      googleBooksApiKey: stored.googleBooksApiKey ?? this.apiKeyCache,
    };
  }

  // 同期APIを維持するため、APIキー以外は即時に書き込み、APIキーの暗号化だけを非同期で行う。
  // メモリキャッシュも即時更新するので、直後の getSettings() は新しい値を返す。
  saveSettings(settings: AppSettings): void {
    this.persist(settings).catch((e) =>
      console.error('[SettingsStoreService] 設定の保存に失敗しました:', e),
    );
  }

  // ── 永続化 ──
  // 平文の googleBooksApiKey は保存形式から常に除外する。キーが変わらなければ既存の暗号文をそのまま残し、
  // 変わった場合は暗号文をいったん外してから、暗号化が済んだ時点で暗号文フィールドだけを書き足す。
  // 暗号化の完了前に別の保存が入っても、その保存の内容（テーマ等）を上書きしないようにするため。
  // Web Crypto / IndexedDB 非対応環境ではキーを永続化せず、メモリ内キャッシュのみで保持する。
  private async persist(settings: AppSettings): Promise<void> {
    const { googleBooksApiKey, ...rest } = settings;
    const keyChanged = googleBooksApiKey !== this.apiKeyCache;
    const previousEnc = readJson<StoredSettings>(SETTINGS_KEY, {}).encryptedGoogleBooksApiKey;
    this.apiKeyCache = googleBooksApiKey;

    const keepEnc = !keyChanged && previousEnc && isCryptoSupported();
    writeJson(SETTINGS_KEY, keepEnc ? { ...rest, encryptedGoogleBooksApiKey: previousEnc } : rest);
    if (!keyChanged || !googleBooksApiKey || !isCryptoSupported()) return;

    const key = await getOrCreateAesKey();
    const encryptedGoogleBooksApiKey = await encryptText(key, googleBooksApiKey);
    // 暗号化中に別のキーへ変更されていたら、古いキーの暗号文は書かない
    if (this.apiKeyCache !== googleBooksApiKey) return;
    const current = readJson<StoredSettings>(SETTINGS_KEY, {});
    writeJson(SETTINGS_KEY, { ...current, encryptedGoogleBooksApiKey });
  }
}
