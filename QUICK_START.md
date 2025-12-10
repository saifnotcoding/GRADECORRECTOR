# 🚀 Quick Start Checklist

## Step 1: Supabase Setup (5 minutes)

- [ ] Go to [supabase.com](https://supabase.com) and create account
- [ ] Create new project (name: GradeSnap AI)
- [ ] Wait for project to be ready (~2 minutes)
- [ ] Go to Settings → API
- [ ] Copy Project URL
- [ ] Copy anon public key

## Step 2: Local Configuration (2 minutes)

- [ ] Open `.env` file in project root
- [ ] Replace `VITE_SUPABASE_URL` with your Project URL
- [ ] Replace `VITE_SUPABASE_ANON_KEY` with your anon key
- [ ] Save the file

## Step 3: Database Setup (1 minute)

- [ ] In Supabase dashboard, go to SQL Editor
- [ ] Click "New query"
- [ ] Open `supabase-schema.sql` from project
- [ ] Copy entire content
- [ ] Paste into Supabase SQL Editor
- [ ] Click "Run" button
- [ ] Verify: Go to Table Editor, you should see `students` and `answer_keys` tables

## Step 4: Start Application (1 minute)

- [ ] Open terminal in project directory
- [ ] Run: `npm start`
- [ ] Wait for both servers to start
- [ ] Open browser to http://localhost:5173 (or 5174 if port conflict)

## Step 5: Test Everything (5 minutes)

### Test Authentication
- [ ] You should see the login/register screen
- [ ] Click "Sign Up" tab
- [ ] Enter your email, password, and full name
- [ ] Click "Create Account"
- [ ] You should be logged in and see the dashboard

### Test Exam Creation
- [ ] Click "New Exam" on dashboard
- [ ] Enter exam name (e.g., "Math Quiz 1")
- [ ] Set answer key for 10 questions
- [ ] Click "Start Scanning"

### Test Scanning
- [ ] Use camera or upload an answer sheet image
- [ ] Verify detected answers are shown
- [ ] Enter Student ID and Name
- [ ] Click "Confirm & Scan Next" or "Save & Finish"

### Test Data Persistence
- [ ] Go to Supabase → Table Editor
- [ ] Click on `students` table
- [ ] You should see your student record!
- [ ] Check the `history` column (JSONB) for exam data

### Test Settings & Logout
- [ ] Click Settings icon (top right on dashboard)
- [ ] Verify your email and name are displayed
- [ ] Check data sync status shows correct counts
- [ ] Click "Sign Out"
- [ ] Confirm logout
- [ ] You should be back at login screen

### Test Session Persistence
- [ ] Login again with same credentials
- [ ] Your students and data should still be there!
- [ ] Close browser completely
- [ ] Open again and go to http://localhost:5173
- [ ] You should still be logged in (session persisted)

## ✅ Success Criteria

If all the above work, you have:
- ✅ Secure authentication
- ✅ Cloud data storage
- ✅ Persistent sessions
- ✅ Working OCR scanning
- ✅ Beautiful UI
- ✅ Auto-sync to Supabase

## 🆘 Troubleshooting

**Issue**: "Invalid API key"
- Check you copied the `anon` key (not service_role)
- Verify no extra spaces in .env file
- Restart servers after changing .env

**Issue**: Login/Register not working
- Check Supabase → Authentication → Providers
- Verify Email is enabled
- Check browser console for errors

**Issue**: Data not syncing
- Verify SQL schema was executed successfully
- Check RLS policies are created
- Check browser network tab for 401/403 errors

**Issue**: Can't scan images
- Make sure server is running (check terminal)
- API server should be on port 3000
- Check OpenRouter API is working

## 📞 Need Help?

Check these files:
- `SUPABASE_SETUP.md` - Detailed Supabase instructions
- `IMPLEMENTATION_SUMMARY.md` - What was built
- `README.md` - Full project documentation
