import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://byskftlbgsqrahvcivuz.supabase.co';
const supabaseKey = 'sb_publishable_BHbNCKqpSJaPlxIJnh9kAg_n6JCGj4m';

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data, error } = await supabase
    .from('restaurants')
    .select('id, name, plan_type')
    .limit(5);
  
  if (error) {
    console.error('Error fetching restaurants:', error);
  } else {
    console.log('Restaurants:', data);
  }
}

run();
