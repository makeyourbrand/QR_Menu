import { supabase, type Restaurant, type Category, type Product, type Order, type OrderItem } from './supabase';
import {
  isOffline,
  getLocalRestaurant,
  saveLocalRestaurant,
  getLocalCategories,
  saveLocalCategories,
  getLocalProducts,
  saveLocalProducts,
  getLocalOrders,
  saveLocalOrders,
  addToSyncQueue,
} from './offline-db';

// Export supabase client for direct access when needed
export { supabase };
import { fillFromLibrary, guestApplyOffer, isUltraRestaurant, loadMyOutlets, notifyChange } from './ultra';

// Auth helpers
export async function getCurrentUser() {
  if (isOffline()) {
    const isLocal = localStorage.getItem("is_local_mode") === "true";
    if (isLocal) {
      return {
        id: "local-user-id",
        email: "offline@local.com",
        user_metadata: { full_name: "Local Owner" },
      } as any;
    }
    // Fallback to reading cached user details if previously logged in online
    const userStr = localStorage.getItem("offline_user");
    return userStr ? JSON.parse(userStr) : null;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    localStorage.setItem("offline_user", JSON.stringify(user));
  }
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
  if (data?.user) {
    localStorage.setItem("offline_user", JSON.stringify(data.user));
  }
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  localStorage.removeItem("offline_user");
}

// Restaurant API
export async function getMyRestaurants(): Promise<Restaurant[]> {
  if (isOffline()) {
    const rest = getLocalRestaurant();
    return rest ? [rest] : [];
  }

  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');

  // Owned outlets + outlets where this user is staff; the active outlet comes first,
  // so every page that reads restaurants[0] works on the outlet picked in the switcher.
  const data = await loadMyOutlets(user.id);

  if (data && data.length > 0) {
    saveLocalRestaurant(data[0]);
  }
  return data;
}

export async function getRestaurant(id: string): Promise<Restaurant> {
  if (isOffline()) {
    const rest = getLocalRestaurant();
    if (rest) return rest;
    throw new Error('Offline restaurant profile not found');
  }

  const { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) throw error;
  saveLocalRestaurant(data);
  return data;
}

export async function createRestaurant(restaurantData: { name: string; logo_url?: string; cover_image_url?: string }): Promise<Restaurant> {
  if (isOffline()) {
    const newRest: Restaurant = {
      id: "local-restaurant-id",
      owner_id: "local-user-id",
      name: restaurantData.name,
      logo_url: restaurantData.logo_url || null,
      cover_image_url: restaurantData.cover_image_url || null,
      banner_url: null,
      instagram_url: null,
      facebook_url: null,
      plan_type: "standard",
      plan_start_date: new Date().toISOString(),
      plan_end_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      razorpay_payment_id: null,
      last_payment_amount: null,
      theme_preset: "default",
      custom_primary_color: null,
      custom_secondary_color: null,
      custom_accent_color: null,
      custom_background_color: null,
      use_custom_theme: false,
      qr_tables: [1],
      qr_fg_color: '#000000',
      qr_bg_color: '#FFFFFF',
      qr_use_custom: false,
      qr_selected_preset: 'black',
      qr_include_logo: false,
      qr_size: 256,
      created_at: new Date().toISOString(),
    };
    saveLocalRestaurant(newRest);
    addToSyncQueue('upsert_restaurant', newRest);
    return newRest;
  }

  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');
  
  // Plan fields are never written from the browser (a DB trigger resets them).
  // The free first month is granted server-side, once per account.
  const { data, error } = await supabase
    .from('restaurants')
    .insert({ 
      ...restaurantData, 
      owner_id: user.id,
    })
    .select()
    .single();
  
  if (error) throw error;
  const withTrial = await startFreeTrial(data.id).catch((trialError) => {
    // Already used on this account (e.g. a second restaurant): the owner
    // picks a paid plan instead.
    console.warn('Free trial not started:', trialError?.message ?? trialError);
    return null;
  });
  const result = withTrial ?? data;
  saveLocalRestaurant(result);
  return result;
}

/**
 * Starts the one-time free first month for a restaurant the signed-in owner
 * just created. Runs in the database (SECURITY DEFINER `start_free_trial`),
 * which allows it once per owner account and only for a restaurant without a
 * plan. Throws if the trial was already used.
 */
