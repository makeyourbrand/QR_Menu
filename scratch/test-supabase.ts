import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Read env file manually using import.meta.dirname
const envPath = path.resolve(import.meta.dirname, '../client/.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env: Record<string, string> = {};

envContent.split('\n').forEach(line => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return;
  const parts = trimmed.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const value = parts.slice(1).join('=').trim();
    env[key] = value;
  }
});

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key exists:', !!supabaseAnonKey);

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runTest() {
  console.log('\n--- Test 1: Querying public.restaurants table ---');
  const { data: selectData, error: selectError } = await supabase
    .from('restaurants')
    .select('*')
    .limit(1);

  if (selectError) {
    console.error('Select error:', JSON.stringify(selectError, null, 2));
  } else {
    console.log('Select success. Data:', selectData);
  }

  console.log('\n--- Test 2: Attempting a dummy Sign Up ---');
  const email = `test.user.${Date.now()}@gmail.com`;
  const password = 'TestPassword123!';
  
  console.log(`Signing up with email: ${email}`);
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        owner_name: 'Test Diagnostics Owner',
      }
    }
  });

  if (authError) {
    console.error('Auth Sign Up error:', JSON.stringify(authError, null, 2));
  } else {
    console.log('Auth Sign Up success. User ID:', authData.user?.id);
    
    if (authData.user) {
      console.log('\n--- Test 3: Attempting to insert into restaurants table ---');
      const { data: insertData, error: insertError } = await supabase
        .from('restaurants')
        .insert({
          owner_id: authData.user.id,
          name: 'Diagnostic Restaurant',
          plan_type: 'standard',
          plan_start_date: new Date().toISOString(),
          plan_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });
      
      if (insertError) {
        console.error('Insert restaurant error:', JSON.stringify(insertError, null, 2));
      } else {
        console.log('Insert restaurant success! Data:', insertData);
      }
    }
  }
}

runTest();
