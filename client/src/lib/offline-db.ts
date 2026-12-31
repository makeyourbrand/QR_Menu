import { supabase, type Restaurant, type Category, type Product, type Order, type OrderItem } from './supabase';
import type { OrderWithItems } from './api';

// In-memory mapping of local-image:// URLs to browser Blob URLs
export const localImageMap = new Map<string, string>();

// Sync Queue Item interface
export interface SyncQueueItem {
  id: string;
  action:
    | 'upsert_restaurant'
    | 'create_category'
    | 'delete_category'
    | 'create_product'
    | 'update_product'
    | 'delete_product'
    | 'create_order'
    | 'update_order_status'
    | 'update_payment_status';
  payload: any;
  createdAt: string;
}

// -------------------------------------------------------------
// NETWORK DETECTION & SIMULATION
// -------------------------------------------------------------

// "Simulate offline" lasts only until the page is reloaded or closed. It used to be kept
// for good, so an owner who switched it on once kept seeing an old saved copy of their
// restaurant (old plan, old menu) and reloading never fixed it.
try {
  localStorage.removeItem('simulate_offline');
} catch {}

export function isOffline(): boolean {
  const isLocal = localStorage.getItem("is_local_mode") === "true";
  return isLocal || getOfflineSimulation() || !navigator.onLine;
}

export function setOfflineSimulation(simulate: boolean) {
  try {
    if (simulate) sessionStorage.setItem('simulate_offline', 'true');
    else sessionStorage.removeItem('simulate_offline');
  } catch {}
  // Dispatch custom event to notify listeners
  window.dispatchEvent(new Event('connection-status-change'));
}

export function getOfflineSimulation(): boolean {
  try {
    return sessionStorage.getItem('simulate_offline') === 'true';
  } catch {
    return false;
  }
}

// -------------------------------------------------------------
// INDEXEDDB FOR BINARY IMAGE STORAGE
// -------------------------------------------------------------

const DB_NAME = 'qrmenu_offline_assets';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function saveLocalImage(id: string, blob: Blob): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(blob, id);
      request.onsuccess = () => {
        // Create matching blob url in memory
        const blobUrl = URL.createObjectURL(blob);
        localImageMap.set(`local-image://${id}`, blobUrl);
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to save image in IndexedDB:', err);
  }
}

export async function getLocalImage(id: string): Promise<Blob | null> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to load image from IndexedDB:', err);
    return null;
  }
}

export async function deleteLocalImage(id: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);
      request.onsuccess = () => {
        const key = `local-image://${id}`;
        const blobUrl = localImageMap.get(key);
        if (blobUrl) {
          URL.revokeObjectURL(blobUrl);
          localImageMap.delete(key);
        }
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to delete image from IndexedDB:', err);
  }
}

// Initialize in-memory blob URLs for any local-image:// links stored in database cache
export async function initLocalImageMap() {
  const products = getLocalProducts();
  const restaurant = getLocalRestaurant();
  
  const scanForLocalUrls = async (url: string | null | undefined) => {
    if (url && url.startsWith('local-image://')) {
      const id = url.replace('local-image://', '');
      const blob = await getLocalImage(id);
      if (blob) {
        const blobUrl = URL.createObjectURL(blob);
        localImageMap.set(url, blobUrl);
      }
    }
  };

  if (restaurant) {
    await scanForLocalUrls(restaurant.logo_url);
    await scanForLocalUrls(restaurant.cover_image_url);
    await scanForLocalUrls(restaurant.banner_url);
  }

  for (const product of products) {
    await scanForLocalUrls(product.image_url);
  }
}

// -------------------------------------------------------------
// LOCALSTORAGE DATABASE COLLECTIONS
// -------------------------------------------------------------

export function getLocalRestaurant(): Restaurant | null {
  const data = localStorage.getItem('offline_restaurant');
  return data ? JSON.parse(data) : null;
}

export function saveLocalRestaurant(restaurant: Restaurant | null) {
  if (restaurant) {
    localStorage.setItem('offline_restaurant', JSON.stringify(restaurant));
  } else {
    localStorage.removeItem('offline_restaurant');
  }
}

export function getLocalCategories(): Category[] {
  const data = localStorage.getItem('offline_categories');
  return data ? JSON.parse(data) : [];
}

export function saveLocalCategories(categories: Category[]) {
  localStorage.setItem('offline_categories', JSON.stringify(categories));
}

export function getLocalProducts(): Product[] {
  const data = localStorage.getItem('offline_products');
  return data ? JSON.parse(data) : [];
}

export function saveLocalProducts(products: Product[]) {
  localStorage.setItem('offline_products', JSON.stringify(products));
}

export function getLocalOrders(): OrderWithItems[] {
  const data = localStorage.getItem('offline_orders');
  return data ? JSON.parse(data) : [];
}

export function saveLocalOrders(orders: OrderWithItems[]) {
  localStorage.setItem('offline_orders', JSON.stringify(orders));
}

