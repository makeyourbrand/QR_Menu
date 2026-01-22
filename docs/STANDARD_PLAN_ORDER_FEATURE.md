 # Standard Plan - Order Feature Implementation

> **Plan Price:** ₹499/month | ₹4,790/year (20% off)

## Overview

This document outlines the implementation plan for adding an **Order Section** feature exclusive to Standard Plan subscribers. This feature allows customers to add items to a cart from the public menu, select their table number, and place orders that restaurant owners can view in real-time.

---

## Feature Summary

| Component             | Description                                    |
| --------------------- | ---------------------------------------------- |
| **Cart System**       | Add to cart functionality on public menu       |
| **Table Selection**   | Customer selects table number before ordering  |
| **Order Submission**  | Orders sent to restaurant dashboard            |
| **Real-time Updates** | Live order notifications without page refresh  |
| **Plan Gating**       | Feature only available for Standard plan users |

---

## Impact on Current Users

> [!IMPORTANT]
> **Current users will NOT be affected.** This is an additive feature.

- **Basic Plan users** continue using existing menu functionality unchanged
- New features are **gated by `plan_type`** in the database
- No breaking changes to existing public menu or dashboard
- Database migrations only add new tables; no modifications to existing structure

---

## Database Schema

### New Tables

#### `orders`

```sql
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, confirmed, preparing, completed, cancelled
  total_amount NUMERIC(10, 2) NOT NULL,
  customer_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

#### `order_items`

```sql
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  product_name TEXT NOT NULL, -- Snapshot of product name at order time
  product_price NUMERIC(10, 2) NOT NULL, -- Snapshot of price at order time
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(10, 2) NOT NULL
);
```

### Indexes

```sql
CREATE INDEX idx_orders_restaurant ON public.orders(restaurant_id);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);
```

---

## Frontend Components

### 1. Public Menu Enhancements (`public-menu.tsx`)

**Add to Cart Button** (Only for Standard Plan restaurants)

- Appears on each product card
- Shows quantity selector (+/-)
- Floating cart icon with item count badge

**Cart Drawer**

- List of added items with quantities
- Item-wise pricing
- Total amount calculation
- Table number input field (required)
- "Place Order" button

### 2. Dashboard Orders Section (`orders.tsx`)

**New Route:** `/dashboard/orders`

**Features:**

- Real-time order list using Supabase subscriptions
- Order cards showing:
  - Table number (prominent display)
  - Order items with quantities
  - Total amount
  - Order timestamp
  - Status badges (Pending, Confirmed, Preparing, Completed)
- Status update actions
- Sound notification for new orders (optional)

### 3. Navigation Update (`layout.tsx`)

Add "Orders" link to dashboard sidebar (only visible for Standard plan users)

---

## API Functions (`api.ts`)

### New Functions

```typescript
// Create a new order (public, no auth required)
createOrder(restaurantId: string, orderData: {
  table_number: number;
  items: Array<{ product_id: string; quantity: number }>;
  customer_notes?: string;
}): Promise<Order>

// Get orders for restaurant (auth required)
getOrders(restaurantId: string, status?: string): Promise<Order[]>

// Update order status (auth required)
updateOrderStatus(orderId: string, status: string): Promise<Order>

// Subscribe to real-time orders
subscribeToOrders(restaurantId: string, callback: (order: Order) => void): Subscription
```

---

## Plan Gating Logic

### Check in Public Menu

```typescript
// In public-menu.tsx
const canOrder = restaurant.plan_type === 'standard' || restaurant.plan_type === 'pro';

// Only show Add to Cart if canOrder is true
{canOrder && <AddToCartButton product={product} />}
```

### Check in Dashboard

```typescript
// In layout.tsx - Only show Orders nav item for Standard+ plans
const isStandardOrHigher = restaurant?.plan_type === 'standard' || restaurant?.plan_type === 'pro';

// Sidebar nav items
{ isStandardOrHigher && (
  <NavItem href="/dashboard/orders" icon={ShoppingCart} label="Orders" />
)}
```

---

## Real-time Implementation

Using Supabase Realtime subscriptions:

```typescript
// Subscribe to new orders
const subscription = supabase
  .channel("orders")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "orders",
      filter: `restaurant_id=eq.${restaurantId}`,
    },
    (payload) => {
      // Handle new order
      addNewOrder(payload.new);
      playNotificationSound(); // Optional
    },
  )
  .subscribe();
