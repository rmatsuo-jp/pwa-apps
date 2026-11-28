/**
 * @file Google SSO 認証を担うサービス。
 * Firebase Auth の onAuthStateChanged を signal に流し込み、ログイン状態をリアクティブに公開する。
 * login()（Google: popup→redirect フォールバック）・logout() を提供する。同期処理は RestaurantSyncService が user signal を監視して実行する。
 * クラウド同期はホワイトリスト制（firestore.rules）: ルールに拒否されたユーザーは即サインアウトし、
 * loginError signal に理由を流す（user signal には載せないため同期も発火しない）。
 */
import { Injectable, signal } from '@angular/core';
import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { auth } from './firebase.init';
import { hasSyncAccess } from './sync-access';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // ── ログイン状態（読み取り専用 signal で公開） ───────────────────
  private _user = signal<User | null>(null);
  readonly user = this._user.asReadonly();

  // 初回の認証状態解決が済んだか（起動直後のちらつき防止に利用可能）
  private _ready = signal(false);
  readonly ready = this._ready.asReadonly();

  // ── ログイン拒否メッセージ（非許可ユーザーに表示。許可ログイン/ログアウトでクリア） ──
  private _loginError = signal<string | null>(null);
  readonly loginError = this._loginError.asReadonly();

  // 権限確認中に認証状態が変わった場合、古い確認結果を捨てるための通し番号
  private authSequence = 0;

  constructor() {
    // Firebase 管理外で発火するコールバックを signal に反映する（NgZone 不要）
    // popup・redirect どちらのログインもここを通るため、権限の確認はこの1箇所で行う。
    onAuthStateChanged(auth, (user) => void this.applyAuthState(user));
    // リダイレクト方式でログインした場合、戻ってきた際に結果を回収する
    // （状態反映自体は onAuthStateChanged が担当。ここはエラー検知のため）
    getRedirectResult(auth).catch((err) =>
      console.error('[AuthService] リダイレクトログインの結果取得に失敗:', err),
    );
  }

  // ── 認証状態の反映 ────────────────────────────────────────────────
  private async applyAuthState(user: User | null): Promise<void> {
    const sequence = ++this.authSequence;
    // 別ユーザーに切り替わる場合、確認が終わるまで前のユーザーを残さない
    if (user?.uid !== this._user()?.uid) {
      this._user.set(null);
    }
    if (user) {
      const allowed = await hasSyncAccess(user.uid);
      if (sequence !== this.authSequence) return;
      if (allowed) {
        this._loginError.set(null);
        this._user.set(user);
      } else {
        // 非許可ユーザー: user signal に載せず（= 同期を発火させず）即サインアウトする
        this._loginError.set(
          'このアプリのクラウド同期は許可されたユーザーのみ利用できます。ログインなしでもローカル保存で全機能を利用できます。',
        );
        signOut(auth).catch((err) =>
          console.error('[AuthService] 非許可ユーザーのサインアウトに失敗:', err),
        );
      }
    }
    this._ready.set(true);
  }

  // ── ログイン（Google） ────────────────────────────────────────────
  // まず popup を試し、ブロック／PWA非対応で失敗したら redirect にフォールバックする。
  // （インストール済みモバイルPWA・iOS では popup が使えないことが多いため）
  async login(): Promise<void> {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      // ユーザー自身が popup を閉じた／連打で前の popup がキャンセルされた場合は
      // 「ログインをやめた」という意思表示なので、全画面リダイレクトを始めない。
      if (this.isUserCancelled(err)) {
        console.info('[AuthService] ユーザーがログインをキャンセルしました');
        return;
      }
      console.warn('[AuthService] popup ログイン失敗、redirect に切替:', err);
      await signInWithRedirect(auth, provider);
    }
  }

  /** popup の失敗がユーザー起因のキャンセルかどうか。 */
  private isUserCancelled(err: unknown): boolean {
    const code = (err as { code?: string } | null)?.code;
    return (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/user-cancelled'
    );
  }

  // ── ログアウト ────────────────────────────────────────────────────
  async logout(): Promise<void> {
    this._loginError.set(null);
    await signOut(auth);
  }
}
