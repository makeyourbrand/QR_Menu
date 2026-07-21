# 🍽️ QR Menu SaaS - Project Analysis & Technical Documentation

This document provides a comprehensive technical overview and analysis of the **QR Menu SaaS** platform. It serves as a guide for developers, system architects, and maintainers to understand the system design, data architecture, functional flows, and deployment setup.

---

## 📋 Table of Contents
1. [System Architecture](#1-system-architecture)
2. [Project Structure](#2-project-structure)
3. [Database Schema & Data Model](#3-database-schema--data-model)
4. [Functional Flows](#4-functional-flows)
5. [API Layer & Integration points](#5-api-layer--integration-points)
6. [Styling, Design Tokens, & Themes](#6-styling-design-tokens--themes)
7. [Environment & Configuration](#7-environment--configuration)
8. [Performance & Scalability Optimization Guide](#8-performance--scalability-optimization-guide)

---

## 1. System Architecture

The project is structured as a modern, single-tenant SaaS application that enables restaurants to digitize their menus via QR codes and manage live orders.

```mermaid
graph TD
    subgraph Client (React 19 / Vite 7)
        A[Public Menu Page] -->|Places Cash Order| B[Cart Context]
        C[Restaurant Dashboard] -->|Manage Menu/Themes/Orders| D[Admin Panel]
    end

    subgraph Backend & Services (Supabase & External APIs)
        E[Supabase Auth] <-->|User Credentials & Session| C
        F[Supabase Database] <-->|CRUD Categories, Products, Orders| C
        F <-->|Public Read & Create Orders| A
        G[Supabase Storage] <-->|Media Assets| F
        H[Cloudinary API] <-->|Image Optimization & Compression| D
        I[Razorpay Gateway] <-->|Checkout Payment| D
        J[Supabase Edge Functions] -->|send-order-sms| K[Authkey WhatsApp API]
        F -->|Triggers Notification| J
    end
```

### Frontend Core
- **Framework:** React 19 (functional components, custom hooks, contexts).
- **Tooling:** Vite 7 (development server & bundler), TypeScript 5.6 for compile-time type safety.
- **Routing:** `wouter` for lightweight client-side routing.
- **State Management:** `@tanstack/react-query` (TanStack Query / React Query) for server state caching and synchronization, and native React context for local states (Authentication and Cart).
- **Forms & Validation:** `react-hook-form` integrated with `zod` schema resolvers.
- **UI & Layout:** Tailored Vanilla CSS (TailwindCSS v4) alongside `class-variance-authority` (CVA), `@radix-ui` primitives for accessible UI components, and `framer-motion` for smooth animations and transitions.

### Backend & Infrastructure Services
- **Database, Auth, Storage & Real-time:** Supabase. It hosts the PostgreSQL database, provides authentication (JWT, sessions), implements Row Level Security (RLS) policies, and runs real-time websocket channels for order updates.
- **Cloudinary:** Used for high-speed image uploads, compression, and delivery. It resizes and optimizes food item images dynamically.
- **Razorpay:** Integrated client-side via checkout script to process subscription payments for SaaS pricing plans.
- **Authkey:** Employed inside Supabase Edge Functions (`send-order-sms`) to send automated WhatsApp notifications to customers upon order confirmation.

---

## 2. Project Structure

The repository is modularly divided into a frontend workspace (`client/`), shared types (`shared/`), local database configurations/migrations (`supabase/`), and a demo environment (`demo/`).

```
qrmenu_saas/
├── client/                     # Frontend Application (React / TS / Vite)
│   ├── public/                 # Static public assets
│   ├── src/
│   │   ├── assets/             # Images, logos, SVG files
│   │   ├── components/         # Reusable React components
│   │   │   ├── menu/           # Category/Product UI cards & indicators
│   │   │   ├── ui/             # Radix UI wrapper primitives (Toast, Dialog, etc.)
│   │   │   ├── footer.tsx      # Global page footer
│   │   │   ├── layout.tsx      # Dashboard side navigation wrapper
│   │   │   └── subscription-guard.tsx # Billing wall for standard features
│   │   ├── hooks/              # Custom hooks (toast, subscription status)
│   │   ├── lib/                # API helpers, Auth, QueryClient & Supabase config
│   │   │   ├── api.ts          # Central API database wrapper functions
│   │   │   ├── auth-context.tsx # Supabase Auth state context manager
│   │   │   ├── supabase.ts     # Client initialization & type exports
│   │   │   └── theme-presets.ts # Preset configuration colors for restaurants
│   │   ├── pages/              # Main route views
│   │   │   ├── auth.tsx        # Sign-in / Sign-up & OTP page
│   │   │   ├── dashboard.tsx   # Admin dashboard metrics
│   │   │   ├── menu-management.tsx # Categories and products CRUD forms
│   │   │   ├── public-menu.tsx # Customer public menu view (QR endpoint)
│   │   │   ├── orders.tsx      # Real-time order monitoring dashboard
│   │   │   ├── themes.tsx      # UI customization and preset selection
│   │   │   ├── subscription.tsx# Pricing plan selection & billing history
│   │   │   └── ...             # Static pages (Landing, Terms, About, Features)
│   │   ├── App.tsx             # Root component mapping routes
│   │   ├── main.tsx            # DOM entry mount point
│   │   └── index.css           # Global Tailwind CSS definitions
│   ├── .env.example            # Client template env config
│   └── index.html              # HTML shell
├── shared/                     # Shared models between parts
│   └── database.types.ts       # Supabase-generated TypeScript database types
├── supabase/                   # Supabase Configuration
│   ├── config.toml             # Development env configuration
│   ├── migrations/             # SQL files defining migrations (13 files)
│   └── functions/              # Edge Functions
│       └── send-order-sms/     # Authkey WhatsApp notification function (Deno)
├── demo/                       # Sandbox Demo Environment
│   ├── DemoMenu.tsx            # Public menu mockup view
│   ├── DemoQRPage.tsx          # QR simulation page
│   └── cart-context.tsx        # Simulated checkout context
├── package.json                # Project dependencies and workspace scripts
├── vite.config.ts              # Vite configurations, aliases (@, @demo, @shared)
└── vercel.json                 # Vercel deployment redirect routing rules
```

---

## 3. Database Schema & Data Model

The PostgreSQL database is managed under Supabase with Row Level Security (RLS) enabled on all tables to restrict access strictly to matching user owners.

```mermaid
erDiagram
    restaurants ||--o{ categories : "contains"
    restaurants ||--o{ products : "contains"
    restaurants ||--o{ orders : "receives"
    restaurants ||--o{ qr_scans : "logs"
    categories ||--o{ products : "groups"
    orders ||--o{ order_items : "has"
    products ||--o{ order_items : "referenced-in"

    restaurants {
        uuid id PK
        uuid owner_id FK "auth.users"
        text name
        text logo_url
        text cover_image_url
        text banner_url
        text instagram_url
        text facebook_url
        text plan_type "free | basic | standard"
        timestamptz plan_start_date
        timestamptz plan_end_date
        text razorpay_payment_id
        int last_payment_amount
        text theme_preset "default | tokyo_night | etc."
        text custom_primary_color
        text custom_secondary_color
        text custom_accent_color
        text custom_background_color
        boolean use_custom_theme
        timestamptz created_at
    }

    categories {
        uuid id PK
        uuid restaurant_id FK
        text name
        integer order_index
    }

    products {
        uuid id PK
        uuid restaurant_id FK
        uuid category_id FK
        text name
        text description
        numeric price
        text image_url
        boolean is_available
        boolean is_veg
        timestamptz created_at
    }

    orders {
        uuid id PK
        uuid restaurant_id FK
        text order_token
        integer table_number
        text customer_phone
        text status "pending | confirmed | preparing | completed | cancelled"
        text payment_mode "cash"
        text payment_status "pending | paid"
        numeric total_amount
        text customer_notes
        timestamptz created_at
        timestamptz updated_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        text product_name
        numeric product_price
        integer quantity
        numeric subtotal
    }

    qr_scans {
        uuid id PK
        uuid restaurant_id FK
        timestamptz scanned_at
    }

    otp_verifications {
        uuid id PK
        text email
        text otp_code
        text owner_name
        text restaurant_name
        text password_hash
        timestamptz expires_at
        boolean verified
        timestamptz created_at
    }
```

### Table Definitions

#### 1. `restaurants`
Tracks basic restaurant profiles, subscription levels, and theme styling customization parameters.
- `id` (UUID, Primary Key): Unique identifier.
- `owner_id` (UUID): References the creator (maps directly to `auth.users.id` in Supabase Auth).
- `name` (TEXT, NOT NULL): Name of the restaurant.
- `logo_url` & `cover_image_url` & `banner_url` (TEXT): Image storage paths.
- `plan_type` (TEXT, Default 'free'): Plan tiers ('free', 'basic' = Starter, 'standard' = Growth).
- `plan_start_date` & `plan_end_date` (TIMESTAMPTZ): Billing window trackers.
- `razorpay_payment_id` (TEXT) & `last_payment_amount` (INTEGER): Payment references.
- `theme_preset` (TEXT, Default 'default'): Key of the selected color preset.
- `use_custom_theme` (BOOLEAN, Default FALSE): Flag to override presets with custom HEX colors.
- Custom colors (`custom_primary_color`, `custom_secondary_color`, `custom_accent_color`, `custom_background_color`).

#### 2. `categories`
Organizes menu items for nested visualization.
- `id` (UUID, Primary Key)
- `restaurant_id` (UUID, Foreign Key, Cascades): Link to owner restaurant.
- `name` (TEXT, NOT NULL): Category display name.
- `order_index` (INTEGER, Default 0): Sorting order rank.

#### 3. `products`
Holds the details of food and beverage offerings.
- `id` (UUID, Primary Key)
- `restaurant_id` (UUID, Foreign Key, Cascades)
- `category_id` (UUID, Foreign Key, Cascades): Associated menu category.
- `name` (TEXT, NOT NULL) & `description` (TEXT, Default '')
- `price` (NUMERIC(10,2), NOT NULL)
- `image_url` (TEXT)
- `is_available` (BOOLEAN, Default TRUE): Toggle switch for display.
- `is_veg` (BOOLEAN, Default TRUE): Veg / Non-Veg indicator badge mapping.

#### 4. `orders`
Manages customer order details (exclusive standard feature).
- `id` (UUID, Primary Key)
- `restaurant_id` (UUID, Foreign Key, Cascades)
- `order_token` (TEXT, NOT NULL): 4-character uppercase code (e.g. `K9W2`) generated per restaurant.
- `table_number` (INTEGER, NOT NULL): Dining table source identification.
- `customer_phone` (TEXT, NOT NULL): Phone number of customer.
- `status` (TEXT, Default 'confirmed'): Current workflow state (`pending`, `confirmed`, `preparing`, `completed`, `cancelled`).
- `payment_mode` (TEXT, Default 'cash'): Only counter-cash payments supported for now.
- `payment_status` (TEXT, Default 'pending'): Order payment state (`pending`, `paid`).
- `total_amount` (NUMERIC(10,2), NOT NULL)
- `customer_notes` (TEXT, Nullable)

#### 5. `order_items`
Provides historical snapshots of product prices and names at the time the order is created.
- `id` (UUID, Primary Key)
- `order_id` (UUID, Foreign Key, Cascades)
- `product_id` (UUID, Foreign Key, Nullable on delete): Reference link.
- `product_name` (TEXT, NOT NULL) & `product_price` (NUMERIC(10,2), NOT NULL): Snapshotted metadata.
- `quantity` (INTEGER, Default 1)
- `subtotal` (NUMERIC(10,2), NOT NULL): Precomputed item amount.

#### 6. `qr_scans`
Maintains analytics tracking data.
- `id` (UUID, Primary Key)
- `restaurant_id` (UUID, Foreign Key, Cascades)
- `scanned_at` (TIMESTAMPTZ, Default NOW()): Timestamp of menu view events.

#### 7. `otp_verifications`
Caches signup request variables while waiting for Resend/OTP validation.
- `id` (UUID, Primary Key)
- `email`, `otp_code`, `owner_name`, `restaurant_name`, `password_hash` (TEXT)
- `expires_at` (TIMESTAMPTZ)
- `verified` (BOOLEAN, Default FALSE)

---

## 4. Functional Flows

The system relies on distinct UX workflows optimized for both the restaurant owner and the customer.

```
Owner Flow:
[Signup/OTP Validation] ➔ [Profile Creation] ➔ [Category/Product Entry] 
➔ [Customize Themes] ➔ [Generate/Download QR Code] ➔ [Monitor Live Orders]

Customer Flow:
[Scan QR Code] ➔ [Telemetry Logged] ➔ [Browse Categories/Items] 
➔ [Cart Checkout] ➔ [WhatsApp Order Confirmation] ➔ [Counter Cash Checkout]
```

### 1. Restaurant Owner Workflow
1. **Onboarding:** Owner registers with name, email, and password. An OTP verification is generated, cached in `otp_verifications`, and dispatched via email. Upon entry of the valid code, Supabase Auth registers the user and creates a blank `restaurant` profile.
2. **Menu Setup:** Under `/dashboard/menu`, the owner configures categories (e.g. Starters, Main Course, Drinks) and adds products. The product form incorporates a 4:3 ratio pan-and-zoom image cropper via `react-easy-crop` before uploading to Cloudinary, ensuring all food graphics are uniform.
3. **Themes Customization:** Standard/Growth plan users configure their branding colors in `/dashboard/themes` using presets (Classic Elegance, Tokyo Night, Fresh Garden) or individual custom HEX variables.
4. **QR Generation:** The dashboard generates a URL targeting `/menu/{restaurantId}` and compiles a customized QR SVG. The owner downloads the graphics to place on physical tables.
5. **Live Monitoring:** The owner leaves `/dashboard/orders` open. A websocket listener subscribes to Postgres insert/update changes on the `orders` table. New orders trigger toast warnings and sound signals. The owner handles food prep states and changes payment markers to `paid` when the customer pays cash at the counter.

### 2. Customer Workflow
1. **QR Scanning:** Scanning the physical QR code redirects the device browser to the public menu URL. During loading, `recordQrScan()` executes asynchronously to increment scan telemetry.
2. **Item Selection:** The customer navigates menu items filtered by category. Standard/Growth plan menus render a cart system enabling customers to choose item quantities and customize special notes.
3. **Order Submission:** The checkout drawer prompts the customer for their table number and phone number. Clicking "Place Order" writes details to `orders` and `order_items` tables using a secure atomic transaction.
4. **WhatsApp Push:** An Edge Function triggers Authkey's Rest API to send a WhatsApp notification containing the order details, total amount, table identifier, and confirmation token.

---

## 5. API Layer & Integration Points

All database requests are centralized in [client/src/lib/api.ts](file:///d:/Code/mab/client/src/lib/api.ts).

### Core Client Database Interface

| Area | Function Signature | Description |
|---|---|---|
| **Auth** | `signUp(email, password)` | Registers new user session |
| | `signIn(email, password)` | authenticates with password |
| | `signOut()` | Destroys current auth token |
| **Restaurant** | `getMyRestaurants()` | Retrieves restaurants belonging to current user |
| | `getRestaurant(id)` | Fetches single restaurant profile |
| | `updateRestaurant(id, updates)` | Edits details (colors, images, subscription) |
| **Category** | `getCategories(restaurantId)` | Lists sorted categories for a restaurant |
| | `createCategory(restaurantId, data)` | Appends a new item category |
| **Product** | `getProducts(restaurantId)` | Pulls products, including veg/non-veg flag |
| | `createProduct(restaurantId, data)` | Creates a new food item with Cloudinary image |
| | `updateProduct(id, updates)` | Modifies product pricing/details |
| | `toggleProductAvailability(id)` | Toggles availability flag |
| **Orders** | `createOrder(restaurantId, orderData)` | Submits a customer order and order items |
| | `getOrders(restaurantId, status)` | Fetches history, grouped with order items |
| | `updateOrderStatus(orderId, status)` | Transitions prepare status |
| | `subscribeToOrders(restaurantId, cb)` | Configures real-time listener channel |
| **Analytics** | `recordQrScan(restaurantId)` | Logs telemetry scan |
| | `getAnalyticsData(restaurantId, date)`| Aggregates history for chart plots |

### External Integrations

#### 1. Cloudinary Upload Flow
Inside [client/src/lib/cloudinary.ts](file:///d:/Code/mab/client/src/lib/cloudinary.ts):
- Receives cropped blobs from the image cropper.
- Compresses files locally in the browser to reduce payload sizes.
- Submits file payloads via unsigned uploads using `FormData` directed at the Cloudinary server:
  `https://api.cloudinary.com/v1_1/{cloud_name}/image/upload`
- Returns optimized delivery URLs.

#### 2. Razorpay Subscriptions
Inside [client/src/components/subscription-guard.tsx](file:///d:/Code/mab/client/src/components/subscription-guard.tsx) and [client/src/pages/subscription.tsx](file:///d:/Code/mab/client/src/pages/subscription.tsx):
- Loads the Razorpay checkout script dynamically.
- Configures key details: amount (in paise), currency (INR), prefilled user metadata, and styling.
- On successful payment, captures the `razorpay_payment_id` and records the subscription details in the `restaurants` table.

#### 3. Authkey WhatsApp Notifications
Inside `supabase/functions/send-order-sms/index.ts`:
- Receives payload details (phone, orderToken, restaurantName, totalAmount, tableNumber).
- Formats phone numbers to match standard country prefix formats (+91 for India).
- Posts payload parameters to the Authkey HTTP console:
  `https://console.authkey.io/restapi/requestjson.php`

---

## 6. Styling, Design Tokens, & Themes

The application uses TailwindCSS v4 with CSS variable bindings for theme configurations, custom presets, and dark mode overrides.

### Core Variables (`client/src/index.css`)
Tailwind compiles theme configurations dynamically from variables declared on `:root`:
- `--primary`: HSL values representing the brand colors (Indigo/Blue `#2563EB`).
- `--background`: Light cool slate background color (`#F8FAFC`).
- `--radius`: Main corner border radius settings (Default `0.75rem`).
- `--font-heading`: Heading text mapping (Space Grotesk).
- `--font-sans`: Body typography (Inter).

### Theme Preset Configurations (`client/src/lib/theme-presets.ts`)
The application defines 9 distinct presets for digital menus:
1. **Classic Elegance:** Warm brown and gold tones.
2. **Modern Minimal:** Crisp blacks and bright oranges.
3. **Rustic Charm:** Deep earthy colors and greens.
4. **Ocean Breeze:** Bright blues and cyan shades.
5. **Nightlife:** Deep purples and neon pink highlights.
6. **Fresh Garden:** Rich leaf greens and golden accents.
7. **Spice Market:** Terracotta reds and warning oranges.
8. **Tokyo Night:** Dark slate backgrounds with hot pink accents.
9. **Default:** Standard clean slate indigo themes.

These color configurations are applied dynamically to the public menu page by converting hex values to CSS custom properties on the container node:
```typescript
style={{
  '--primary': activeTheme.primary,
  '--secondary': activeTheme.secondary,
  '--accent': activeTheme.accent,
  '--background': activeTheme.background,
} as React.CSSProperties}
```

---

## 7. Environment & Configuration

Environment configurations must be set up before compiling or building the application.

### Client Config Variables (`client/.env`)
Create `client/.env` based on `client/.env.example`:
```env
# Supabase Core Integration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anonymous_key

# Razorpay Subscriptions Payment Portal
VITE_RAZORPAY_KEY_ID=rzp_test_your_razorpay_key

# Cloudinary Storage
VITE_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_upload_preset_name
```

### Supabase CLI Settings (`supabase/config.toml`)
- Configures local database endpoints, authentication timeouts, storage buckets, and server port allocations.
- Sets up local development servers for Edge functions.

### Routing Redirect Rules (`vercel.json`)
Since this is a Single Page Application (SPA), all routing paths are rewritten to ensure the router (`wouter`) parses the request URL:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 8. Performance & Scalability Optimization Guide

Based on the [Scalability Optimizations Guide](file:///d:/Code/mab/docs/SCALABILITY_OPTIMIZATIONS.md) and [Tab Switch Fix](file:///d:/Code/mab/docs/TAB_SWITCH_LOADING_FIX.md):

### Redundant State Updates & Tab Refocus Fixes
- **Issue:** Under default settings, Supabase's `onAuthStateChange` triggers a new `INITIAL_SESSION` or `TOKEN_REFRESHED` event each time the browser tab regains focus, causing app-wide re-renders.
- **Fix:** Implemented `currentUserIdRef` tracking inside `AuthProvider` to intercept duplicate events. The application only resets authorization states when the user ID changes.

### Caching Strategy Recommendations
- **Public Menu Queries:** Wrap `api.getPublicMenu(restaurantId)` inside a TanStack Query hook with a custom `staleTime` of 5 minutes (`5 * 60 * 1000`) and a `gcTime` (garbage collection time) of 30 minutes. This prevents redundant database queries during high-traffic menu loads.
- **Dashboard Layout Queries:** Cache static restaurant profile data for up to 10 minutes to avoid querying the database on every dashboard view switch.

### Debouncing Recommendations
- **Menu Search Inputs:** Debounce character inputs by 300ms using a custom hook (`useDebouncedValue`) before triggering filter mutations, preventing UI lag.
- **Form Submissions:** Disable submit actions dynamically on API request pending state (`isPending`) to prevent duplicate entry creation on double-clicks.
