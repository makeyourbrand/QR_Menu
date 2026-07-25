import { supabase, type Restaurant, type Category, type Product, type Order, type OrderItem } from './supabase';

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
    .insert({ 
      ...restaurantData, 
      owner_id: user.id,
      plan_type: "standard", // unlock all features for testing
      plan_start_date: new Date().toISOString(),
      plan_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days active
    })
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

// ============================================
// ORDER API (Growth Plan Feature)
// ============================================

// Token generation helper - creates unique 4-char alphanumeric tokens
const TOKEN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No confusing chars (O/0, I/1)
export function generateOrderToken(): string {
  let token = '';
  for (let i = 0; i < 4; i++) {
    token += TOKEN_CHARS.charAt(Math.floor(Math.random() * TOKEN_CHARS.length));
  }
  return token;
}

// Order with items type
export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

// Create a new order (public, no auth required)
export async function createOrder(
  restaurantId: string,
  orderData: {
    table_number: number;
    customer_phone: string;
    items: Array<{ product_id: string; product_name: string; product_price: number; quantity: number }>;
    customer_notes?: string;
    order_type?: string;
    status?: 'pending' | 'confirmed' | 'preparing' | 'completed' | 'cancelled';
    payment_status?: 'pending' | 'paid';
  },
  restaurantName?: string // Optional, for SMS
): Promise<Order> {
  // Calculate total
  const total_amount = orderData.items.reduce(
    (sum, item) => sum + item.product_price * item.quantity,
    0
  );

  // Generate unique token (retry if collision)
  let order_token = generateOrderToken();
  let retries = 0;
  const maxRetries = 5;

  while (retries < maxRetries) {
    // Try to create the order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        restaurant_id: restaurantId,
        order_token,
        table_number: orderData.table_number,
        customer_phone: orderData.customer_phone,
        total_amount,
        customer_notes: orderData.customer_notes || null,
        order_type: orderData.order_type || 'dine_in',
        payment_mode: 'cash', // Only cash for now
        status: orderData.status || 'confirmed', // Auto-confirm orders unless overridden
        payment_status: orderData.payment_status || 'pending',
      })
      .select()
      .single();

    if (orderError) {
      // If unique constraint violation, regenerate token
      if (orderError.code === '23505') {
        order_token = generateOrderToken();
        retries++;
        continue;
      }
      throw orderError;
    }

    // Create order items
    const orderItems = orderData.items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
      subtotal: item.product_price * item.quantity,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    // Send WhatsApp notification if a valid phone number is provided
    const cleanPhone = orderData.customer_phone.replace(/\D/g, "");
    if (cleanPhone.length === 10 || (cleanPhone.startsWith("91") && cleanPhone.length === 12)) {
      sendOrderSMS({
        phone: orderData.customer_phone,
        orderToken: order.order_token,
        restaurantName: restaurantName || 'Restaurant',
        totalAmount: total_amount,
        tableNumber: orderData.table_number,
      }).catch((err) => {
        console.error('Failed to send WhatsApp notification:', err);
        // Don't throw - WhatsApp failure shouldn't fail the order
      });
    }

    return order;
  }

  throw new Error('Failed to generate unique order token after multiple attempts');
}

// Send WhatsApp notification for order (via Supabase Edge Function)
async function sendOrderSMS(data: {
  phone: string;
  orderToken: string;
  restaurantName: string;
  totalAmount: number;
  tableNumber: number;
}): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke('send-order-sms', {
      body: data,
    });

    if (error) {
      console.error('WhatsApp Edge Function error:', error);
    }
  } catch (err) {
    console.error('Failed to call WhatsApp Edge Function:', err);
  }
}

// Get orders for restaurant (auth required)
export async function getOrders(
  restaurantId: string,
  status?: string
): Promise<OrderWithItems[]> {
  let query = supabase
    .from('orders')
    .select(`
      *,
      order_items (*)
    `)
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data as OrderWithItems[];
}

