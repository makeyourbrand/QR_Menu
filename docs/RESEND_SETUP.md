# Resend Email Setup Guide

This guide walks you through setting up Resend for OTP email verification in the signup flow.

## What is Resend?

Resend is a modern email API for developers. We use it to send OTP verification codes to users during signup.

## Step 1: Create a Resend Account

1. Go to [resend.com](https://resend.com)
2. Click "Start Building" or "Sign Up"
3. Create an account using GitHub or email

## Step 2: Get Your API Key

1. After logging in, go to the [API Keys page](https://resend.com/api-keys)
2. Click "Create API Key"
3. Give it a name like `menuqr-production`
4. Select permissions: **Sending access** (Full access if you want to manage domains later)
5. Click "Add"
6. **Copy the API key immediately** - you won't be able to see it again!

The API key looks like: `re_xxxxxxxxxx_xxxxxxxxxxxxxxxxxxxx`

## Step 3: Add API Key to Supabase

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **Project Settings** → **Edge Functions**
4. Scroll down to **Edge Function Secrets**
5. Click "Add new secret"
6. Add the following:
   - **Name:** `RESEND_API_KEY`
   - **Value:** Your Resend API key (the `re_xxx...` value)
7. Click "Save"

## Step 4: Configure Sender Domain (Optional but Recommended)

By default, Resend uses `onboarding@resend.dev` as the sender. For production, you should verify your own domain:

1. In Resend dashboard, go to [Domains](https://resend.com/domains)
2. Click "Add Domain"
3. Enter your domain (e.g., `yourdomain.com`)
4. Add the DNS records Resend provides to your domain registrar
5. Wait for verification (usually a few minutes)
6. Once verified, update the Edge Function to use your domain:

```typescript
// In send-otp/index.ts, change:
from: "MenuQR <onboarding@resend.dev>"

// To:
from: "MenuQR <noreply@yourdomain.com>"
```

## Testing the Setup

1. Start your development server
2. Go to the signup page (`/auth?mode=register`)
3. Fill in the registration form
4. Click "Create Account"
5. Check your email for the OTP code
6. Enter the 6-digit code to complete registration

## Troubleshooting

### "Email service not configured" error

- The `RESEND_API_KEY` secret is not set in Supabase
- Double-check the secret name is exactly `RESEND_API_KEY`

### "Failed to send email" error

- Check the Resend dashboard for error logs
- Verify your API key is valid and has sending permissions
- Check if you've exceeded the free tier limits

### OTP not received

- Check spam/junk folder
- Verify the email address is correct
- Check Resend dashboard → Emails to see delivery status

### "Invalid OTP" error

- OTP expires after 10 minutes
- Make sure you're entering the most recent code
- Click "Resend Code" to get a new OTP

## Resend Free Tier Limits

- **3,000 emails/month** free
- **100 emails/day** limit
- Single sender domain

For higher limits, check [Resend Pricing](https://resend.com/pricing).

## Edge Functions Deployed

| Function | Purpose |
|----------|---------|
| `send-otp` | Generates and sends OTP to user's email |
| `verify-otp` | Verifies OTP and creates user account with 1-month free trial |

## Security Notes

- OTPs expire after 10 minutes
- Only one active OTP per email address
- Failed OTPs are logged for security monitoring
- Passwords are never stored in plain text

## Need Help?

- [Resend Documentation](https://resend.com/docs)
- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
