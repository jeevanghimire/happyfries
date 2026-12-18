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
        {
          id: 'existing-id',
          phone: '9841234567',
          name: 'Sita',
          country_code: null,
          offer: null,
          spun_at: null,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
        {
          id: 'spun-id',
          phone: '9711111111',
          name: 'Ram',
          country_code: null,
          offer: '20% off',
          spun_at: '2026-01-01T00:00:00Z',
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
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
  findParticipantByPhone,
  createParticipant,
  getParticipant,
  assignSpin,
} from './supabase';

describe('findParticipantByPhone', () => {
  it('returns null when no phone matches', async () => {
    const result = await findParticipantByPhone('9912345678');
    expect(result).toBeNull();
  });

  it('returns the participant when the phone matches', async () => {
    const result = await findParticipantByPhone('9841234567');
    expect(result?.id).toBe('existing-id');
    expect(result?.name).toBe('Sita');
  });
});

describe('createParticipant', () => {
  it('inserts a participant with name and null offer/spun_at', async () => {
    const participant = await createParticipant('9822222222', 'Sita Devi');
    expect(participant.phone).toBe('9822222222');
    expect(participant.name).toBe('Sita Devi');
    expect(participant.offer).toBeNull();
    expect(participant.spun_at).toBeNull();
  });
});

describe('getParticipant', () => {
  it('returns a participant by id', async () => {
    const p = await getParticipant('existing-id');
    expect(p?.id).toBe('existing-id');
    expect(p?.name).toBe('Sita');
  });

  it('returns null for unknown id', async () => {
    const p = await getParticipant('nope');
    expect(p).toBeNull();
  });
});

describe('assignSpin', () => {
  it('assigns an offer once when not yet spun', async () => {
    const result = await assignSpin('existing-id', 'Buy 1 Get 1');
    expect(result?.offer).toBe('Buy 1 Get 1');
  });

  it('returns null when already spun (atomic, once-only)', async () => {
    const result = await assignSpin('spun-id', '10% off');
    expect(result).toBeNull();
  });

  it('rejects an unknown offer', async () => {
    await expect(assignSpin('existing-id', 'Mystery prize')).rejects.toThrow();
  });
});