```

---

## Implementation Phases

### Phase 1: Database Setup

- [ ] Create migration for `orders` table
- [ ] Create migration for `order_items` table
- [ ] Add RLS policies for orders
- [ ] Update `database.types.ts`

### Phase 2: Public Menu Cart

- [ ] Create cart context/state management
- [ ] Add "Add to Cart" button component
- [ ] Create cart drawer component
- [ ] Add table number input
- [ ] Implement order submission

### Phase 3: Dashboard Orders

- [ ] Create `/dashboard/orders` page
- [ ] Implement order list with real-time updates
- [ ] Add order status management
- [ ] Add navigation link (plan-gated)

### Phase 4: Plan Gating

- [ ] Add plan check in public menu
- [ ] Add plan check in dashboard nav
- [ ] Update pricing page (₹250 → ₹499)

### Phase 5: Testing & Polish

- [ ] Test order flow end-to-end
- [ ] Test real-time updates
- [ ] Test plan gating (Basic vs Standard)
- [ ] Mobile responsiveness

---

## File Changes Summary

| File                                        | Change Type | Description                        |
| ------------------------------------------- | ----------- | ---------------------------------- |
| `supabase/migrations/xxx_create_orders.sql` | NEW         | Orders and order_items tables      |
| `shared/database.types.ts`                  | MODIFY      | Add Order and OrderItem types      |
| `client/src/lib/api.ts`                     | MODIFY      | Add order-related API functions    |
| `client/src/pages/public-menu.tsx`          | MODIFY      | Add cart functionality             |
| `client/src/pages/orders.tsx`               | NEW         | Dashboard orders page              |
| `client/src/components/cart-drawer.tsx`     | NEW         | Cart UI component                  |
| `client/src/components/layout.tsx`          | MODIFY      | Add Orders nav (plan-gated)        |
| `client/src/App.tsx`                        | MODIFY      | Add /dashboard/orders route        |
| `client/src/pages/pricing.tsx`              | MODIFY      | Update Standard plan price to ₹499 |

---

## Security Considerations

1. **RLS Policies for Orders:**
   - Public can INSERT orders (no auth required for customers)
   - Only restaurant owner can SELECT/UPDATE their orders
   - DELETE restricted to owner

2. **Input Validation:**
   - Validate table number is positive integer
   - Validate product IDs exist and belong to restaurant
   - Validate quantities are positive

3. **Rate Limiting:**
   - Consider rate limiting order creation to prevent abuse

---

## Future Enhancements (Not in Scope)

- Order history for customers
- SMS/Email notifications for orders
- Kitchen display system (KDS)
- Order analytics and reports
- Estimated preparation time

---

# Custom Restaurant Theme Feature

> **Availability:** Standard Plan and above

## Overview

Allow restaurant owners to customize the appearance of their public menu with pre-built themes or custom colors at checkout. This enhances brand identity and creates a more personalized experience for customers.

---

## Preset Themes

### Available Theme Options

| Theme Name           | Primary | Secondary | Accent  | Background | Best For                 |
| -------------------- | ------- | --------- | ------- | ---------- | ------------------------ |
| **Classic Elegance** | #8B4513 | #F5F5DC   | #DAA520 | #FFFAF0    | Fine dining, traditional |
| **Modern Minimal**   | #1A1A1A | #F8F8F8   | #FF6B35 | #FFFFFF    | Cafes, modern bistros    |
| **Rustic Charm**     | #5D4037 | #EFEBE9   | #8BC34A | #FFF8E1    | Farm-to-table, organic   |
| **Ocean Breeze**     | #0077B6 | #CAF0F8   | #00B4D8 | #F0F9FF    | Seafood, coastal         |
| **Nightlife**        | #7C3AED | #1F1F1F   | #F472B6 | #0F0F0F    | Bars, clubs, late-night  |
| **Fresh Garden**     | #2E7D32 | #E8F5E9   | #FFC107 | #FAFAFA    | Vegetarian, healthy      |
| **Spice Market**     | #D84315 | #FBE9E7   | #FF9800 | #FFF3E0    | Indian, Mexican, Thai    |
| **Tokyo Night**      | #E91E63 | #FCE4EC   | #00BCD4 | #FAFAFA    | Japanese, Korean         |

---

## Database Schema

### Add to `restaurants` table

```sql
-- Migration: add_theme_fields_to_restaurants.sql
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS theme_preset TEXT DEFAULT 'default';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_primary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_secondary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_accent_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_background_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS use_custom_theme BOOLEAN DEFAULT FALSE;
```

### Updated TypeScript Types

```typescript
// Add to Restaurant type
interface Restaurant {
  // ... existing fields
  theme_preset: string | null;
  custom_primary_color: string | null;
  custom_secondary_color: string | null;
  custom_accent_color: string | null;
  custom_background_color: string | null;
  use_custom_theme: boolean;
}
```

---

## Theme Configuration Object

```typescript
// client/src/lib/themes.ts

