import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Types
export interface PhoneNumberEntry {
  id: string;
  phone_number: string;
  email: string | null;
  created_at: string;
  spins_used: number;
  last_spin_at: string | null;
  discounts_won: number[];
  updated_at: string;
}

// Supabase client (server-side only)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase configuration. Check .env.local');
}

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

// Table name
const TABLE_NAME = 'phone_numbers';

// Initialize table (run once via SQL in Supabase dashboard)
export async function initializeTable(): Promise<void> {
  // This is handled via SQL in Supabase dashboard
  // See SUPABASE_SETUP.sql for the SQL to run
}

// Get or create phone number entry
export async function getOrCreatePhoneNumber(
  phoneNumber: string,
  email?: string
): Promise<PhoneNumberEntry> {
  const cleanedPhone = phoneNumber.replace(/\D/g, '');
  const now = new Date().toISOString();

  // Try to get existing entry
  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('phone_number', cleanedPhone)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = no rows returned
    throw fetchError;
  }

  if (existing) {
    // Update spins_used, last_spin_at, and email if provided
    const updates: Record<string, unknown> = {
      spins_used: existing.spins_used + 1,
      last_spin_at: now,
    };
    
    // Update email if provided and different
    if (email && email !== existing.email) {
      updates.email = email;
    }

    const { data: updated, error: updateError } = await supabase
      .from(TABLE_NAME)
      .update(updates)
      .eq('phone_number', cleanedPhone)
      .select()
      .single();

    if (updateError) throw updateError;
    return updated;
  } else {
    // Create new entry
    const { data: created, error: createError } = await supabase
      .from(TABLE_NAME)
      .insert({
        phone_number: cleanedPhone,
        email: email || null,
        created_at: now,
        spins_used: 1,
        last_spin_at: now,
        discounts_won: [],
      })
      .select()
      .single();

    if (createError) throw createError;
    return created;
  }
}

// Get phone number entry
export async function getPhoneNumberEntry(phoneNumber: string): Promise<PhoneNumberEntry | null> {
  const cleanedPhone = phoneNumber.replace(/\D/g, '');

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('phone_number', cleanedPhone)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }

  return data;
}

// Update email for a phone number
export async function updateEmail(phoneNumber: string, email: string): Promise<void> {
  const cleanedPhone = phoneNumber.replace(/\D/g, '');

  const { error } = await supabase
    .from(TABLE_NAME)
    .update({ email })
    .eq('phone_number', cleanedPhone);

  if (error) throw error;
}

// Get all phone numbers (for admin)
export async function getAllPhoneNumbers(): Promise<PhoneNumberEntry[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Update discounts won
export async function updateDiscountsWon(phoneNumber: string, discounts: number[]): Promise<void> {
  const cleanedPhone = phoneNumber.replace(/\D/g, '');

  const { error } = await supabase
    .from(TABLE_NAME)
    .update({ discounts_won: discounts })
    .eq('phone_number', cleanedPhone);

  if (error) throw error;
}

// Validate phone number format
export function validatePhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 15;
}

// Validate email format
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Format phone number for display
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  if (cleaned.length === 11 && cleaned[0] === '1') {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}