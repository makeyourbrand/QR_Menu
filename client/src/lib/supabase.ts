import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../../shared/database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Type exports for convenience
export type Tables = Database['public']['Tables'];
export type Restaurant = Tables['restaurants']['Row'];
export type Category = Tables['categories']['Row'];
export type Product = Tables['products']['Row'];
export type Order = Tables['orders']['Row'];
export type OrderItem = Tables['order_items']['Row'];
export type QrScan = Tables['qr_scans']['Row'];

