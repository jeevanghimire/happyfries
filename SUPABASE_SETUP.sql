-- Run this SQL in your Supabase Dashboard > SQL Editor
-- This creates the phone_numbers table with email support

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the phone_numbers table
CREATE TABLE IF NOT EXISTS phone_numbers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    phone_number TEXT UNIQUE NOT NULL,
    email TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    spins_used INTEGER DEFAULT 0,
    last_spin_at TIMESTAMPTZ,
    discounts_won INTEGER[] DEFAULT '{}',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_phone_numbers_phone ON phone_numbers(phone_number);
CREATE INDEX IF NOT EXISTS idx_phone_numbers_email ON phone_numbers(email);

-- Enable Row Level Security (RLS)
ALTER TABLE phone_numbers ENABLE ROW LEVEL SECURITY;

-- Policy: Allow service role to do everything (for server-side API)
CREATE POLICY "Service role full access" ON phone_numbers
    FOR ALL USING (auth.role() = 'service_role');

-- Policy: Allow users to read their own data (if using auth)
-- CREATE POLICY "Users can read own data" ON phone_numbers
--     FOR SELECT USING (auth.uid() = id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to update updated_at on row update
CREATE TRIGGER update_phone_numbers_updated_at
    BEFORE UPDATE ON phone_numbers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();