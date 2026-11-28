/**
 * @file ログインしたユーザーがクラウド同期を使えるかを確認する。
 * 許可の判定は Firestore ルールだけが持つため、本人の領域を 1 件読んで拒否されるかで調べる。
 */
import { doc, getDocFromServer } from 'firebase/firestore';
import { firestore } from './firebase.init';

/** 応答がないときに起動を止めないための待ち時間（ミリ秒）。 */
export const SYNC_ACCESS_TIMEOUT_MS = 5000;

/**
 * ルールに拒否された場合だけ false を返す。オフラインや応答なしは true とする
 * （その場合も読み書きはルールが拒否するため、保護は変わらない）。
 */
export async function hasSyncAccess(uid: string): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SYNC_ACCESS_TIMEOUT_MS);
  });
  try {
    const ref = doc(
      firestore,
      'apps',
      'lunch_roulette',
      'users',
      uid,
      'restaurants',
      'access-check',
    );
    await Promise.race([getDocFromServer(ref), timeout]);
    return true;
  } catch (err) {
    return (err as { code?: string } | null)?.code !== 'permission-denied';
  } finally {
    clearTimeout(timer);
  }
}
