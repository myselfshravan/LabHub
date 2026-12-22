import { describe, expect, it } from 'vitest';
import { statusIcon } from './title';

describe('statusIcon', () => {
  it('maps finished and in-flight pipeline states to an emoji', () => {
    expect(statusIcon('success')).toBe('✅');
    expect(statusIcon('failed')).toBe('❌');
    expect(statusIcon('running')).toBe('🔄');
    expect(statusIcon('waiting_for_resource')).toBe('⏳');
  });

  it('returns nothing for missing or unknown states', () => {
    expect(statusIcon(null)).toBe('');
    expect(statusIcon(undefined)).toBe('');
    expect(statusIcon('')).toBe('');
    expect(statusIcon('not-a-status')).toBe('');
    // Object.prototype keys must not leak through the lookup table.
    expect(statusIcon('toString')).toBe('');
  });
});
