import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import type { User } from 'firebase/auth';

type AuthStateCallback = (user: User | null) => void;

// Angular の TestBed 用 vitest では相対importのvi.mockが使えないため、auth.service.ts が
// 間接的に読み込む firebase.init.ts はモックせず、その中で使う firebase/* パッケージ側をモックする。
const {
  onAuthStateChangedMock,
  signInWithPopupMock,
  signInWithRedirectMock,
  signOutMock,
  getRedirectResultMock,
  getDocFromServerMock,
} = vi.hoisted(() => ({
  onAuthStateChangedMock: vi.fn(),
  signInWithPopupMock: vi.fn(),
  signInWithRedirectMock: vi.fn().mockResolvedValue(undefined),
  signOutMock: vi.fn().mockResolvedValue(undefined),
  getRedirectResultMock: vi.fn().mockResolvedValue(null),
  getDocFromServerMock: vi.fn(),
}));

vi.mock('firebase/app', () => ({
  initializeApp: () => ({}),
}));

vi.mock('firebase/auth', () => ({
  getAuth: () => ({}),
  onAuthStateChanged: onAuthStateChangedMock,
  signInWithPopup: signInWithPopupMock,
  signInWithRedirect: signInWithRedirectMock,
  signOut: signOutMock,
  getRedirectResult: getRedirectResultMock,
  GoogleAuthProvider: class {},
}));

vi.mock('firebase/firestore', () => ({
  initializeFirestore: () => ({}),
  persistentLocalCache: () => ({}),
  persistentMultipleTabManager: () => ({}),
  doc: (...args: unknown[]) => args,
  getDocFromServer: getDocFromServerMock,
}));

import { AuthService } from './auth.service';
import { SYNC_ACCESS_TIMEOUT_MS } from './sync-access';

const ALLOWED_EMAIL = 'user@example.com';
const DENIED_EMAIL = 'someone-else@example.com';

function makeUser(email: string): User {
  return { uid: email, email } as User;
}

// 権限確認（非同期）の完了を待つ
const flush = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('AuthService', () => {
  let authStateCallback: AuthStateCallback;

  beforeEach(() => {
    onAuthStateChangedMock.mockReset();
    onAuthStateChangedMock.mockImplementation((_auth: unknown, cb: AuthStateCallback) => {
      authStateCallback = cb;
      return () => {};
    });
    signInWithPopupMock.mockReset();
    signInWithRedirectMock.mockClear();
    signOutMock.mockReset().mockResolvedValue(undefined);
    getRedirectResultMock.mockClear();
    // ルールの代わりに、参照パスに含まれる uid が非許可ユーザーなら拒否する
    getDocFromServerMock.mockReset().mockImplementation(async (ref: unknown[]) => {
      if (ref.includes(DENIED_EMAIL)) throw { code: 'permission-denied' };
    });
    TestBed.configureTestingModule({ providers: [AuthService] });
  });

  it('初期状態（onAuthStateChanged未発火）はready=false, user=null', async () => {
    const service = TestBed.inject(AuthService);
    expect(service.ready()).toBe(false);
    expect(service.user()).toBeNull();
  });

  it('許可ユーザーでログインするとuserがセットされ、loginErrorはnull、readyはtrueになる', async () => {
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(ALLOWED_EMAIL));
    await flush();

    expect(service.user()?.email).toBe(ALLOWED_EMAIL);
    expect(service.loginError()).toBeNull();
    expect(service.ready()).toBe(true);
  });

  it('非許可ユーザーでログインするとuserはnullのまま、loginErrorがセットされ、signOutが呼ばれ、readyはtrueになる', async () => {
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(DENIED_EMAIL));
    await flush();

    expect(service.user()).toBeNull();
    expect(service.loginError()).not.toBeNull();
    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(service.ready()).toBe(true);
  });

  it('非許可ユーザーのsignOutが失敗してもreadyはtrueになる', async () => {
    signOutMock.mockRejectedValueOnce(new Error('sign out failed'));
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(DENIED_EMAIL));
    await flush();

    expect(service.ready()).toBe(true);
    // 未処理rejectionにならないことを確認するため、マイクロタスクをフラッシュする
    await Promise.resolve();
    await Promise.resolve();
  });

  it('非許可ユーザーで拒否された後、許可ユーザーで再ログインするとloginErrorがクリアされる', async () => {
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(DENIED_EMAIL));
    await flush();
    expect(service.loginError()).not.toBeNull();

    authStateCallback(makeUser(ALLOWED_EMAIL));
    await flush();
    expect(service.loginError()).toBeNull();
    expect(service.user()?.email).toBe(ALLOWED_EMAIL);
  });

  it('オフラインなど権限以外の失敗ではログインを維持する', async () => {
    getDocFromServerMock.mockRejectedValueOnce({ code: 'unavailable' });
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(ALLOWED_EMAIL));
    await flush();

    expect(service.user()?.email).toBe(ALLOWED_EMAIL);
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it('権限確認の応答がなければ待ち時間の経過後にログインする', async () => {
    vi.useFakeTimers();
    try {
      getDocFromServerMock.mockReturnValueOnce(new Promise(() => {}));
      const service = TestBed.inject(AuthService);
      authStateCallback(makeUser(ALLOWED_EMAIL));
      expect(service.ready()).toBe(false);

      await vi.advanceTimersByTimeAsync(SYNC_ACCESS_TIMEOUT_MS);

      expect(service.user()?.email).toBe(ALLOWED_EMAIL);
      expect(service.ready()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('権限確認中にログアウトした場合、古い確認結果は反映しない', async () => {
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(ALLOWED_EMAIL));
    authStateCallback(null);
    await flush();

    expect(service.user()).toBeNull();
    expect(service.ready()).toBe(true);
  });

  it('login(): popupが成功すればredirectは呼ばれない', async () => {
    signInWithPopupMock.mockResolvedValueOnce(undefined);
    const service = TestBed.inject(AuthService);

    await service.login();

    expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
    expect(signInWithRedirectMock).not.toHaveBeenCalled();
  });

  it('login(): popupが失敗したらredirectにフォールバックする', async () => {
    signInWithPopupMock.mockRejectedValueOnce(new Error('popup blocked'));
    const service = TestBed.inject(AuthService);

    await service.login();

    expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
    expect(signInWithRedirectMock).toHaveBeenCalledTimes(1);
  });

  it('logout(): loginErrorをクリアしてからsignOutを呼ぶ', async () => {
    const service = TestBed.inject(AuthService);
    authStateCallback(makeUser(DENIED_EMAIL));
    await flush();
    expect(service.loginError()).not.toBeNull();

    await service.logout();

    expect(service.loginError()).toBeNull();
    expect(signOutMock).toHaveBeenCalled();
  });
});
