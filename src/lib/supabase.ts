import { createClient } from '@supabase/supabase-js';
import { DISCOUNT_SEGMENTS } from './discount';

export interface Participant {
  id: string;
  phone: string;
  email: string;
  countryCode: string | null;
  discount: number | null;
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
    email: row.email as string,
    countryCode: (row.country_code as string) ?? null,
    discount: (row.discount as number) ?? null,
    spun_at: row.spun_at as string | null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

/**
 * Look up a participant by phone and/or email.
 *
 * Returns:
 *  - { kind: 'exact', participant } when one row matches both phone and email
 *  - { kind: 'phoneOnly', participant } when only phone matches (different email)
 *  - { kind: 'emailOnly', participant } when only email matches (different phone)
 *  - { kind: 'bothPartial', phoneParticipant, emailParticipant } when phone and
 *    email each match a different participant
 *  - { kind: 'none' } when neither matches
 *
 * The caller must not reveal which field collided; all collision kinds map to
 * the same generic "already used" error.
 */
export async function findParticipantByPhoneOrEmail(
  phone: string,
  email: string
): Promise<
  | { kind: 'none' }
  | { kind: 'exact'; participant: Participant }
  | { kind: 'phoneOnly'; participant: Participant }
  | { kind: 'emailOnly'; participant: Participant }
  | { kind: 'bothPartial'; phoneParticipant: Participant; emailParticipant: Participant }
> {
  const [phoneRes, emailRes] = await Promise.all([
    supabase.from(TABLE_NAME).select('*').eq('phone', phone).maybeSingle(),
    supabase.from(TABLE_NAME).select('*').eq('email', email).maybeSingle(),
  ]);

  if (phoneRes.error) throw phoneRes.error;
  if (emailRes.error) throw emailRes.error;

  const phoneParticipant = phoneRes.data ? mapParticipant(phoneRes.data) : null;
  const emailParticipant = emailRes.data ? mapParticipant(emailRes.data) : null;

  if (!phoneParticipant && !emailParticipant) return { kind: 'none' };
  if (phoneParticipant && emailParticipant) {
    if (phoneParticipant.id === emailParticipant.id) {
      return { kind: 'exact', participant: phoneParticipant };
    }
    return {
      kind: 'bothPartial',
      phoneParticipant,
      emailParticipant,
    };
  }
  if (phoneParticipant) return { kind: 'phoneOnly', participant: phoneParticipant };
  // emailParticipant must be non-null here (handled above).
  return { kind: 'emailOnly', participant: emailParticipant! };
}

export async function createParticipant(
  phone: string,
  email: string,
  countryCode?: string
): Promise<Participant> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      phone,
      email,
      country_code: countryCode ?? null,
      discount: null,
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
 * Return winners only: participants with a discount and a spin time,
   newest spin first.
 */
export async function getWinners(): Promise<Participant[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .not('discount', 'is', null)
    .not('spun_at', 'is', null)
    .order('spun_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapParticipant);
}

/**
 * Atomically assign a discount to a participant exactly once.
 * Returns the assigned discount and label, or null if the participant already
 * spun (spun_at is not null).
 */
export async function assignSpin(
  id: string,
  discount: number
): Promise<{ discount: number; label: string } | null> {
  const now = new Date().toISOString();
  const segment = DISCOUNT_SEGMENTS.find((s) => s.discount === discount);
  if (!segment) throw new Error(`Unknown discount: ${discount}`);

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ discount, spun_at: now, updated_at: now })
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

  return { discount: data.discount as number, label: segment.label };
}
