#!/usr/bin/env node

/**
 * Simple Supabase Keys Setup
 * Run: node setup-keys.js
 * Then enter your keys when prompted
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const envPath = path.join(__dirname, '.env.local');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function main() {
  console.log('\n🔑 HappyFries - Supabase Keys Setup\n');
  console.log('Get your keys from: https://supabase.com/dashboard/project/jtieiaieuvbytzejngsy/settings/api\n');

  const anonKey = await question('Enter ANON PUBLIC key: ');
  const serviceKey = await question('Enter SERVICE_ROLE key: ');

  if (!anonKey.trim() || !serviceKey.trim()) {
    console.log('\n❌ Both keys are required!');
    process.exit(1);
  }

  // Validate JWT format (starts with eyJ)
  if (!anonKey.startsWith('eyJ') || !serviceKey.startsWith('eyJ')) {
    console.log('\n❌ Keys should start with "eyJ" (JWT format). Did you copy the full key?');
    process.exit(1);
  }

  const envContent = `# Supabase Configuration - marketingcampigndata project
NEXT_PUBLIC_SUPABASE_URL=https://jtieiaieuvbytzejngsy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=${anonKey.trim()}
SUPABASE_SERVICE_ROLE_KEY=${serviceKey.trim()}

# App Configuration
NEXT_PUBLIC_APP_NAME=HappyFries
NEXT_PUBLIC_MAX_SPINS=5

# Admin Secret
ADMIN_SECRET=happyfries-admin-2024
`;

  fs.writeFileSync(envPath, envContent);
  console.log('\n✅ .env.local updated successfully!');
  console.log('\n📋 Next steps:');
  console.log('1. Run SQL in Supabase: Copy SUPABASE_SETUP.sql → SQL Editor → Run');
  console.log('2. Start server: npm run dev');
  console.log('3. Open: http://localhost:3000\n');

  rl.close();
}

main().catch(console.error);