import { AppSettings, SettingsStoreService } from './settings-store.service';

// jsdom + fake-indexeddb（test-setup.ts）で実際の Web Crypto 暗号化/復号を通してテストする。
interface WithPersist {
  persist(s: AppSettings): Promise<void>;
}

describe('SettingsStoreService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('デフォルト設定を返す', () => {
    const service = new SettingsStoreService();
    expect(service.getSettings()).toEqual({ theme: 'dark', googleBooksApiKey: '' });
  });

  it('saveSettings()直後のgetSettings()はメモリ上の新しい値を返す', () => {
    const service = new SettingsStoreService();
    service.saveSettings({ theme: 'light', googleBooksApiKey: 'AIzaTest' });
    expect(service.getSettings()).toEqual({ theme: 'light', googleBooksApiKey: 'AIzaTest' });
  });

  it('保存したAPIキーは暗号化され、別インスタンスのinit()で復元される', async () => {
    const writer = new SettingsStoreService();
    await (writer as unknown as WithPersist).persist({
      theme: 'light',
      googleBooksApiKey: 'AIzaTest',
    });

    const raw = localStorage.getItem('app_settings')!;
    expect(raw).not.toContain('AIzaTest');
    const stored = JSON.parse(raw);
    expect(stored.googleBooksApiKey).toBeUndefined();
    expect(stored.encryptedGoogleBooksApiKey).toBeDefined();

    const reader = new SettingsStoreService();
    await reader.init();
    expect(reader.getSettings()).toEqual({ theme: 'light', googleBooksApiKey: 'AIzaTest' });
  });

  it('旧形式（平文）のAPIキーはinit()で暗号化保存に移行し、平文を除去する', async () => {
    localStorage.setItem(
      'app_settings',
      JSON.stringify({ theme: 'light', googleBooksApiKey: 'legacy-plain-key' }),
    );

    const service = new SettingsStoreService();
    await service.init();

    expect(service.getSettings()).toEqual({
      theme: 'light',
      googleBooksApiKey: 'legacy-plain-key',
    });
    const raw = localStorage.getItem('app_settings')!;
    expect(raw).not.toContain('legacy-plain-key');
    expect(JSON.parse(raw).encryptedGoogleBooksApiKey).toBeDefined();
  });

  it('暗号文が壊れている（復号失敗）場合はAPIキー未設定として扱う', async () => {
    localStorage.setItem(
      'app_settings',
      JSON.stringify({ theme: 'dark', encryptedGoogleBooksApiKey: 'not-a-valid-cipher!!' }),
    );

    const service = new SettingsStoreService();
    await service.init();

    expect(service.getSettings().googleBooksApiKey).toBe('');
  });

  it('APIキーを空にすると暗号文も削除する', async () => {
    const service = new SettingsStoreService();
    const persist = (s: AppSettings) => (service as unknown as WithPersist).persist(s);
    await persist({ theme: 'dark', googleBooksApiKey: 'AIzaTest' });
    await persist({ theme: 'dark', googleBooksApiKey: '' });

    expect(JSON.parse(localStorage.getItem('app_settings')!)).toEqual({ theme: 'dark' });
  });

  it('暗号化の完了前に保存したテーマを、後から届いた暗号文の書き込みで上書きしない', async () => {
    const service = new SettingsStoreService();
    const pending = (service as unknown as WithPersist).persist({
      theme: 'dark',
      googleBooksApiKey: 'AIzaTest',
    });
    service.saveSettings({ theme: 'light', googleBooksApiKey: 'AIzaTest' });
    await pending;

    const stored = JSON.parse(localStorage.getItem('app_settings')!);
    expect(stored.theme).toBe('light');
    expect(stored.encryptedGoogleBooksApiKey).toBeDefined();
  });
});
