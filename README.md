# 🍽️ QR Menu SaaS

A modern SaaS platform that helps small businesses digitize their restaurant menus with QR codes. Restaurant owners can create digital menus, generate QR codes, and let customers browse their offerings on any device.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.2-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ecf8e.svg)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Environment Setup](#environment-setup)
  - [Installation](#installation)
  - [Database Setup](#database-setup)
- [Development](#-development)
- [API Reference](#-api-reference)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### For Restaurant Owners

- **🏪 Restaurant Management** – Create and customize your restaurant profile with logo, banner, and social links
- **📋 Menu Management** – Full CRUD operations for categories and products
- **🖼️ Image Upload** – Cloudinary integration for product images with compression
- **📱 QR Code Generation** – Generate and download QR codes for your digital menu
- **💳 Subscription Plans** – Credits-based pricing with Razorpay integration
- **📊 Dashboard** – Overview of your restaurant and menu statistics

### For Customers

- **🍕 Public Menu Pages** – Beautiful, mobile-responsive menu viewing experience
- **🥗 Veg/Non-Veg Indicators** – Clear dietary indicators for all items
- **📂 Category Navigation** – Easy browsing through organized menu sections

---

## 🛠️ Tech Stack

### Frontend

| Technology                                            | Purpose                    |
| ----------------------------------------------------- | -------------------------- |
| [React 19](https://react.dev/)                        | UI Framework               |
| [TypeScript](https://www.typescriptlang.org/)         | Type Safety                |
| [Vite](https://vitejs.dev/)                           | Build Tool & Dev Server    |
| [TailwindCSS 4](https://tailwindcss.com/)             | Styling                    |
| [Radix UI](https://www.radix-ui.com/)                 | Accessible UI Components   |
| [Framer Motion](https://www.framer.com/motion/)       | Animations                 |
| [TanStack Query](https://tanstack.com/query)          | Server State Management    |
| [Wouter](https://github.com/molefrog/wouter)          | Routing                    |
| [React Hook Form](https://react-hook-form.com/) + Zod | Form Handling & Validation |

### Backend & Services

| Technology                            | Purpose                                 |
| ------------------------------------- | --------------------------------------- |
| [Supabase](https://supabase.com/)     | Auth, Database, Storage, Edge Functions |
| [Cloudinary](https://cloudinary.com/) | Image Hosting & Optimization            |
| [Razorpay](https://razorpay.com/)     | Payment Gateway                         |
| [Resend](https://resend.com/)         | Email Service (OTP)                     |

### Deployment

| Technology                              | Purpose          |
| --------------------------------------- | ---------------- |
| [Vercel](https://vercel.com/)           | Frontend Hosting |
| [Supabase Cloud](https://supabase.com/) | Backend Hosting  |

---

## 📁 Project Structure

```
Qrmenu_saas/
├── client/                    # Frontend application
│   ├── src/
│   │   ├── components/        # React components
│   │   │   ├── ui/           # Radix-based UI primitives (55+ components)
│   │   │   ├── layout.tsx    # Main layout wrapper
│   │   │   └── footer.tsx    # Footer component
│   │   ├── pages/            # Route pages
│   │   │   ├── auth.tsx      # Authentication (Login/Register/OTP)
│   │   │   ├── dashboard.tsx # Main dashboard
│   │   │   ├── menu-management.tsx  # Category & product management
│   │   │   ├── qr-code.tsx   # QR code generation & download
│   │   │   ├── public-menu.tsx      # Customer-facing menu
│   │   │   ├── subscription.tsx     # Plan management
│   │   │   ├── profile.tsx   # User profile & restaurant settings
│   │   │   ├── pricing.tsx   # Pricing page
│   │   │   └── ...           # Other pages (landing, terms, etc.)
│   │   ├── lib/              # Utilities & services
│   │   │   ├── api.ts        # API functions (CRUD operations)
│   │   │   ├── auth-context.tsx     # Authentication context
│   │   │   ├── supabase.ts   # Supabase client configuration
│   │   │   ├── cloudinary.ts # Image upload utilities
│   │   │   └── queryClient.ts       # TanStack Query config
│   │   ├── hooks/            # Custom React hooks
│   │   ├── assets/           # Static assets
│   │   ├── App.tsx          # Root component with routing
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Global styles
│   ├── public/              # Public static files
│   ├── .env.example         # Environment template
│   └── index.html           # HTML entry point
├── shared/                   # Shared code between frontend/backend
│   └── database.types.ts    # Auto-generated Supabase types
├── supabase/                # Supabase configuration
│   ├── config.toml          # Local development config
│   ├── migrations/          # Database migrations (10 files)
│   └── functions/           # Edge Functions
│       └── send-otp/        # OTP email sending function
├── docs/                    # Documentation
│   ├── RESEND_SETUP.md     # Email service setup guide
│   └── TAB_SWITCH_LOADING_FIX.md  # Bug fix documentation
├── package.json             # Dependencies & scripts
├── vite.config.ts          # Vite configuration
├── vercel.json             # Vercel deployment config
└── tsconfig.json           # TypeScript configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **npm** >= 9.x (or pnpm/yarn)
- **Supabase CLI** (for local development)
- **Git**

### Environment Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/your-org/Qrmenu_saas.git
   cd Qrmenu_saas
   ```

2. **Create environment file:**

   ```bash
   cp client/.env.example client/.env
   ```

3. **Configure environment variables in `client/.env`:**

   ```env
   # Supabase Configuration
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

   # Razorpay Configuration
   VITE_RAZORPAY_KEY_ID=rzp_test_xxxxx

   # Cloudinary Configuration
   VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
   VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_upload_preset
   ```

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5000`

### Database Setup

#### Option A: Use Supabase Cloud (Recommended for Production)

1. Create a project at [supabase.com](https://supabase.com)
2. Run migrations via the Supabase CLI:
   ```bash
   supabase link --project-ref your-project-ref
   supabase db push
   ```
3. Copy your project URL and anon key to `.env`

#### Option B: Local Development with Supabase CLI

```bash
# Start local Supabase
supabase start

# Apply migrations
supabase db reset

# View local dashboard
supabase status
```

---

## 💻 Development

### Available Scripts

| Script              | Description                           |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start development server on port 5000 |
| `npm run build`     | Build for production                  |
| `npm run preview`   | Preview production build locally      |
| `npm run check`     | TypeScript type checking              |
| `npm run gen:types` | Regenerate Supabase database types    |

### Generating Database Types

After modifying the database schema, regenerate TypeScript types:

```bash
npm run gen:types
```

This updates `shared/database.types.ts` with the latest schema.

### Code Style

- **Components**: Functional components with hooks
- **Styling**: TailwindCSS with custom design tokens in `index.css`
- **State**: TanStack Query for server state, React context for auth
- **Forms**: React Hook Form with Zod validation

---

## 📡 API Reference

The frontend communicates with Supabase directly. All API functions are in `client/src/lib/api.ts`.

### Authentication

| Function                  | Description            |
| ------------------------- | ---------------------- |
| `signUp(email, password)` | Register new user      |
| `signIn(email, password)` | Login existing user    |
| `signOut()`               | Logout current user    |
| `getCurrentUser()`        | Get authenticated user |

### Restaurants

| Function                        | Description                    |
| ------------------------------- | ------------------------------ |
| `getMyRestaurants()`            | Get current user's restaurants |
| `getRestaurant(id)`             | Get restaurant by ID           |
| `createRestaurant(data)`        | Create new restaurant          |
| `updateRestaurant(id, updates)` | Update restaurant details      |

### Categories

| Function                             | Description                      |
| ------------------------------------ | -------------------------------- |
| `getCategories(restaurantId)`        | List categories for a restaurant |
| `createCategory(restaurantId, data)` | Create new category              |
| `deleteCategory(id)`                 | Delete a category                |

### Products

| Function                            | Description                    |
| ----------------------------------- | ------------------------------ |
| `getProducts(restaurantId)`         | List products for a restaurant |
| `createProduct(restaurantId, data)` | Create new product             |
| `updateProduct(id, updates)`        | Update product details         |
| `toggleProductAvailability(id)`     | Toggle product availability    |
| `deleteProduct(id)`                 | Delete a product               |

### Public API

| Function                      | Description                        |
| ----------------------------- | ---------------------------------- |
| `getPublicMenu(restaurantId)` | Get public menu (no auth required) |

---

## 🌐 Deployment

### Vercel Deployment

The project is configured for Vercel deployment:

1. **Connect GitHub repo** to Vercel
2. **Configure environment variables** in Vercel dashboard
3. **Deploy** – Vercel will auto-build on push

Build settings are pre-configured in `vercel.json`:

- Build Command: `npm run build`
- Output Directory: `client/dist`
- Framework: Vite

### Supabase Edge Functions

Deploy Edge Functions:

```bash
supabase functions deploy send-otp
```

---

## 🤝 Contributing

### Branch Naming Convention

```
feature/description    # New features
fix/description       # Bug fixes
docs/description      # Documentation
refactor/description  # Code refactoring
```

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** changes: `git commit -m 'Add amazing feature'`
4. **Push** to branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Code Review Checklist

- [ ] TypeScript types are properly defined
- [ ] Components follow existing patterns
- [ ] TailwindCSS classes used (no inline styles)
- [ ] API functions handle errors appropriately
- [ ] Migrations run without errors

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## 📞 Support

- **Documentation**: Check the `/docs` folder for additional guides
- **Issues**: Open a GitHub issue for bugs or feature requests
- **Email**: Contact the maintainers for urgent issues

---

<p align="center">
  Built with ❤️ for small businesses going digital
</p>
