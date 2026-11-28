import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  async function setup() {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('title', '作品を削除');
    fixture.componentRef.setInput('message', '元に戻せません');
    let confirmed = 0;
    let cancelled = 0;
    fixture.componentInstance.confirmed.subscribe(() => confirmed++);
    fixture.componentInstance.cancelled.subscribe(() => cancelled++);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    const find = (selector: string) => element.querySelector<HTMLElement>(selector)!;
    return { element, find, counts: () => ({ confirmed, cancelled }) };
  }

  it('見出し・本文と既定のボタン文言を表示する', async () => {
    const { find } = await setup();

    expect(find('.modal-title').textContent).toContain('作品を削除');
    expect(find('.confirm-message').textContent).toContain('元に戻せません');
    expect(find('.btn-primary').textContent?.trim()).toBe('削除');
    expect(find('.btn-secondary').textContent?.trim()).toBe('キャンセル');
  });

  it('確定ボタンはconfirmedだけを通知する', async () => {
    const { find, counts } = await setup();
    find('.btn-primary').click();

    expect(counts()).toEqual({ confirmed: 1, cancelled: 0 });
  });

  it('キャンセルボタン・背景クリック・Escapeはcancelledを通知する', async () => {
    const { find, counts } = await setup();
    find('.btn-secondary').click();
    find('.modal-overlay').click();
    find('.modal-content').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );

    expect(counts()).toEqual({ confirmed: 0, cancelled: 3 });
  });

  it('ダイアログ内のクリックでは閉じない', async () => {
    const { find, counts } = await setup();
    find('.modal-content').click();

    expect(counts()).toEqual({ confirmed: 0, cancelled: 0 });
  });
});
