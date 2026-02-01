// Type definitions for demo data (matches the main app types)

export interface Restaurant {
  id: string;
  name: string;
  owner_id: string;
  logo_url: string | null;
  banner_url: string | null;
  cover_image_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  created_at: string;
  plan_type: string | null;
  plan_start_date: string | null;
  plan_end_date: string | null;
  razorpay_payment_id: string | null;
  last_payment_amount: number | null;
}

export interface Category {
  id: string;
  name: string;
  order_index: number;
  restaurant_id: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  is_veg: boolean;
  is_available: boolean;
  category_id: string;
  restaurant_id: string;
  created_at: string;
}

export interface DemoData {
  restaurant: Restaurant;
  categories: Category[];
  products: Product[];
}
