# Supabase Setup Guide for GradeSnap AI

## 1. Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Click "Start your project"
3. Create a new organization (if needed)
4. Create a new project:
   - **Name**: GradeSnap AI
   - **Database Password**: Choose a strong password
   - **Region**: Select closest to your location
   - Click "Create new project"

## 2. Get Your API Credentials

Once your project is created:

1. Go to **Settings** → **API**
2. Copy these values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public key** (starts with `eyJ...`)

## 3. Configure Your Local Environment

1. Open the `.env` file in your project root
2. Replace the placeholder values:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

## 4. Create Database Tables

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Copy and paste the entire content of `supabase-schema.sql`
4. Click "Run" to execute the SQL

This will create:
- `students` table (stores all student records and exam history)
- `answer_keys` table (stores answer keys per user)
- Row Level Security policies (ensures users only see their own data)
- Necessary indexes for performance

## 5. Enable Email Authentication

1. Go to **Authentication** → **Providers**
2. Make sure **Email** is enabled (it should be by default)
3. Optional: Configure email templates under **Email Templates**

## 6. Test Your Setup

1. Restart your development servers:
   ```bash
   npm start
   ```

2. Open http://localhost:5173
3. You should see the login/signup screen
4. Try creating an account
5. After logging in, your data will be automatically synced to Supabase

## 7. Verify Data in Supabase

1. Go to **Table Editor** in your Supabase dashboard
2. You should see the `students` and `answer_keys` tables
3. After scanning exams, check the tables to verify data is being saved

## Features Enabled

✅ **User Authentication** - Secure login/signup with email
✅ **Persistent Sessions** - Stay logged in across browser sessions
✅ **Real-time Sync** - All data automatically synced to cloud
✅ **Row Level Security** - Users only see their own data
✅ **Logout Functionality** - Clean sign out from Settings

## Troubleshooting

**Issue**: "Invalid API key" error
- **Solution**: Make sure you copied the `anon` key, not the `service_role` key

**Issue**: Can't sign up or login
- **Solution**: Check that Email auth is enabled in Supabase dashboard

**Issue**: Data not saving
- **Solution**: Verify the SQL schema was executed successfully in SQL Editor

**Issue**: Environment variables not loading
- **Solution**: Restart your dev servers after changing `.env` file
