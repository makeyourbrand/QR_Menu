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

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  console.log('Testing Anonymous Sign-In...');
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.error('Anonymous Sign-In failed:', JSON.stringify(error, null, 2));
  } else {
    console.log('Anonymous Sign-In success! Session:', data.session ? 'Valid' : 'None');
    console.log('User ID:', data.user?.id);
  }
}

run();