// Cache everything when online
export function cacheOnlineData(
  restaurant: Restaurant | null,
  categories: Category[],
  products: Product[],
  orders: OrderWithItems[]
) {
  if (restaurant) saveLocalRestaurant(restaurant);
  saveLocalCategories(categories);
  saveLocalProducts(products);
  saveLocalOrders(orders);
  
  // Re-verify local image mappings (does not clear IndexedDB, just restores memory references)
  initLocalImageMap();
}

// -------------------------------------------------------------
// SYNC QUEUE MANAGEMENT
// -------------------------------------------------------------

export function getSyncQueue(): SyncQueueItem[] {
  const data = localStorage.getItem('offline_sync_queue');
  return data ? JSON.parse(data) : [];
}

export function saveSyncQueue(queue: SyncQueueItem[]) {
  localStorage.setItem('offline_sync_queue', JSON.stringify(queue));
  // Dispatch event for UI status badge updates
  window.dispatchEvent(new Event('sync-queue-change'));
}

export function addToSyncQueue(action: SyncQueueItem['action'], payload: any) {
  const queue = getSyncQueue();
  const newItem: SyncQueueItem = {
    id: self.crypto.randomUUID(),
    action,
    payload,
    createdAt: new Date().toISOString(),
  };
  queue.push(newItem);
  saveSyncQueue(queue);
}

export function clearSyncQueue() {
  saveSyncQueue([]);
}

// -------------------------------------------------------------
// SYNCHRONIZATION RUNNER
// -------------------------------------------------------------

// Utility helper to upload an offline image to Cloudinary during sync
async function uploadOfflineImageToCloud(localUrl: string, restaurantId: string): Promise<string> {
  const id = localUrl.replace('local-image://', '');
  const blob = await getLocalImage(id);
  if (!blob) throw new Error(`Blob not found for local image ID: ${id}`);

  // Create file wrapper
  const file = new File([blob], `product-${id}.jpg`, { type: 'image/jpeg' });
  
  // Dynamically import cloudinary upload function to avoid circular imports
  const { uploadProductImage } = await import('./cloudinary');
  const cloudUrl = await uploadProductImage(file, restaurantId);

  // Success: clean up IndexedDB
  await deleteLocalImage(id);

  return cloudUrl;
}

