# Standard Plan - Order Feature Implementation

> **Plan Price:** ₹499/month | ₹4,790/year (20% off)

## Overview

This document outlines the implementation plan for adding an **Order Section** feature exclusive to Standard Plan subscribers. This feature allows customers to add items to a cart from the public menu, select their table number, and place orders that restaurant owners can view in real-time.

**Note:** For the initial release, **Online Payment** will be marked as **"Coming Soon"**. Authentication and payment processing via Cashfree are deferred for a future update.

---

## Feature Summary

| Component             | Description                                    |
| --------------------- | ---------------------------------------------- |
| **Cart System**       | Add to cart functionality on public menu       |
| **Table Selection**   | Customer selects table number before ordering  |
| **Order Submission**  | Orders sent to restaurant dashboard            |
| **Payment Mode**      | "Pay at Counter" (Active) / "Online" (Coming Soon) |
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
  payment_status TEXT DEFAULT 'pending', -- pending, paid_cash, paid_online (future)
  payment_mode TEXT DEFAULT 'cash', -- cash, online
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
- **Payment Selection:**
    - [x] Pay at Counter (Selected by default)
    - [ ] Pay Online (Disabled - "Coming Soon" badge)
- "Place Order" button

### 2. Dashboard Orders Section (`orders.tsx`)

**New Route:** `/dashboard/orders`

**Features:**

- Real-time order list using Supabase subscriptions
- Order cards showing:
  - Table number (prominent display)
  - Payment Status (e.g., "Pay at Counter")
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
  payment_mode: 'cash'; // Enforced to 'cash' for now
}): Promise<Order>

// Get orders for restaurant (auth required)
getOrders(restaurantId: string, status?: string): Promise<Order[]>

// Update order status (auth required)
updateOrderStatus(orderId: string, status: string): Promise<Order>

// Subscribe to real-time orders
subscribeToOrders(restaurantId: string, callback: (order: Order) => void): Subscription
```

---

## Implementation Phases (Revised)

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
- [ ] Implement "Pay at Counter" flow
- [ ] Implement "Pay Online" button (Disabled/Coming Soon)
- [ ] Implement order submission

### Phase 3: Dashboard Orders

- [ ] Create `/dashboard/orders` page
- [ ] Implement order list with real-time updates
- [ ] Add order status management
- [ ] Add navigation link (plan-gated)

### Phase 4: Themes & Plan Gating

- [ ] Implement Custom Themes (as detailed below)
- [ ] Add plan check in public menu
- [ ] Add plan check in dashboard nav
- [ ] Update pricing page (₹250 → ₹499)

### Phase 5: Testing & Polish

- [ ] Test order flow end-to-end
- [ ] Test real-time updates
- [ ] Test plan gating (Basic vs Standard)
- [ ] Mobile responsiveness

---

# Custom Restaurant Theme Feature (Standard Plan)

> **Availability:** Standard Plan and above

## Overview

Allow restaurant owners to customize the appearance of their public menu with pre-built themes or custom colors at checkout.

## Preset Themes

| Theme Name           | Primary | Secondary | Accent  | Background |
| -------------------- | ------- | --------- | ------- | ---------- |
| **Classic Elegance** | #8B4513 | #F5F5DC   | #DAA520 | #FFFAF0    |
| **Modern Minimal**   | #1A1A1A | #F8F8F8   | #FF6B35 | #FFFFFF    |
| **Rustic Charm**     | #5D4037 | #EFEBE9   | #8BC34A | #FFF8E1    |
| **Ocean Breeze**     | #0077B6 | #CAF0F8   | #00B4D8 | #F0F9FF    |
| **Nightlife**        | #7C3AED | #1F1F1F   | #F472B6 | #0F0F0F    |
| **Fresh Garden**     | #2E7D32 | #E8F5E9   | #FFC107 | #FAFAFA    |
| **Spice Market**     | #D84315 | #FBE9E7   | #FF9800 | #FFF3E0    |
| **Tokyo Night**      | #E91E63 | #FCE4EC   | #00BCD4 | #FAFAFA    |

### Database Schema (Themes)

```sql
-- Migration: add_theme_fields_to_restaurants.sql
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS theme_preset TEXT DEFAULT 'default';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_primary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_secondary_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_accent_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS custom_background_color TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS use_custom_theme BOOLEAN DEFAULT FALSE;
```

---

# APPENDIX: DEFERRED CASHFREE INTEGRATION PLAN

> **Note:** The following section is preserved for future implementation. It is NOT part of the current active sprint.

## Online Payment Integration (Cashfree)

> **Availability:** Standard Plan and above
> **Type:** Split Payments (Marketplace Model)

### Overview

A robust payment system that handles on-boarding restaurants as sub-merchants and splitting payments automatically at the source. This ensures platform commissions are separated from restaurant earnings instantly.

### Payment Flow

1. **Restaurant Onboarding (Dashboard)**
   - Restaurant owner goes to "Payment Setup".
   - Provides Business Name, Bank Account, IFSC.
   - Platform calls Cashfree Vendor API to register strictly.

2. **Customer Order (Public Menu)**
   - Customer selects "Pay Online".
   - Platform creates Cashfree Order with `vendor_split`.
   - Customer pays.

### Database Schema Additions (Deferred)

```sql
-- Migration: add_cashfree_fields.sql

-- For Onboarding
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS cashfree_vendor_id TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS cashfree_vendor_status TEXT DEFAULT 'pending';
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS payment_setup_complete BOOLEAN DEFAULT FALSE;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS business_name TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS bank_account_number TEXT;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS ifsc_code TEXT;

-- For Orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashfree_order_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashfree_payment_id TEXT;
```

### Required Backend Infrastructure (Deferred)

Using **Supabase Edge Functions**:

1. `onboard-vendor`: Calls Cashfree `POST /easy-split/vendors`.
2. `create-payment-order`: Calls Cashfree `POST /pg/orders` with splits.
3. `verify-payment-webhook`: Verifies payment signature and updates order status.

### Deferred Implementation Phases

- [ ] Set up Supabase Edge Functions environment
- [ ] Implement `onboard-vendor`
- [ ] Implement `create-payment-order`
- [ ] Implement `verify-payment-webhook`
- [ ] Integrate Cashfree Checkout Web SDK in frontend
