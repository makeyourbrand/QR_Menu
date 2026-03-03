# Scalability Optimizations - Caching & Debouncing Guide

This document identifies areas in the codebase that would benefit from **caching** and **debouncing** to handle larger numbers of users and improve performance.

---

## Priority Legend

| Priority | Description |
|----------|-------------|
| 🔴 HIGH | Critical for scalability - implement first |
| 🟡 MEDIUM | Important for user experience |
| 🟢 LOW | Nice to have optimization |

---

## 1. Caching Recommendations

### 🔴 HIGH: Public Menu API Response

**File:** `client/src/pages/public-menu.tsx` (lines 60-77)

**Current Issue:**
```javascript
useEffect(() => {
  api.getPublicMenu(restaurantId).then(setData);
}, [restaurantId]);
```
Every QR scan triggers a fresh API call. High traffic restaurants could generate thousands of identical requests.

**Recommended Solution:**
```javascript
// Option A: Use React Query with staleTime
const { data } = useQuery({
  queryKey: ['public-menu', restaurantId],
  queryFn: () => api.getPublicMenu(restaurantId),
  staleTime: 5 * 60 * 1000, // 5 minutes
  cacheTime: 30 * 60 * 1000, // 30 minutes
});

// Option B: Add Supabase Edge Function with Redis/CDN caching
```

**Impact:** Could reduce database queries by 80-90% during peak hours.

---

### 🔴 HIGH: Restaurant Data in Layout/Sidebar

**File:** `client/src/components/layout.tsx`

**Current Issue:** Restaurant data is fetched on every dashboard page load.

**Recommended Solution:**
- Increase React Query `staleTime` for restaurant data to 10+ minutes
- Use cached restaurant data across dashboard pages

---

### 🟡 MEDIUM: Categories & Products in Dashboard

**Files:** 
- `client/src/pages/dashboard.tsx`
- `client/src/pages/menu-management.tsx`

**Current Issue:** Products and categories are refetched frequently.

**Recommended Solution:**
```javascript
// In queryClient.ts, configure longer staleTime for dashboard data
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes
    },
  },
});
```

---

### 🟡 MEDIUM: Orders List API

**File:** `client/src/pages/orders.tsx`

**Current Issue:** Orders are fetched on every status filter change.

**Recommended Solution:**
- Fetch all orders once, filter client-side
- Use real-time subscriptions for updates instead of refetching

---

### 🟢 LOW: Image URLs via Cloudinary

**File:** `client/src/lib/cloudinary.ts`

**Current Issue:** `getOptimizedImageUrl()` is called repeatedly for same images.

**Recommended Solution:**
```javascript
const imageUrlCache = new Map();

export function getOptimizedImageUrl(url, options) {
  const cacheKey = `${url}-${JSON.stringify(options)}`;
  if (imageUrlCache.has(cacheKey)) {
    return imageUrlCache.get(cacheKey);
  }
  const result = /* compute URL */;
  imageUrlCache.set(cacheKey, result);
  return result;
}
```

---

## 2. Debouncing Recommendations

### 🔴 HIGH: Menu Search Input

**File:** `client/src/pages/public-menu.tsx` (line 232-234)

**Current Issue:**
```jsx
<Input
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value)}
/>
```
Filtering happens on every keystroke, causing re-renders.

**Recommended Solution:**
```javascript
import { useDebouncedValue } from '@/hooks/use-debounced-value';

const [searchInput, setSearchInput] = useState('');
const debouncedSearch = useDebouncedValue(searchInput, 300);

// Use debouncedSearch for filtering
const filteredProducts = products.filter(p => 
  p.name.toLowerCase().includes(debouncedSearch.toLowerCase())
);
```

**Create hook:** `client/src/hooks/use-debounced-value.ts`
```typescript
import { useState, useEffect } from 'react';

export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

---

### 🟡 MEDIUM: Product Availability Toggle

**File:** `client/src/pages/dashboard.tsx`

**Current Issue:** Rapid toggling can send multiple API requests.

**Recommended Solution:**
```javascript
// Add disabled state during mutation
const toggleMutation = useMutation({
  mutationFn: api.toggleProductAvailability,
});

<Button 
  disabled={toggleMutation.isPending}
  onClick={() => toggleMutation.mutate(productId)}
/>
```

---

### 🟡 MEDIUM: Category/Product Form Submissions

**Files:** `client/src/pages/menu-management.tsx`

**Current Issue:** Double-click on submit can create duplicate entries.

**Recommended Solution:**
```javascript
// Disable button during submission
<Button disabled={createMutation.isPending}>
  {createMutation.isPending ? 'Adding...' : 'Add Item'}
</Button>
```

---

### 🟢 LOW: Order Status Filter Tabs

**File:** `client/src/pages/orders.tsx`

**Current Issue:** Rapidly switching tabs causes multiple refetches.

**Recommended Solution:**
```javascript
const debouncedStatusFilter = useDebouncedValue(statusFilter, 200);

useQuery({
  queryKey: ['orders', restaurantId, debouncedStatusFilter],
  // ...
});
```

---

## 3. Backend/Database Optimizations

### 🔴 HIGH: Supabase Query Caching

**Current State:** All Supabase queries hit the database directly.

**Recommended Solutions:**

1. **Supabase Edge Function with caching:**
```typescript
// supabase/functions/get-public-menu/index.ts
import { Redis } from '@upstash/redis';

const redis = new Redis({ url: UPSTASH_URL, token: UPSTASH_TOKEN });

export default async function handler(req) {
  const { restaurantId } = req.params;
  const cacheKey = `menu:${restaurantId}`;
  
  // Check cache
  const cached = await redis.get(cacheKey);
  if (cached) return new Response(cached);
  
  // Fetch from DB
  const data = await getMenuFromDB(restaurantId);
  
  // Cache for 5 minutes
  await redis.set(cacheKey, JSON.stringify(data), { ex: 300 });
  
  return new Response(JSON.stringify(data));
}
```

2. **Database indexes** - Ensure indexes exist on:
   - `products.restaurant_id`
   - `categories.restaurant_id`
   - `orders.restaurant_id`
   - `orders.created_at`

---

## 4. Implementation Priority

| Priority | Task | Estimated Impact |
|----------|------|------------------|
| 1 | Public menu caching (React Query) | -80% API calls |
| 2 | Search input debouncing | Better UX, fewer re-renders |
| 3 | Form submission protection | No duplicate entries |
| 4 | Orders client-side filtering | Fewer refetches |
| 5 | Redis/CDN for public menu | Handles 10x more traffic |

---

## 5. Quick Wins Checklist

- [ ] Update `public-menu.tsx` to use React Query with staleTime
- [ ] Create `use-debounced-value.ts` hook
- [ ] Add debouncing to search inputs
- [ ] Disable buttons during form submissions
- [ ] Add loading states to prevent double-clicks
- [ ] Update `queryClient.ts` default staleTime to 2 minutes
- [ ] Add database indexes for common queries

---

## 6. Monitoring Recommendations

After implementing these optimizations, monitor:

1. **Supabase Dashboard** - Database query count and latency
2. **Browser DevTools** - Network tab for redundant API calls
3. **React DevTools** - Component re-render frequency
4. **Lighthouse** - Time to Interactive (TTI) and First Contentful Paint (FCP)