export interface ThemeConfig {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  textOnPrimary: string;
  textOnBackground: string;
}

export const presetThemes: Record<string, ThemeConfig> = {
  default: {
    name: "Default",
    primary: "#2C5F2D",
    secondary: "#F5F5F4",
    accent: "#16A34A",
    background: "#FFFFFF",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#1C1917",
  },
  classic: {
    name: "Classic Elegance",
    primary: "#8B4513",
    secondary: "#F5F5DC",
    accent: "#DAA520",
    background: "#FFFAF0",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#3E2723",
  },
  modern: {
    name: "Modern Minimal",
    primary: "#1A1A1A",
    secondary: "#F8F8F8",
    accent: "#FF6B35",
    background: "#FFFFFF",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#1A1A1A",
  },
  rustic: {
    name: "Rustic Charm",
    primary: "#5D4037",
    secondary: "#EFEBE9",
    accent: "#8BC34A",
    background: "#FFF8E1",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#3E2723",
  },
  ocean: {
    name: "Ocean Breeze",
    primary: "#0077B6",
    secondary: "#CAF0F8",
    accent: "#00B4D8",
    background: "#F0F9FF",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#0C4A6E",
  },
  nightlife: {
    name: "Nightlife",
    primary: "#7C3AED",
    secondary: "#1F1F1F",
    accent: "#F472B6",
    background: "#0F0F0F",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#F5F5F5",
  },
  garden: {
    name: "Fresh Garden",
    primary: "#2E7D32",
    secondary: "#E8F5E9",
    accent: "#FFC107",
    background: "#FAFAFA",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#1B5E20",
  },
  spice: {
    name: "Spice Market",
    primary: "#D84315",
    secondary: "#FBE9E7",
    accent: "#FF9800",
    background: "#FFF3E0",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#BF360C",
  },
  tokyo: {
    name: "Tokyo Night",
    primary: "#E91E63",
    secondary: "#FCE4EC",
    accent: "#00BCD4",
    background: "#FAFAFA",
    textOnPrimary: "#FFFFFF",
    textOnBackground: "#880E4F",
  },
};

export function getThemeForRestaurant(restaurant: Restaurant): ThemeConfig {
  if (restaurant.use_custom_theme) {
    return {
      name: "Custom",
      primary: restaurant.custom_primary_color || presetThemes.default.primary,
      secondary:
        restaurant.custom_secondary_color || presetThemes.default.secondary,
      accent: restaurant.custom_accent_color || presetThemes.default.accent,
      background:
        restaurant.custom_background_color || presetThemes.default.background,
      textOnPrimary: "#FFFFFF",
      textOnBackground: "#1C1917",
    };
  }
  return (
    presetThemes[restaurant.theme_preset || "default"] || presetThemes.default
  );
}
```

---

## Frontend Components

### 1. Theme Picker Component (`theme-picker.tsx`)

Dashboard component for Standard plan users to:

- View all preset theme previews
- Select a preset theme
- Toggle to custom colors mode
- Pick custom colors with color picker
- Live preview of selected theme

### 2. Theme Provider (`theme-provider.tsx`)

Applies theme CSS variables to the public menu:

```typescript
// Apply theme to public menu
function applyTheme(theme: ThemeConfig) {
  document.documentElement.style.setProperty("--theme-primary", theme.primary);
  document.documentElement.style.setProperty(
    "--theme-secondary",
    theme.secondary,
  );
  document.documentElement.style.setProperty("--theme-accent", theme.accent);
  document.documentElement.style.setProperty(
    "--theme-background",
    theme.background,
  );
}
```

### 3. Public Menu Theme Application

Update `public-menu.tsx` to apply restaurant's theme:

```tsx
useEffect(() => {
  const theme = getThemeForRestaurant(restaurant);
  applyTheme(theme);
}, [restaurant]);
```

---

## Dashboard Theme Settings Page

**New Route:** `/dashboard/theme` (Standard plan only)

Features:

- Grid of preset theme cards with preview
- Color picker for custom colors
- Live preview panel
- Save/Reset buttons

---

# Online Payment Integration (Cashfree)

> **Availability:** Standard Plan and above
> **Type:** Split Payments (Marketplace Model)

## Overview

A robust payment system that handles on-boarding restaurants as sub-merchants and splitting payments automatically at the source. This ensures platform commissions are separated from restaurant earnings instantly.

---

## Payment Flow

### 1. Restaurant Onboarding (Dashboard)

1.  Restaurant owner goes to **"Payment Setup"** in dashboard.
2.  Provides Business Name, Bank Account, IFSC, etc.
3.  Platform calls **Cashfree Create Vendor API**.
4.  Restaurant is registered as a "Vendor" and a `vendor_id` is stored in our database.

### 2. Customer Order (Public Menu)

1.  Customer adds items to cart and clicks "Order Now".
2.  Customer selects **"Pay Online"**.
3.  Platform creates a **Cashfree Order** with `vendor_split`:
    - **Vendor Share:** Order Total - Platform Commission.
    - **Platform Share:** Remaining amount.
4.  Customer completes payment on Cashfree Gateway.
5.  On success, order is marked as "Paid Online".

### 3. Settlement

Cashfree automatically settles funds:

- **Restaurant Share** -> Restaurant's Bank Account (T+2 days approx).
- **Platform Share** -> Platform's Bank Account.

---

## Database Schema Additions

```sql
-- Migration: add_cashfree_fields.sql