export async function startFreeTrial(restaurantId: string): Promise<Restaurant> {
  const { data, error } = await (supabase as any).rpc('start_free_trial', {
    p_restaurant_id: restaurantId,
  });
  if (error) throw error;
  return data as Restaurant;
}

export async function updateRestaurant(id: string, updates: Partial<Restaurant>): Promise<Restaurant> {
  if (isOffline()) {
    const rest = getLocalRestaurant();
    if (!rest) throw new Error('Offline restaurant not found');
    const updated = { ...rest, ...updates };
    saveLocalRestaurant(updated);
    addToSyncQueue('upsert_restaurant', updated);
    return updated;
  }

  const { data, error } = await supabase
    .from('restaurants')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  saveLocalRestaurant(data);
  return data;
}

// Category API
export async function getCategories(restaurantId: string): Promise<Category[]> {
  if (isOffline()) {
    return getLocalCategories();
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('order_index');
  
  if (error) throw error;
  saveLocalCategories(data || []);
  return data;
}

export async function createCategory(restaurantId: string, categoryData: { name: string; order_index?: number }): Promise<Category> {
  if (isOffline()) {
    const newCategory: Category = {
      id: self.crypto.randomUUID(),
      restaurant_id: restaurantId,
      name: categoryData.name,
      order_index: categoryData.order_index ?? 0,
    };
    const list = getLocalCategories();
    list.push(newCategory);
    saveLocalCategories(list);
    addToSyncQueue('create_category', newCategory);
    return newCategory;
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({ ...categoryData, restaurant_id: restaurantId })
    .select()
    .single();
  
  if (error) throw error;
  
  // Refresh local cache
  const current = getLocalCategories();
  current.push(data);
  saveLocalCategories(current);
  
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  if (isOffline()) {
    const list = getLocalCategories().filter(c => c.id !== id);
    saveLocalCategories(list);
    
    // Also filter products belonging to this category
    const products = getLocalProducts().filter(p => p.category_id !== id);
    saveLocalProducts(products);

    addToSyncQueue('delete_category', { id });
    return;
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);
  
  if (error) throw error;

  // Refresh local cache
  const list = getLocalCategories().filter(c => c.id !== id);
  saveLocalCategories(list);
}

// Product API
export async function getProducts(restaurantId: string): Promise<Product[]> {
  if (isOffline()) {
    return getLocalProducts()
      .filter(p => !p.deleted_at)
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .is('deleted_at', null)
    .order('order_index', { ascending: true });
  
  if (error) throw error;

  // Merge: keep any soft-deleted products that exist in the local cache
  const localItems = getLocalProducts();
  const deletedLocalItems = localItems.filter(p => !!p.deleted_at);
  saveLocalProducts([...(data || []), ...deletedLocalItems]);
  return data;
}

export async function createProduct(restaurantId: string, productData: {
  category_id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string | null;
  is_veg?: boolean;
  is_recommended?: boolean;
  counter_only?: boolean;
}): Promise<Product> {
  if (isOffline()) {
    const newProduct: Product = {
      id: self.crypto.randomUUID(),
      restaurant_id: restaurantId,
      category_id: productData.category_id,
      name: productData.name,
      description: productData.description || '',
      price: productData.price,
      image_url: productData.image_url || null,
      is_available: true,
      is_veg: productData.is_veg ?? true,
      is_recommended: productData.is_recommended ?? false,
      order_index: 0,
      deleted_at: null,
      created_at: new Date().toISOString(),
    };
    const list = getLocalProducts();
    list.unshift(newProduct); // Add to top since sorted by created_at desc
    saveLocalProducts(list);
    addToSyncQueue('create_product', newProduct);
    return newProduct;
  }

  // No photo? Start with a sample from the shared photo library (owner can replace it).
  const [withPhoto] = await fillFromLibrary([{ ...productData }]);

  const { data, error } = await supabase
    .from('products')
    .insert({ ...withPhoto, restaurant_id: restaurantId } as any)
    .select()
    .single();
  
  if (error) throw error;

  // Update local cache
  const current = getLocalProducts();
  current.unshift(data);
  saveLocalProducts(current);

  return data;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  if (isOffline()) {
    const list = getLocalProducts();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Product not found offline');
    const updated = { ...list[index], ...updates };
    list[index] = updated;
    saveLocalProducts(list);
    addToSyncQueue('update_product', { id, updates });
    return updated;
  }

  // A photo the owner picks replaces the library sample.
  if ('image_url' in updates && !('image_from_library' in (updates as any))) {
    (updates as any).image_from_library = false;
  }

  let { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  // Database without the photo-library column yet: save without it.
  if (error && /image_from_library/.test(error.message || '')) {
    delete (updates as any).image_from_library;
    ({ data, error } = await supabase.from('products').update(updates).eq('id', id).select().single());
  }

  if (error) throw error;

  // Update local cache
  const list = getLocalProducts().map(p => p.id === id ? data! : p);
  saveLocalProducts(list);

  return data!;
}

export async function toggleProductAvailability(id: string): Promise<Product> {
  if (isOffline()) {
    const list = getLocalProducts();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Product not found offline');
    const updated = { ...list[index], is_available: !list[index].is_available };
    list[index] = updated;
    saveLocalProducts(list);
    addToSyncQueue('update_product', { id, updates: { is_available: updated.is_available } });
    return updated;
  }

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

  // Update local cache
  const list = getLocalProducts().map(p => p.id === id ? data : p);
  saveLocalProducts(list);

  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  if (isOffline()) {
    const list = getLocalProducts().map(p => p.id === id ? { ...p, deleted_at: new Date().toISOString() } : p);
    saveLocalProducts(list);
    addToSyncQueue('update_product', { id, updates: { deleted_at: new Date().toISOString() } });
    return;
  }

  const { error } = await supabase
    .from('products')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);
  
  if (error) throw error;

  // Update local cache
  const list = getLocalProducts().map(p => p.id === id ? { ...p, deleted_at: new Date().toISOString() } : p);
  saveLocalProducts(list);
}

export async function getDeletedProducts(restaurantId: string): Promise<Product[]> {
  if (isOffline()) {
    return getLocalProducts()
      .filter(p => !!p.deleted_at)
      .sort((a, b) => new Date(b.deleted_at!).getTime() - new Date(a.deleted_at!).getTime());
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function restoreProduct(id: string): Promise<Product> {
  return updateProduct(id, { deleted_at: null });
}

export async function hardDeleteProduct(id: string): Promise<void> {
  if (isOffline()) {
    const list = getLocalProducts().filter(p => p.id !== id);
    saveLocalProducts(list);
    addToSyncQueue('delete_product', { id });
    return;
  }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);

  if (error) throw error;

  const list = getLocalProducts().filter(p => p.id !== id);
  saveLocalProducts(list);
}

export async function cleanupOldDeletedProducts(restaurantId: string): Promise<void> {
  if (isOffline()) return;
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  await supabase
    .from('products')
    .delete()
    .eq('restaurant_id', restaurantId)
    .lt('deleted_at', threeDaysAgo);
}

// Public Menu API (no auth required)
export async function getPublicMenu(restaurantId: string): Promise<{
  restaurant: Restaurant;
  categories: Category[];
  products: Product[];
}> {
  if (isOffline()) {
    const rest = getLocalRestaurant();
    if (!rest || rest.id !== restaurantId) {
      throw new Error("Local menu not loaded. Please connect online to download your menu structure.");
    }
    return hideCounterItems({
      restaurant: rest,
      categories: getLocalCategories(),
      products: getLocalProducts()
        .filter(p => p.is_available && !p.deleted_at)
        .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)),
    });
  }

  const [restaurantRes, categoriesRes, productsRes] = await Promise.all([
    supabase.from('restaurants').select('*').eq('id', restaurantId).single(),
    supabase.from('categories').select('*').eq('restaurant_id', restaurantId).order('order_index'),
    supabase.from('products')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .eq('is_available', true)
      .is('deleted_at', null)
      .order('order_index', { ascending: true }),
  ]);
  
  if (restaurantRes.error) throw restaurantRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (productsRes.error) throw productsRes.error;
  
  return hideCounterItems({
    restaurant: restaurantRes.data,
    categories: categoriesRes.data || [],
    products: productsRes.data || [],
  });
}

/** Counter-only items (cigarettes, gum, lighters…) are billed by staff and never shown to guests.
 *  A category that holds only counter items is hidden too. */
function hideCounterItems<T extends { categories: Category[]; products: Product[] }>(menu: T): T {
  const isCounter = (p: Product) => !!(p as any).counter_only;
  if (!menu.products.some(isCounter)) return menu;
  const visible = menu.products.filter((p) => !isCounter(p));
  const onlyCounter = new Set(
    menu.categories
      .filter((c) => menu.products.some((p) => p.category_id === c.id) && !visible.some((p) => p.category_id === c.id))
      .map((c) => c.id),
  );
  return { ...menu, products: visible, categories: menu.categories.filter((c) => !onlyCounter.has(c.id)) };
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
    /** QR menu: seconds the guest can still add items before the kitchen sees the ticket. */
    add_window_seconds?: number;
  },
  restaurantName?: string // Optional, for SMS
): Promise<Order> {
  // Calculate total
  let total_amount = orderData.items.reduce(
    (sum, item) => sum + item.product_price * item.quantity,
    0
  );
  if (orderData.order_type === 'takeaway') {
    total_amount += 20;
  }

  // Handle Offline creation
  if (isOffline()) {
    const orderId = self.crypto.randomUUID();
    const order_token = generateOrderToken();
    
    const newOrder: Order = {
      id: orderId,
      restaurant_id: restaurantId,
      order_token,
      table_number: orderData.table_number,
      customer_phone: orderData.customer_phone,
      status: orderData.status || 'confirmed',
      payment_mode: 'cash',
      payment_status: orderData.payment_status || 'pending',
      total_amount,
      customer_notes: orderData.customer_notes || null,
      order_type: orderData.order_type || 'dine_in',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const orderItems: OrderItem[] = orderData.items.map((item) => ({
      id: self.crypto.randomUUID(),
      order_id: orderId,
      product_id: item.product_id,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
      subtotal: item.product_price * item.quantity,
    }));

    const completeOrder: OrderWithItems = {
      ...newOrder,
      order_items: orderItems,
    };

    // Update Cache
    const currentOrders = getLocalOrders();
    currentOrders.unshift(completeOrder); // Store newest first
    saveLocalOrders(currentOrders);

    // Queue sync action
    addToSyncQueue('create_order', { order: newOrder, items: orderItems });

    return newOrder;
  }

  let retries = 0;
  const maxRetries = 5;

  while (retries < maxRetries) {
    const orderId = self.crypto.randomUUID();
    let order_token = generateOrderToken();

    const confirmAt = orderData.add_window_seconds
      ? new Date(Date.now() + orderData.add_window_seconds * 1000).toISOString()
      : null;
    // Try to create the order without calling .select() to bypass RLS SELECT policies
    const insertOrder = (withWindow: boolean) => supabase
      .from('orders')
      .insert({
        ...(withWindow && confirmAt ? { confirm_at: confirmAt } : {}),
        id: orderId,
        restaurant_id: restaurantId,
        order_token,
        table_number: orderData.table_number,
        customer_phone: orderData.customer_phone,
        total_amount,
        customer_notes: orderData.customer_notes || null,
        order_type: orderData.order_type || 'dine_in',
        payment_mode: 'cash',
        status: orderData.status || 'confirmed',
        payment_status: orderData.payment_status || 'pending',
      });
    let windowOn = !!confirmAt;
    let { error: orderError } = await insertOrder(windowOn);
    // Database not updated yet (no confirm_at column): place the order the old way.
    if (orderError && windowOn && /confirm_at/.test(orderError.message || '')) {
      windowOn = false;
      ({ error: orderError } = await insertOrder(false));
    }

    if (orderError) {
      if (orderError.code === '23505') {
        retries++;
        continue;
      }
      throw orderError;
    }

    // Create order items
    const orderItems = orderData.items.map((item) => ({
      order_id: orderId,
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

    // Ultra Pro: apply the guest's offer (welcome / birthday / campaign) and alert the owner.
    let discount: { pct?: number; discount?: number; total?: number; kind?: string } = {};
    if (await isUltraRestaurant(restaurantId)) {
      if (orderData.customer_phone) {
        discount = await guestApplyOffer(orderId);
        if (discount.total !== undefined) total_amount = Number(discount.total);
      }
      supabase.functions
        .invoke('owner-whatsapp', { body: { action: 'order', order_id: orderId } })
        .catch((err) => console.error('Owner alert failed:', err));
    }

    // QR orders with the add-more window: the server waits for the window, then sends the bill.
    if (windowOn) {
      supabase.functions.invoke('guest-order', { body: { action: 'placed', order_id: orderId } }).catch(() => {});
    }
    // Send WhatsApp notification if a valid phone number is provided.
    // With an add-more window the bill goes out once, after the window closes (sendOrderBill).
    const cleanPhone = (orderData.customer_phone || '').replace(/\D/g, "");
    if (!windowOn && cleanPhone.length === 10 || (cleanPhone.startsWith("91") && cleanPhone.length === 12)) {
      sendOrderSMS({
        phone: orderData.customer_phone,
        orderToken: order_token,
        restaurantName: restaurantName || 'Restaurant',
        totalAmount: total_amount,
        tableNumber: orderData.table_number,
      }).catch((err) => {
        console.error('Failed to send WhatsApp notification:', err);
      });
    }

    // Construct the order object to return
    const constructedOrder: Order = {
      id: orderId,
      restaurant_id: restaurantId,
      order_token,
      table_number: orderData.table_number,
      customer_phone: orderData.customer_phone,
      status: orderData.status || 'confirmed',
      payment_mode: 'cash',
      payment_status: orderData.payment_status || 'pending',
      total_amount,
      customer_notes: orderData.customer_notes || null,
      order_type: orderData.order_type || 'dine_in',
      confirm_at: windowOn ? confirmAt : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...(discount.pct ? { discount_pct: discount.pct, discount_amount: discount.discount } : {}),
    } as Order;

    // Cache the newly created order
    const fullOrder: OrderWithItems = {
      ...constructedOrder,
      order_items: orderItems.map((item, idx) => ({ ...item, id: `temp-${idx}` })) as any, // fallback ID
    };
    const cached = getLocalOrders();
    cached.unshift(fullOrder);
    saveLocalOrders(cached);
    notifyChange('orders', restaurantId);
    notifyChange('stock', restaurantId);

    return constructedOrder;
  }

  throw new Error('Failed to generate unique order token after multiple attempts');
}

// ---- QR menu: add-more window and after-order details ----

/** Add items to an order while its 30-second window is open. Prices come from the menu on the server. */
export async function addItemsToGuestOrder(
  orderId: string,
  items: Array<{ product_id: string; quantity: number }>,
): Promise<{ ok: boolean; total?: number; error?: string }> {
  const { data, error } = await (supabase as any).rpc('guest_order_add_items', { p_order: orderId, p_items: items });
  if (error) return { ok: false, error: error.message };
  return data as { ok: boolean; total?: number; error?: string };
}

/** Guest tapped "Send to kitchen now". */
export async function confirmGuestOrder(orderId: string): Promise<void> {
  await (supabase as any).rpc('guest_order_confirm', { p_order: orderId });
}

/** Name, WhatsApp number and birthday after the order. All optional. */
export async function saveGuestOrderDetails(
  orderId: string,
  d: { name?: string; phone?: string; dob?: string; optIn?: boolean },
): Promise<{ ok: boolean; total?: number; discount_pct?: number; discount?: number; welcome_pct?: number; valid_from?: string; error?: string }> {
  const { data, error } = await (supabase as any).rpc('guest_order_details', {
    p_order: orderId,
    p_name: d.name || null,
    p_phone: d.phone || null,
    p_dob: d.dob || null,
    p_opt_in: !!d.optIn,
  });
  if (error) return { ok: false, error: error.message };
  return data;
}

/** The bill (and a new guest's welcome code) on WhatsApp, once the order is final. The server checks everything. */
export async function finalizeGuestOrder(orderId: string): Promise<void> {
  await supabase.functions.invoke('guest-order', { body: { action: 'finalize', order_id: orderId } }).catch(() => {});
}

/** Birthday / welcome / campaign claim code typed at checkout. */
export async function redeemOfferCode(orderId: string, code: string): Promise<{ ok: boolean; pct?: number; discount?: number; total?: number; error?: string; valid_from?: string }> {
  const { data, error } = await (supabase as any).rpc('guest_redeem_code', { p_order: orderId, p_code: code });
  if (error) return { ok: false, error: /guest_redeem_code/.test(error.message) ? 'unavailable' : 'network' };
  return data;
}

/** Can guests pay online at this restaurant? */
export async function guestPaymentAvailable(restaurantId: string): Promise<boolean> {
  const { data, error } = await (supabase as any).rpc('guest_payment_available', { p_restaurant: restaurantId });
  return !error && data === true;
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

async function guestOrderCall<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('guest-order', { body });
  if (error) {
    let msg = 'Something went wrong. Please try again or pay at the counter.';
    const ctx = (error as any).context;
    if (ctx instanceof Response) {
      try { msg = (await ctx.json())?.message || msg; } catch {}
    }
    throw new Error(msg);
  }
  return data as T;
}

/** Pay the final total online (Razorpay: UPI, cards, wallets). Resolves 'paid' or 'cancelled'. */
export async function payGuestOrder(orderId: string, guest: { name?: string; phone?: string }): Promise<'paid' | 'cancelled'> {
  if (!(await loadRazorpay())) throw new Error('Could not load the payment window. Check your internet.');
  const p = await guestOrderCall<{ key_id: string; razorpay_order_id: string; amount: number; currency: string; name: string; token: string }>({ action: 'pay_create', order_id: orderId });
  const result = await new Promise<{ ok: boolean; r?: any }>((resolve) => {
    const rz = new (window as any).Razorpay({
      key: p.key_id,
      order_id: p.razorpay_order_id,
      amount: p.amount,
      currency: p.currency,
      name: p.name,
      description: `Order #${p.token}`,
      prefill: { name: guest.name || '', contact: guest.phone ? `+91${guest.phone}` : '' },
      handler: (r: any) => resolve({ ok: true, r }),
      modal: { ondismiss: () => resolve({ ok: false }) },
      theme: { color: '#2f5d3a' },
    });
    rz.on('payment.failed', () => {});
    rz.open();
  });
  if (!result.ok) return 'cancelled';
  await guestOrderCall({ action: 'pay_verify', order_id: orderId, ...result.r });
  return 'paid';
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
  if (isOffline()) {
    const local = getLocalOrders();
    if (status && status !== 'all') {
      return local.filter(o => o.status === status);
    }
    return local;
  }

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
  saveLocalOrders(data as OrderWithItems[]);
  return data as OrderWithItems[];
}

// Update order status (auth required)
export async function updateOrderStatus(
  orderId: string,
  status: 'pending' | 'confirmed' | 'preparing' | 'completed' | 'cancelled'
): Promise<Order> {
  if (isOffline()) {
    const list = getLocalOrders();
    const index = list.findIndex(o => o.id === orderId);
    if (index === -1) throw new Error('Order not found offline');
    const updated = { ...list[index], status };
    list[index] = updated;
    saveLocalOrders(list);
    addToSyncQueue('update_order_status', { id: orderId, status });
    notifyChange('orders', updated.restaurant_id);
    return updated;
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  
  // Update local cache
  const list = getLocalOrders().map(o => o.id === orderId ? { ...o, status } : o);
  saveLocalOrders(list);
  notifyChange('orders', data.restaurant_id);
  notifyChange('stock', data.restaurant_id);

  return data;
}

// Add items to existing order (auth required — admin adds items to unpaid orders)
export async function addItemsToOrder(
  orderId: string,
  items: Array<{ product_id: string; product_name: string; product_price: number; quantity: number }>
): Promise<OrderWithItems> {
  if (isOffline()) {
    const list = getLocalOrders();
    const index = list.findIndex(o => o.id === orderId);
    if (index === -1) throw new Error('Order not found offline');
    const order = list[index];

    const newItems = items.map((item) => ({
      id: self.crypto.randomUUID(),
      order_id: orderId,
      product_id: item.product_id,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
      subtotal: item.product_price * item.quantity,
    }));

    const updatedItems = [...order.order_items, ...newItems];
    const newTotal = updatedItems.reduce((sum, item) => sum + Number(item.subtotal), 0);
    
    const updatedOrder: OrderWithItems = {
      ...order,
      total_amount: newTotal,
      order_items: updatedItems,
    };
    
    list[index] = updatedOrder;
    saveLocalOrders(list);

    // Queue sync actions
    addToSyncQueue('create_order', { order: updatedOrder, items: newItems }); // Or upsert logic inside sync handler

    notifyChange('orders', (updatedOrder as any).restaurant_id);
    return updatedOrder;
  }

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
  
  // Cache the updated list
  const list = getLocalOrders().map(o => o.id === orderId ? (updatedOrder as OrderWithItems) : o);
  saveLocalOrders(list);

  notifyChange('orders', (updatedOrder as any).restaurant_id);
  notifyChange('stock', (updatedOrder as any).restaurant_id);
  return updatedOrder as OrderWithItems;
}

// Update payment status (auth required)
export async function updatePaymentStatus(
  orderId: string,
  payment_status: 'pending' | 'paid'
): Promise<Order> {
  if (isOffline()) {
    const list = getLocalOrders();
    const index = list.findIndex(o => o.id === orderId);
    if (index === -1) throw new Error('Order not found offline');
    const updated = { ...list[index], payment_status };
    list[index] = updated;
    saveLocalOrders(list);
    addToSyncQueue('update_payment_status', { id: orderId, payment_status });
    return updated;
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ payment_status })
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw error;
  
  // Update cache
  const list = getLocalOrders().map(o => o.id === orderId ? { ...o, payment_status } : o);
  saveLocalOrders(list);

  return data;
}

// Subscribe to real-time order updates
export function subscribeToOrders(
  restaurantId: string,
  onInsert: (order: Order) => void,
  onUpdate?: (order: Order) => void
) {
  if (isOffline()) {
    // Return dummy subscription controller
    return {
      unsubscribe: () => {}
    } as any;
  }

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
  if (isOffline()) return; // QR scan recording can be safely skipped when offline
  
  await supabase
    .from('qr_scans')
    .insert({ restaurant_id: restaurantId });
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
  if (isOffline()) {
    let orders = getLocalOrders();
    if (fromDate) {
      const fromTime = new Date(fromDate).getTime();
      orders = orders.filter(o => new Date(o.created_at).getTime() >= fromTime);
    }
    return {
      orders,
      qrScans: [], // Empty offline
    };
  }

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
  // Server-side admin function: checks the admin flag and updates every outlet of that owner.
  const rpc = await (supabase as any).rpc('admin_set_plan', {
    p_restaurant: restaurantId,
    p_plan: planType,
    p_end: planEndDate,
    p_amount: lastPaymentAmount,
    p_all_outlets: true,
  });
  if (!rpc.error) {
    if (!rpc.data) throw new Error('No restaurant was updated. Please refresh and try again.');
    const { data } = await supabase.from('restaurants').select('*').eq('id', restaurantId).single();
    return data as Restaurant;
  }
  if (!/admin_set_plan/.test(rpc.error.message || '')) throw new Error(rpc.error.message);
  // Older database without the function: direct update.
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
 */
// ---- Admin: each restaurant's own Razorpay account and WhatsApp number (secrets are write-only)
export type Integrations = {
  payments: { key_id: string; enabled: boolean; secret_saved: boolean } | null;
  whatsapp: { display_number: string | null; enabled: boolean; config: any; api_key_saved: boolean; token_saved: boolean } | null;
};
export async function adminGetIntegrations(restaurantId: string): Promise<Integrations> {
  const { data, error } = await (supabase as any).rpc('admin_get_integrations', { p_restaurant: restaurantId });
  if (error) throw new Error(/admin_get_integrations/.test(error.message) ? 'Run the latest database update (SQL) first.' : error.message);
  return data;
}
export async function adminSetPaymentAccount(restaurantId: string, keyId: string, keySecret: string, enabled: boolean) {
  const { error } = await (supabase as any).rpc('admin_set_payment_account', { p_restaurant: restaurantId, p_key_id: keyId, p_key_secret: keySecret, p_enabled: enabled });
  if (error) throw new Error(error.message);
}
export async function adminSetWaSender(restaurantId: string, display: string, config: any | null, enabled: boolean) {
  const { error } = await (supabase as any).rpc('admin_set_wa_sender', { p_restaurant: restaurantId, p_display: display, p_config: config, p_enabled: enabled });
  if (error) throw new Error(error.message);
}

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

/** Units of each dish sold in the last 30 days (for "Most ordered"). Empty if unavailable. */
export async function getProductOrderCounts(restaurantId: string): Promise<Record<string, number>> {
  if (isOffline()) return {};
  const { data, error } = await (supabase as any).rpc('product_order_counts', { p_restaurant_id: restaurantId });
  if (error || !Array.isArray(data)) return {};
  const out: Record<string, number> = {};
  for (const row of data as { product_id: string; qty: number }[]) out[row.product_id] = Number(row.qty) || 0;
  return out;
}
