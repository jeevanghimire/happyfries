import { createClient } from '@supabase/supabase-js';
import { getSegmentByOffer } from './offers';

export interface Participant {
  id: string;
  phone: string;
  name: string;
  countryCode: string | null;
  offer: string | null;
  spun_at: string | null;
  created_at: string;
  updated_at: string;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error(
    'Missing Supabase configuration. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false },
});

const TABLE_NAME = 'participants';

/** Map a raw Supabase row (snake_case) to the Participant type (camelCase). */
function mapParticipant(row: Record<string, unknown>): Participant {
  return {
    id: row.id as string,
    phone: row.phone as string,
    name: row.name as string,
    countryCode: (row.country_code as string) ?? null,
    offer: (row.offer as string) ?? null,
    spun_at: row.spun_at as string | null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

/**
 * Look up a participant by their unique Nepali mobile number.
 * Returns null when no row matches.
 */
export async function findParticipantByPhone(phone: string): Promise<Participant | null> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('phone', phone)
    .maybeSingle();

  if (error) throw error;
  return data ? mapParticipant(data) : null;
}

export async function createParticipant(
  phone: string,
  name: string,
  countryCode?: string
): Promise<Participant> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      phone,
      name,
      country_code: countryCode ?? null,
      offer: null,
      spun_at: null,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;
  return mapParticipant(data);
}

export async function getParticipant(id: string): Promise<Participant | null> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapParticipant(data) : null;
}

/**
 * Return winners only: participants with an assigned offer and a spin time,
 * newest spin first.
 */
export async function getWinners(): Promise<Participant[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .not('offer', 'is', null)
    .not('spun_at', 'is', null)
    .order('spun_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapParticipant);
}

/**
 * Atomically assign an offer to a participant exactly once.
 * Returns the assigned offer, or null if the participant already spun
 * (spun_at is not null).
 */
export async function assignSpin(
  id: string,
  offer: string
): Promise<{ offer: string } | null> {
  if (!getSegmentByOffer(offer)) {
    throw new Error(`Unknown prize offer: ${offer}`);
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ offer, spun_at: now, updated_at: now })
    .eq('id', id)
    .is('spun_at', null)
    .select()
    .single();

  if (error) {
    // PGRST116 = no rows updated (already spun). Treat as already-spun.
    if (error.code === 'PGRST116') return null;
    throw error;
  }
  if (!data) return null; // already spun (no row matched the spun_at IS NULL filter)

  return { offer: data.offer as string };
}