-- For Onboarding
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS cashfree_vendor_id TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS cashfree_vendor_status TEXT DEFAULT 'pending'; -- pending, active, suspended
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS payment_setup_complete BOOLEAN DEFAULT FALSE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS business_name TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_account_number TEXT; -- Saved masked or encrypted if needed
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS ifsc_code TEXT;

-- For Orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_mode TEXT DEFAULT 'cash'; -- 'cash', 'online'
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending'; -- 'pending', 'paid', 'failed'
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashfree_order_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashfree_payment_id TEXT;
```

---

## Required Backend Infrastructure

Since Cashfree API keys must be kept secret, we cannot call their APIs directly from the frontend. We will use **Supabase Edge Functions**.

### 1. `onboard-vendor` Function

**Input:** Header (Auth), Body (Bank Details)
**Action:** Calls Cashfree `POST /easy-split/vendors`
**Output:** `vendor_id` (Saved to DB)

### 2. `create-payment-order` Function

**Input:** Header (Auth), Body (Order Details)
**Action:**

- Validates Order & Split calculation
- Calls Cashfree `POST /pg/orders` with `vendor_splits`
  **Output:** `payment_session_id` (Used by frontend to show checkout)

### 3. `verify-payment-webhook` Function

**Input:** Webhook Payload from Cashfree
**Action:**

- Verifies signature
- Updates `orders` table status to `paid`
- Sends real-time notification to dashboard

---

## Implementation Phases

### Phase 1: Database & Types

- [ ] Create migration for theme fields
- [ ] Create migration for Cashfree fields
- [ ] Update `database.types.ts`
- [ ] Create `themes.ts` with presets

### Phase 2: Backend (Edge Functions)

- [ ] Set up Supabase Edge Functions environment
- [ ] Implement `onboard-vendor`
- [ ] Implement `create-payment-order`
- [ ] Implement `verify-payment-webhook`

### Phase 3: Dashboard Features

- [ ] Implement Payment Setup Page (Onboarding)
- [ ] Implement Theme Picker
- [ ] Implement Order Management View

### Phase 4: Public Menu Features

- [ ] Implement Cart & Checkout UI
- [ ] Integrate Cashfree Checkout Web SDK
- [ ] Implement Theme Provider

### Phase 4: Plan Gating

- [ ] Restrict theme settings to Standard+
- [ ] Show upgrade prompt for Basic plan users

---

## File Changes Summary

| File                                           | Change Type | Description                    |
| ---------------------------------------------- | ----------- | ------------------------------ |
| `supabase/migrations/xxx_add_theme_fields.sql` | NEW         | Add theme columns              |
| `shared/database.types.ts`                     | MODIFY      | Add theme fields to Restaurant |
| `client/src/lib/themes.ts`                     | NEW         | Theme presets and utilities    |
| `client/src/pages/theme-settings.tsx`          | NEW         | Dashboard theme picker         |
| `client/src/components/theme-picker.tsx`       | NEW         | Theme selection component      |
| `client/src/pages/public-menu.tsx`             | MODIFY      | Apply restaurant theme         |
| `client/src/components/layout.tsx`             | MODIFY      | Add Theme nav item             |
| `client/src/App.tsx`                           | MODIFY      | Add /dashboard/theme route     |

---

## Theme Preview Mockups

For each preset theme, the public menu will apply:

- **Header/Banner** - Uses primary color overlay
- **Category Pills** - Primary color for active, secondary for inactive
- **Add to Cart Button** - Accent color
- **Background** - Background color
- **Text** - Appropriate contrast colors
