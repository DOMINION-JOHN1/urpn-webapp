import { describe, it, expect } from 'vitest';
import { matchesPersonSearch } from '@/lib/search';

describe('matchesPersonSearch', () => {
  const mosesFields = [
    'Onojah Moses',
    'onojah.moses@example.com',
    '+234 803 123 4567',
    'Abuja FCT',
    'URPN-A1B2-C3D4',
  ];

  it('matches empty queries', () => {
    expect(matchesPersonSearch('', mosesFields)).toBe(true);
    expect(matchesPersonSearch('   ', mosesFields)).toBe(true);
  });

  it('matches exact and substring queries case-insensitively', () => {
    expect(matchesPersonSearch('onojah', mosesFields)).toBe(true);
    expect(matchesPersonSearch('MOSES', mosesFields)).toBe(true);
    expect(matchesPersonSearch('URPN-A1B2', mosesFields)).toBe(true);
  });

  it('matches minor spelling variations and typos like onoja moses', () => {
    expect(matchesPersonSearch('onoja moses', mosesFields)).toBe(true);
    expect(matchesPersonSearch('onojah mose', mosesFields)).toBe(true);
    expect(matchesPersonSearch('moses onoja', mosesFields)).toBe(true);
  });

  it('matches email, phone, and address fields', () => {
    expect(matchesPersonSearch('803 123', mosesFields)).toBe(true);
    expect(matchesPersonSearch('abuja', mosesFields)).toBe(true);
    expect(matchesPersonSearch('onojah.moses@example.com', mosesFields)).toBe(true);
  });

  it('does not match unrelated queries', () => {
    expect(matchesPersonSearch('deborah', mosesFields)).toBe(false);
    expect(matchesPersonSearch('lagos', mosesFields)).toBe(false);
  });
});