// Update order status (auth required)
export async function updateOrderStatus(
  orderId: string,
  status: 'pending' | 'confirmed' | 'preparing' | 'completed' | 'cancelled'
): Promise<Order> {
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Add items to existing order (auth required — admin adds items to unpaid orders)
export async function addItemsToOrder(
  orderId: string,
  items: Array<{ product_id: string; product_name: string; product_price: number; quantity: number }>
): Promise<OrderWithItems> {
  // Insert the new order items
  const newItems = items.map((item) => ({
    order_id: orderId,
    product_id: item.product_id,
    product_name: item.product_name,
    product_price: item.product_price,
    quantity: item.quantity,
    subtotal: item.product_price * item.quantity,
  }));

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(newItems);

  if (itemsError) throw itemsError;

  // Recalculate total from all order items
  const { data: allItems, error: fetchError } = await supabase
    .from('order_items')
    .select('subtotal')
    .eq('order_id', orderId);

  if (fetchError) throw fetchError;

  const newTotal = (allItems || []).reduce((sum, item) => sum + Number(item.subtotal), 0);

  // Update order total
  const { error: updateError } = await supabase
    .from('orders')
    .update({ total_amount: newTotal })
    .eq('id', orderId);

  if (updateError) throw updateError;

  // Return updated order with items
  const { data: updatedOrder, error: orderError } = await supabase
    .from('orders')
    .select(`*, order_items (*)`)
    .eq('id', orderId)
    .single();

  if (orderError) throw orderError;
  return updatedOrder as OrderWithItems;
}

// Update payment status (auth required)
export async function updatePaymentStatus(
  orderId: string,
  payment_status: 'pending' | 'paid'
): Promise<Order> {
  const { data, error } = await supabase
    .from('orders')
    .update({ payment_status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Subscribe to real-time order updates
export function subscribeToOrders(
  restaurantId: string,
  onInsert: (order: Order) => void,
  onUpdate?: (order: Order) => void
) {
  const channel = supabase
    .channel(`orders-${restaurantId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'orders',
        filter: `restaurant_id=eq.${restaurantId}`,
      },
      (payload) => {
        onInsert(payload.new as Order);
      }
    );

  if (onUpdate) {
    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `restaurant_id=eq.${restaurantId}`,
      },
      (payload) => {
        onUpdate(payload.new as Order);
      }
    );
  }

  channel.subscribe();

  return channel;
}

// ============================================
// ANALYTICS API (Growth/Scale Plan Feature)
// ============================================

// Record a QR scan (public, no auth required — fire-and-forget)
export async function recordQrScan(restaurantId: string): Promise<void> {
  await supabase
    .from('qr_scans')
    .insert({ restaurant_id: restaurantId });
  // Silently ignore errors — scan tracking should never block the menu
}

// Analytics data types
export interface AnalyticsData {
  orders: OrderWithItems[];
  qrScans: { scanned_at: string }[];
}

// Get analytics data for a restaurant (auth required)
export async function getAnalyticsData(
  restaurantId: string,
  fromDate?: string
): Promise<AnalyticsData> {
  // Build queries
  let ordersQuery = supabase
    .from('orders')
    .select(`*, order_items (*)`)
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false });

  let scansQuery = supabase
    .from('qr_scans')
    .select('scanned_at')
    .eq('restaurant_id', restaurantId)
    .order('scanned_at', { ascending: false });

  // Apply date filter if provided
  if (fromDate) {
    ordersQuery = ordersQuery.gte('created_at', fromDate);
    scansQuery = scansQuery.gte('scanned_at', fromDate);
  }

  const [ordersRes, scansRes] = await Promise.all([ordersQuery, scansQuery]);

  if (ordersRes.error) throw ordersRes.error;
  if (scansRes.error) throw scansRes.error;

  return {
    orders: (ordersRes.data || []) as OrderWithItems[],
    qrScans: scansRes.data || [],
  };
}

// Admin API
export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  is_admin: boolean;
  created_at: string;
}

export async function getAllRestaurants(): Promise<Restaurant[]> {
  const { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getAllProfiles(): Promise<UserProfile[]> {
  const { data, error } = await (supabase as any)
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as UserProfile[];
}

export async function updateRestaurantSubscription(
  restaurantId: string,
  planType: string,
  planEndDate: string | null,
  lastPaymentAmount: number | null
): Promise<Restaurant> {
  const { data, error } = await supabase
    .from('restaurants')
    .update({
      plan_type: planType,
      plan_end_date: planEndDate,
      last_payment_amount: lastPaymentAmount,
      plan_start_date: new Date().toISOString()
    })
    .eq('id', restaurantId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Calls the secure SECURITY DEFINER database function `admin_create_user`
 * to create a new user profile directly in the auth schema with encrypted password
 * and registers their matching identity so they can log in.
 *
 * @param email - The login email for the new user profile
 * @param password - The raw password (which will be hashed using bcrypt in PostgreSQL)
 * @param fullName - The full name / display name of the new owner
 * @returns The UUID of the newly spawned user
 */
export async function adminCreateUser(
  email: string,
  password: string,
  fullName: string
): Promise<string> {
  const { data, error } = await (supabase as any).rpc('admin_create_user', {
    new_email: email,
    new_password: password,
    new_full_name: fullName
  });
  if (error) throw error;
  return data as string;
}

/**
 * Calls the secure SECURITY DEFINER database function `admin_update_user`
 * to update the email, metadata, or password of an existing user account.
 * Since this runs with elevated database privileges, it performs security checks
 * to verify the caller is a master administrator.
 *
 * @param userId - The UUID of the user account to update
 * @param email - The new email address (or current email address if unchanged)
 * @param password - Optional new password string. If omitted, the password remains unchanged.
 * @param fullName - Optional new full name. If omitted, metadata remains unchanged.
 * @returns boolean indicating success status of the operation
 */
export async function adminUpdateUser(
  userId: string,
  email: string,
  password?: string | null,
  fullName?: string | null
): Promise<boolean> {
  const { data, error } = await (supabase as any).rpc('admin_update_user', {
    target_user_id: userId,
    new_email: email,
    new_password: password || null,
    new_full_name: fullName || null
  });
  if (error) throw error;
  return data as boolean;
}

/**
 * Updates the ownership reference `owner_id` of a specific restaurant in the database.
 * This is used to transfer a menu from one owner to another.
 *
 * @param restaurantId - The UUID of the restaurant to transfer
 * @param ownerId - The UUID of the new owner account
 * @returns The updated Restaurant record
 */
export async function updateRestaurantOwner(
  restaurantId: string,
  ownerId: string
): Promise<Restaurant> {
  const { data, error } = await supabase
    .from('restaurants')
    .update({ owner_id: ownerId })
    .eq('id', restaurantId)
    .select()
    .single();
  if (error) throw error;
  return data;
}


