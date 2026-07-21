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
  console.log('Querying database tables...');

  const { data: restaurants, error: rErr } = await supabase.from('restaurants').select('*');
  console.log('\n--- Restaurants ---');
  if (rErr) console.error(rErr);
  else console.log(restaurants);

  const { data: categories, error: cErr } = await supabase.from('categories').select('*');
  console.log('\n--- Categories ---');
  if (cErr) console.error(cErr);
  else console.log(categories);

  const { data: products, error: pErr } = await supabase.from('products').select('*');
  console.log('\n--- Products ---');
  if (pErr) console.error(pErr);
  else console.log(products);

  const { data: orders, error: oErr } = await supabase.from('orders').select('*');
  console.log('\n--- Orders ---');
  if (oErr) console.error(oErr);
  else console.log(orders);
}

run();
