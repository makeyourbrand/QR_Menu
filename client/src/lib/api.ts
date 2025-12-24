import { supabase, type Restaurant, type Category, type Product } from './supabase';

// Export supabase client for direct access when needed
export { supabase };

// Auth helpers
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Restaurant API
export async function getMyRestaurants(): Promise<Restaurant[]> {
  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');
  
  const { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function getRestaurant(id: string): Promise<Restaurant> {
  const { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) throw error;
  return data;
}

export async function createRestaurant(restaurantData: { name: string; logo_url?: string; cover_image_url?: string }): Promise<Restaurant> {
  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');
  
  const { data, error } = await supabase
    .from('restaurants')
    .insert({ ...restaurantData, owner_id: user.id })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateRestaurant(id: string, updates: Partial<Restaurant>): Promise<Restaurant> {
  const { data, error } = await supabase
    .from('restaurants')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

// Category API
export async function getCategories(restaurantId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('order_index');
  
  if (error) throw error;
  return data;
}

export async function createCategory(restaurantId: string, categoryData: { name: string; order_index?: number }): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ ...categoryData, restaurant_id: restaurantId })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// Product API
export async function getProducts(restaurantId: string): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data;
}

export async function createProduct(restaurantId: string, productData: {
  category_id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string | null;
  is_veg?: boolean;
}): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert({ ...productData, restaurant_id: restaurantId })
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function toggleProductAvailability(id: string): Promise<Product> {
  // First get current state
  const { data: product, error: fetchError } = await supabase
    .from('products')
    .select('is_available')
    .eq('id', id)
    .single();
  
  if (fetchError) throw fetchError;
  
  // Toggle it
  const { data, error } = await supabase
    .from('products')
    .update({ is_available: !product.is_available })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}

// Public Menu API (no auth required)
export async function getPublicMenu(restaurantId: string): Promise<{
  restaurant: Restaurant;
  categories: Category[];
  products: Product[];
}> {
  const [restaurantRes, categoriesRes, productsRes] = await Promise.all([
    supabase.from('restaurants').select('*').eq('id', restaurantId).single(),
    supabase.from('categories').select('*').eq('restaurant_id', restaurantId).order('order_index'),
    supabase.from('products').select('*').eq('restaurant_id', restaurantId).eq('is_available', true),
  ]);
  
  if (restaurantRes.error) throw restaurantRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (productsRes.error) throw productsRes.error;
  
  return {
    restaurant: restaurantRes.data,
    categories: categoriesRes.data || [],
    products: productsRes.data || [],
  };
}
