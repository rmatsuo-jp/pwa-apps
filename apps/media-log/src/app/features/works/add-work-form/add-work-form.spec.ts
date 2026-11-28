import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MediaTypeFilter, Work } from '@core/models/media.model';
import { WorkImport } from '../work-import/work-import';
import { WorksStateService } from '../works-state.service';
import { AddWorkForm } from './add-work-form';

// 外部API検索パネルは対象外のため、手動入力の投影先だけを持つ代役に置き換える
@Component({
  selector: 'app-work-import',
  template: '<ng-content select="[manualAdd]" />',
})
class WorkImportStub {
  mediaType = input<MediaTypeFilter>();
  imported = output<Work>();
}

const created = { id: 'w1', title: '作品' } as Work;

describe('AddWorkForm', () => {
  const addWork = vi.fn();
  const toggleWorkWant = vi.fn();

  beforeEach(() => {
    addWork.mockReset().mockReturnValue(created);
    toggleWorkWant.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: WorksStateService, useValue: { addWork, toggleWorkWant } }],
    });
    TestBed.overrideComponent(AddWorkForm, {
      remove: { imports: [WorkImport] },
      add: { imports: [WorkImportStub] },
    });
  });

  async function setup(wantToConsume = false) {
    const fixture = TestBed.createComponent(AddWorkForm);
    fixture.componentRef.setInput('mediaType', 'both');
    fixture.componentRef.setInput('wantToConsume', wantToConsume);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const title = element.querySelector('input')!;
    const type = element.querySelector('select')!;
    const button = element.querySelector('button')!;
    const enterTitle = (value: string) => {
      title.value = value;
      title.dispatchEvent(new Event('input'));
    };
    return { fixture, title, type, button, enterTitle };
  }

  it('前後の空白を除いたタイトルと選んだ種別で追加し、入力欄を空にする', async () => {
    const { fixture, title, type, button, enterTitle } = await setup();
    type.value = 'anime';
    type.dispatchEvent(new Event('change'));
    enterTitle('  作品  ');
    await fixture.whenStable();
    button.click();
    await fixture.whenStable();

    expect(addWork).toHaveBeenCalledExactlyOnceWith('作品', 'anime');
    expect(toggleWorkWant).not.toHaveBeenCalled();
    expect(title.value).toBe('');
  });

  it('Enterキーでも追加できる', async () => {
    const { title, enterTitle } = await setup();
    enterTitle('作品');
    title.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(addWork).toHaveBeenCalledExactlyOnceWith('作品', 'manga');
  });

  it('空白だけのタイトルは追加しない', async () => {
    const { button, enterTitle } = await setup();
    enterTitle('   ');
    button.click();

    expect(addWork).not.toHaveBeenCalled();
  });

  it('wantToConsumeなら手動追加した作品を「読みたい」にする', async () => {
    const { button, enterTitle } = await setup(true);
    enterTitle('作品');
    button.click();

    expect(toggleWorkWant).toHaveBeenCalledExactlyOnceWith(created);
  });

  it('取り込んだ作品はwantToConsumeの場合だけ「読みたい」にする', async () => {
    const normal = await setup(false);
    normal.fixture.componentInstance.onImported(created);
    expect(toggleWorkWant).not.toHaveBeenCalled();

    const wishlist = await setup(true);
    wishlist.fixture.componentInstance.onImported(created);
    expect(toggleWorkWant).toHaveBeenCalledExactlyOnceWith(created);
  });
});
