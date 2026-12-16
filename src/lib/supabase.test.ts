import { describe, it, expect, vi } from 'vitest';

// Set Supabase env before the module under test is imported.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost';
  process.env.SUPABASE_SECRET_KEY = 'test-secret';
});

// Mock @supabase/supabase-js before importing ./supabase.

type Row = Record<string, unknown>;

class MockQuery {
  rows: Row[] = [];
  filters: Record<string, unknown> = {};
  updates: Record<string, unknown> | null = null;
  lastInserted: Row | null = null;

  select() { return this; }
  eq(col: string, val: unknown) { this.filters[col] = val; return this; }
  is(col: string, val: unknown) { this.filters[col] = val; return this; }

  private match(): Row | null {
    return this.rows.find((r) =>
      Object.entries(this.filters).every(([k, v]) => r[k] === v)
    ) ?? null;
  }

  async maybeSingle() {
    return this.single();
  }
  async single() {
    if (this.lastInserted) {
      const row = this.lastInserted;
      this.lastInserted = null;
      return { data: row, error: null };
    }
    const row = this.match();
    if (row && this.updates) {
      Object.assign(row, this.updates);
      this.updates = null;
    }
    return { data: row, error: null };
  }

  update(vals: Record<string, unknown>) {
    this.updates = vals;
    return this;
  }

  insert(row: Row) {
    this.lastInserted = row;
    this.rows.push(row);
    return this;
  }
}

const mockFrom = vi.hoisted(() =>
  vi.fn((table: string) => {
    const q = new MockQuery();
    if (table === 'participants') {
      q.rows = [
        { id: 'exact-id', phone: '9841234567', email: 'user@gmail.com', discount: null, spun_at: null },
        { id: 'phone-id', phone: '9841234567', email: 'other@gmail.com', discount: null, spun_at: null },
        { id: 'email-id', phone: '9700000000', email: 'user@gmail.com', discount: null, spun_at: null },
        { id: 'spun-id', phone: '9711111111', email: 'spun@gmail.com', discount: 25, spun_at: '2026-01-01T00:00:00Z' },
      ];
    }
    return q;
  })
);

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

import {
  findParticipantByPhoneOrEmail,
  createParticipant,
  getParticipant,
  assignSpin,
} from './supabase';

describe('findParticipantByPhoneOrEmail', () => {
  it('returns none when neither matches', async () => {
    const result = await findParticipantByPhoneOrEmail('9912345678', 'nobody@gmail.com');
    expect(result.kind).toBe('none');
  });

  it('returns exact when both match the same row', async () => {
    const result = await findParticipantByPhoneOrEmail('9841234567', 'user@gmail.com');
    expect(result.kind).toBe('exact');
    if (result.kind === 'exact') expect(result.participant.id).toBe('exact-id');
  });

  it('returns phoneOnly when only phone matches', async () => {
    const result = await findParticipantByPhoneOrEmail('9841234567', 'different@gmail.com');
    expect(result.kind).toBe('phoneOnly');
  });

  it('returns emailOnly when only email matches', async () => {
    const result = await findParticipantByPhoneOrEmail('9900000000', 'user@gmail.com');
    expect(result.kind).toBe('emailOnly');
  });
});

describe('createParticipant', () => {
  it('inserts a participant with null discount and spun_at', async () => {
    const participant = await createParticipant('9822222222', 'new@gmail.com');
    expect(participant.phone).toBe('9822222222');
    expect(participant.email).toBe('new@gmail.com');
    expect(participant.discount).toBeNull();
    expect(participant.spun_at).toBeNull();
  });
});

describe('getParticipant', () => {
  it('returns a participant by id', async () => {
    const p = await getParticipant('exact-id');
    expect(p?.id).toBe('exact-id');
  });

  it('returns null for unknown id', async () => {
    const p = await getParticipant('nope');
    expect(p).toBeNull();
  });
});

describe('assignSpin', () => {
  it('assigns a discount once when not yet spun', async () => {
    const result = await assignSpin('exact-id', 20);
    expect(result?.discount).toBe(20);
    expect(result?.label).toBe('20% OFF');
  });

  it('returns null when already spun (atomic, once-only)', async () => {
    const result = await assignSpin('spun-id', 10);
    expect(result).toBeNull();
  });
});