export async function syncOfflineData(
  onProgress?: (message: string) => void
): Promise<{ successCount: number; failCount: number }> {
  const queue = getSyncQueue();
  if (queue.length === 0) {
    return { successCount: 0, failCount: 0 };
  }

  onProgress?.(`Starting sync of ${queue.length} changes...`);
  
  let successCount = 0;
  let failCount = 0;
  const remainingQueue: SyncQueueItem[] = [];

  // Get active session
  const { data: { session } } = await supabase.auth.getSession();
  const currentUserId = session?.user?.id;
  
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    onProgress?.(`Syncing item ${i + 1}/${queue.length}: ${item.action}...`);

    try {
      switch (item.action) {
        case 'upsert_restaurant': {
          const restaurant: Restaurant = item.payload;
          
          // Replace owner_id with current authenticated user ID if it was in mock local mode
          if (restaurant.owner_id === 'local-user-id' && currentUserId) {
            restaurant.owner_id = currentUserId;
          }

          // If the restaurant ID was mock local-restaurant-id, we should let Supabase assign a new one,
          // or we can upsert. Let's see if we need to clean ID
          const isNewRestaurant = restaurant.id === 'local-restaurant-id';
          const syncId = isNewRestaurant ? self.crypto.randomUUID() : restaurant.id;
          restaurant.id = syncId;

          // Plan / payment fields are owned by the server (verified payments,
          // admin panel, one-time free trial) and a DB trigger rejects changes
          // from the browser, so never sync the offline copy of them.
          const {
            plan_type: _planType,
            plan_start_date: _planStart,
            plan_end_date: _planEnd,
            razorpay_payment_id: _paymentId,
            last_payment_amount: _lastAmount,
            ...syncableRestaurant
          } = restaurant;

          const { error } = await supabase
            .from('restaurants')
            .upsert({
              ...syncableRestaurant,
              created_at: new Date().toISOString()
            });

          if (error) throw error;

          if (isNewRestaurant) {
            // Same one-time free first month as online sign-up (no-op error if used).
            const { error: trialError } = await (supabase as any).rpc('start_free_trial', {
              p_restaurant_id: syncId,
            });
            if (trialError) console.warn('Free trial not started:', trialError.message);
          }
          
          // Update local cache restaurant ID
          const localRest = getLocalRestaurant();
          if (localRest && localRest.id === 'local-restaurant-id') {
            localRest.id = syncId;
            localRest.owner_id = currentUserId || 'local-user-id';
            saveLocalRestaurant(localRest);
            
            // Rewrite restaurant_id on categories, products, orders in queue
            queue.forEach(q => {
              if (q.payload && q.payload.restaurant_id === 'local-restaurant-id') {
                q.payload.restaurant_id = syncId;
              }
              if (q.payload && q.payload.order && q.payload.order.restaurant_id === 'local-restaurant-id') {
                q.payload.order.restaurant_id = syncId;
              }
            });
            // Update local categories, products, orders as well
            const categories = getLocalCategories().map(c => c.restaurant_id === 'local-restaurant-id' ? { ...c, restaurant_id: syncId } : c);
            saveLocalCategories(categories);
            const products = getLocalProducts().map(p => p.restaurant_id === 'local-restaurant-id' ? { ...p, restaurant_id: syncId } : p);
            saveLocalProducts(products);
            const orders = getLocalOrders().map(o => o.restaurant_id === 'local-restaurant-id' ? { ...o, restaurant_id: syncId } : o);
            saveLocalOrders(orders);
          }
          break;
        }

        case 'create_category': {
          const category: Category = item.payload;
          // Ensure correct restaurant ID
          const localRest = getLocalRestaurant();
          if (category.restaurant_id === 'local-restaurant-id' && localRest) {
            category.restaurant_id = localRest.id;
          }

          const { error } = await supabase
            .from('categories')
            .insert(category);
          if (error) throw error;
          break;
        }

        case 'delete_category': {
          const catId: string = item.payload.id;
          const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', catId);
          if (error) throw error;
          break;
        }

        case 'create_product': {
          const product: Product = item.payload;
          const localRest = getLocalRestaurant();
          if (product.restaurant_id === 'local-restaurant-id' && localRest) {
            product.restaurant_id = localRest.id;
          }

          // If there is an offline image, upload it to Cloudinary first
          if (product.image_url && product.image_url.startsWith('local-image://')) {
            onProgress?.(`Uploading offline image for product "${product.name}"...`);
            const cloudUrl = await uploadOfflineImageToCloud(product.image_url, product.restaurant_id);
            product.image_url = cloudUrl;

            // Update in local product cache
            const products = getLocalProducts().map(p => p.id === product.id ? { ...p, image_url: cloudUrl } : p);
            saveLocalProducts(products);
          }

          const { error } = await supabase
            .from('products')
            .insert(product);
          if (error) throw error;
          break;
        }

        case 'update_product': {
          const { id, updates } = item.payload;
          const localRest = getLocalRestaurant();
          const targetRestaurantId = localRest?.id || 'local-restaurant-id';

          // Upload offline image if it was modified offline
          if (updates.image_url && updates.image_url.startsWith('local-image://')) {
            onProgress?.(`Uploading new image for product updates...`);
            const cloudUrl = await uploadOfflineImageToCloud(updates.image_url, targetRestaurantId);
            updates.image_url = cloudUrl;

            // Update in local product cache
            const products = getLocalProducts().map(p => p.id === id ? { ...p, image_url: cloudUrl } : p);
            saveLocalProducts(products);
          }

          const { error } = await supabase
            .from('products')
            .update(updates)
            .eq('id', id);
          if (error) throw error;
          break;
        }

        case 'delete_product': {
          const prodId: string = item.payload.id;
          const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', prodId);
          if (error) throw error;
          
          // Clean up image from IndexedDB if it was an offline image
          await deleteLocalImage(prodId);
          break;
        }

        case 'create_order': {
          const { order, items: orderItems } = item.payload;
          const localRest = getLocalRestaurant();
          if (order.restaurant_id === 'local-restaurant-id' && localRest) {
            order.restaurant_id = localRest.id;
          }

          // Insert order
          const { error: orderError } = await supabase
            .from('orders')
            .insert(order);
          if (orderError) throw orderError;

          // Insert order items
          const { error: itemsError } = await supabase
            .from('order_items')
            .insert(orderItems);
          if (itemsError) throw itemsError;
          break;
        }

        case 'update_order_status': {
          const { id, status } = item.payload;
          const { error } = await supabase
            .from('orders')
            .update({ status })
            .eq('id', id);
          if (error) throw error;
          break;
        }

        case 'update_payment_status': {
          const { id, payment_status } = item.payload;
          const { error } = await supabase
            .from('orders')
            .update({ payment_status })
            .eq('id', id);
          if (error) throw error;
          break;
        }
      }
      
      successCount++;
    } catch (err: any) {
      console.error(`Failed to sync item ${item.id}:`, err);
      failCount++;
      // If network failure, we stop processing queue and retry later
      if (err.message?.includes('fetch') || err.message?.includes('network') || err.status === 0 || !navigator.onLine) {
        onProgress?.(`Sync paused due to connection issue: ${err.message || 'Network error'}`);
        // Keep this item and all subsequent items in the queue
        remainingQueue.push(...queue.slice(i));
        break;
      } else {
        // For constraint/logical database errors, log and proceed with other items
        onProgress?.(`Warning: Skipped item due to validation error: ${err.message || err.details}`);
      }
    }
  }

  saveSyncQueue(remainingQueue);
  onProgress?.(`Sync completed: ${successCount} synced, ${failCount} failed.`);
  return { successCount, failCount };
}
