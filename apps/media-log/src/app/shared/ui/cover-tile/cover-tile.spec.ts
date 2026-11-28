import { TestBed } from '@angular/core/testing';
import { CoverTile } from './cover-tile';

describe('CoverTile', () => {
  async function setup(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(CoverTile);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, button: element.querySelector('button')! };
  }

  it('画像がなければラベルの先頭1文字を表示する', async () => {
    const { element } = await setup({ label: '作品名' });

    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('.cover-placeholder')?.textContent?.trim()).toBe('作');
    expect(element.querySelector('.cover-label')?.textContent?.trim()).toBe('作品名');
  });

  it('画像もラベルもなければ「?」だけを表示する', async () => {
    const { element } = await setup();

    expect(element.querySelector('.cover-placeholder')?.textContent?.trim()).toBe('?');
    expect(element.querySelector('.cover-label')).toBeNull();
  });

  it('画像があれば代替テキスト付きで表示する', async () => {
    const { element } = await setup({ imageUrl: 'https://example.com/a.jpg', label: '作品名' });
    const image = element.querySelector('img')!;

    expect(image.getAttribute('src')).toBe('https://example.com/a.jpg');
    expect(image.getAttribute('alt')).toBe('作品名');
    expect(element.querySelector('.cover-placeholder')).toBeNull();
  });

  it('選択・視聴済み・サイズを表示に反映する', async () => {
    const { element, button } = await setup({ selected: true, viewed: true, size: 'sm' });

    expect(button.classList).toContain('selected');
    expect(button.classList).toContain('cover-tile-sm');
    expect(element.querySelector('.viewed-mark')).not.toBeNull();
  });

  it('クリックするとtileClickを通知する', async () => {
    const { fixture, button } = await setup();
    let clicks = 0;
    fixture.componentInstance.tileClick.subscribe(() => clicks++);
    button.click();

    expect(clicks).toBe(1);
  });
});
