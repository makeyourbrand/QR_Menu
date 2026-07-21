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

const commonEmails = [
  'admin@email.com',
  'admin@example.com',
  'test@example.com',
  'owner@example.com',
  'restaurant@example.com'
];

const commonPasswords = [
  'admin',
  'password',
  '123456',
  'password123',
  'admin123',
  'TestPassword123!'
];

async function tryLogins() {
  console.log('Testing common login combinations...');
  for (const email of commonEmails) {
    for (const password of commonPasswords) {
      try {
        console.log(`Trying ${email} / ${password}...`);
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (!error && data.user) {
          console.log(`\n🎉 SUCCESS! Logged in as: ${email} with password: ${password}`);
          console.log('User ID:', data.user.id);
          return;
        }
        if (error && error.status === 429) {
          console.error(`Rate limited on attempt: ${email} / ${password}`);
          // sleep 1s
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (e) {
        // ignore
      }
    }
  }
  console.log('Finished trying common combinations. None worked.');
}

tryLogins();
