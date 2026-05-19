import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const indexCss = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8');

function cssBlock(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(indexCss);
  if (!match) throw new Error(`Missing CSS block for ${selector}`);
  return match[1] ?? '';
}

function ruleValue(block: string, property: string): string {
  const match = new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`).exec(block);
  if (!match) throw new Error(`Missing CSS property ${property}`);
  return match[1]!.trim();
}

describe('settings polish CSS', () => {
  it('paints selected select options as a full-row state, not text-only emphasis', () => {
    const option = cssBlock('.od-select-option');
    const selected = cssBlock('.od-select-option.selected');

    expect(ruleValue(option, 'width')).toBe('100%');
    expect(ruleValue(option, 'display')).toBe('grid');
    expect(ruleValue(selected, 'background')).toBe('color-mix(in srgb, var(--selected) 9%, var(--bg-subtle))');
  });

  it('keeps the settings header above scrolling content rows', () => {
    const head = cssBlock('.modal-settings .modal-head');
    const body = cssBlock('.modal-settings .modal-body');
    const content = cssBlock('.settings-content');

    expect(ruleValue(body, 'overflow')).toBe('hidden');
    expect(ruleValue(head, 'position')).toBe('relative');
    expect(ruleValue(head, 'z-index')).toBe('2');
    expect(ruleValue(content, 'position')).toBe('relative');
    expect(ruleValue(content, 'z-index')).toBe('1');
  });
});
