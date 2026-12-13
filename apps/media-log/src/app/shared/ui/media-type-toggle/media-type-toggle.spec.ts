import { TestBed } from '@angular/core/testing';
import { MediaTypeToggle } from './media-type-toggle';

describe('MediaTypeToggle', () => {
  it('選択中のボタンを強調し、クリックで値を切り替える', async () => {
    const fixture = TestBed.createComponent(MediaTypeToggle);
    fixture.componentRef.setInput('options', [
      { value: 'manga', label: 'マンガ' },
      { value: 'anime', label: 'アニメ' },
    ]);
    fixture.componentRef.setInput('value', 'manga');
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const [manga, anime] = Array.from(element.querySelectorAll('button'));

    expect(manga.classList).toContain('active');
    expect(anime.classList).not.toContain('active');

    anime.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.value()).toBe('anime');
    expect(anime.classList).toContain('active');
    expect(manga.classList).not.toContain('active');
  });
});
