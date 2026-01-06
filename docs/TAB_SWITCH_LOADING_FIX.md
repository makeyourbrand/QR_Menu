# Tab-Switch Loading Flash Fix

**Date:** January 7, 2026  
**Issue:** Loading screen ("Setting up your restaurant...") briefly flashing when returning to the browser tab

## Problem Description

When users switched to a different Chrome tab and returned, the dashboard would briefly show the loading screen for a few seconds before displaying the actual content.

## Root Cause Analysis

The issue had two contributing factors:

### 1. Supabase Auth Events on Tab Focus

Supabase automatically fires `INITIAL_SESSION` and `TOKEN_REFRESHED` auth events when a browser tab regains focus to re-validate the session. The auth context was blindly updating React state on every auth event, triggering unnecessary re-renders across the entire app.

### 2. Dashboard Missing Loading State Tracking

Unlike other pages (`profile.tsx`, `subscription.tsx`), the dashboard wasn't tracking the `isLoading` state from React Query, so it couldn't differentiate between "still fetching data" and "data exists but briefly empty during re-render."

## Solution

### File 1: `client/src/lib/auth-context.tsx`

Added a `useRef` to track the current user ID and only update state when the user **actually changes**:

```tsx
// Track current user ID to prevent unnecessary re-renders
// when Supabase fires INITIAL_SESSION on tab focus
const currentUserIdRef = useRef<string | null>(null);

// In onAuthStateChange callback:
const newUserId = session?.user?.id ?? null;

// Only update state if the user actually changed
if (newUserId !== currentUserIdRef.current || event === "SIGNED_OUT") {
  setSession(session);
  setUser(session?.user ?? null);
  currentUserIdRef.current = newUserId;

  // Clear cache only on actual user changes
  if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
    queryClient.clear();
  }
}
```

**Key changes:**

- Added `useRef` import from React
- Added `currentUserIdRef` to track the current user ID
- Wrapped state updates in a condition that checks if the user ID actually changed
- Moved `queryClient.clear()` inside the condition so it only runs on real sign-in/sign-out events

### File 2: `client/src/pages/dashboard.tsx`

Added `isLoading` tracking from the restaurants query:

```tsx
// Before:
const { data: restaurants = [] } = useQuery({...});
if (!restaurant) { /* show loading */ }

// After:
const { data: restaurants = [], isLoading } = useQuery({...});
if (isLoading || !restaurant) { /* show loading */ }
```

## Why This Works

1. **Auth context no longer triggers re-renders** when Supabase fires `INITIAL_SESSION`/`TOKEN_REFRESHED` events on tab focus (since the user ID hasn't changed)

2. **Dashboard properly distinguishes** between initial load (`isLoading: true`) and cached data that's momentarily empty during re-render

## Testing

1. Log into the dashboard
2. Switch to a different browser tab
3. Wait a few seconds
4. Return to the QR Menu tab
5. Verify: Dashboard content should appear immediately without the "Setting up your restaurant..." loading screen

## Related Files

- `client/src/lib/auth-context.tsx` - Auth state management
- `client/src/pages/dashboard.tsx` - Dashboard page component
- `client/src/lib/queryClient.ts` - React Query configuration (unchanged, but relevant context)
