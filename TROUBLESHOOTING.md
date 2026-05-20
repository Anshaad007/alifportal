# TROUBLESHOOTING GUIDE - Fix Common Issues

## 🔴 "Nothing is Working" - Let's Fix It!

Follow these steps in order:

## Step 1: Verify You Have Node.js

```bash
node --version
# Should show v18 or higher

npm --version
# Should show 9.0 or higher
```

**If not installed:**
- Download from: https://nodejs.org/
- Install LTS version (v20 recommended)

---

## Step 2: Install Dependencies

```bash
cd alif-madrassa
npm install
```

**Common Error:** "Cannot find package.json"
**Fix:** Make sure you're in the `alif-madrassa` folder

**Common Error:** "EACCES: permission denied"
**Fix:** Run with sudo on Mac/Linux: `sudo npm install`

---

## Step 3: Update Firebase Configuration

Open `src/services/firebase.js` and replace:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",           // ← Replace this
  authDomain: "YOUR_AUTH_DOMAIN",   // ← Replace this
  projectId: "YOUR_PROJECT_ID",     // ← Replace this
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

**Where to get these:**
1. Go to https://console.firebase.google.com/
2. Click your project (or create one)
3. Click gear icon ⚙️ > Project settings
4. Scroll to "Your apps" section
5. Click `</>` (web icon)
6. Copy the config values

**Don't have a Firebase project?** See "No Firebase Setup Yet" below.

---

## Step 4: Run the Development Server

```bash
npm run dev
```

**Expected output:**
```
VITE v5.0.8  ready in 523 ms

➜  Local:   http://localhost:3000/
➜  Network: use --host to expose
```

**Common Error:** "Port 3000 already in use"
**Fix:** Kill the process on port 3000 or change port in `vite.config.js`

**Common Error:** "Failed to resolve import"
**Fix:** Delete `node_modules` folder and run `npm install` again

---

## Step 5: Open in Browser

Open: http://localhost:3000

You should see the login page!

---

## 🚨 Common Specific Errors & Fixes

### Error: "Firebase: No Firebase App '[DEFAULT]'"

**Cause:** Firebase not configured
**Fix:** 
1. Make sure you updated `src/services/firebase.js`
2. Check if all config values are filled
3. Restart dev server: `npm run dev`

### Error: "Firebase: Error (auth/invalid-api-key)"

**Cause:** Wrong API key
**Fix:** Double-check you copied the correct values from Firebase Console

### Error: "Cannot read properties of undefined (reading 'email')"

**Cause:** User not created in Firebase
**Fix:** See "Creating Test Users" section below

### Error: Build fails with "Failed to parse source"

**Cause:** Syntax error in code
**Fix:** 
1. Check browser console for specific file
2. Look for any typos in .jsx files
3. Make sure all imports are correct

### Error: Blank white screen

**Fix:**
1. Open browser console (F12)
2. Check for errors
3. Most common: Firebase config missing
4. Verify all files were created properly

---

## 🔧 No Firebase Setup Yet?

### Quick Firebase Setup (5 minutes):

1. **Go to Firebase Console:**
   https://console.firebase.google.com/

2. **Create Project:**
   - Click "Add project"
   - Name: "alif-madrassa-test"
   - Disable Google Analytics (optional)
   - Click "Create project"

3. **Enable Authentication:**
   - In left sidebar: Click "Authentication"
   - Click "Get started"
   - Click "Email/Password"
   - Toggle "Enable"
   - Click "Save"

4. **Enable Firestore:**
   - In left sidebar: Click "Firestore Database"
   - Click "Create database"
   - Select "Start in test mode"
   - Choose location (closest to you)
   - Click "Enable"

5. **Get Web Config:**
   - Click gear icon ⚙️ > Project settings
   - Scroll down to "Your apps"
   - Click `</>` (web icon)
   - App nickname: "Alif Madrassa Web"
   - Click "Register app"
   - Copy the config code
   - Update `src/services/firebase.js`

---

## 👤 Creating Test Users

### Method 1: Firebase Console (Easy)

1. Go to Firebase Console > Authentication
2. Click "Users" tab
3. Click "Add user"
4. Enter:
   - Email: `student@alif.com`
   - Password: `password123`
5. Click "Add user"
6. **Copy the User UID** (you'll need it)

7. Go to Firestore Database
8. Click "Start collection"
9. Collection ID: `users`
10. Document ID: (paste the UID)
11. Add fields:
    - Field: `email`, Type: string, Value: `student@alif.com`
    - Field: `role`, Type: string, Value: `student`
    - Field: `name`, Type: string, Value: `Test Student`
12. Click "Save"

13. Create another collection: `students`
14. Click "Add document"
15. Auto ID
16. Add fields:
    - `userId`: string: (paste the UID)
    - `studentId`: string: `STU001`
    - `name`: string: `Test Student`
    - `email`: string: `student@alif.com`
    - `planType`: string: `MONTHLY`
    - `subscriptionStart`: string: `2024-01-01T00:00:00.000Z`
    - `subscriptionEnd`: string: `2025-12-31T00:00:00.000Z`
    - `status`: string: `active`
    - `totalPaid`: number: `500`

17. Repeat for admin:
    - Email: `admin@alif.com`
    - Password: `admin123`
    - Role: `admin`

---

## 🧪 Testing the Application

### Test 1: Login as Student
1. Go to http://localhost:3000
2. Email: `student@alif.com`
3. Password: `password123`
4. Should see student dashboard ✅

### Test 2: Login as Admin
1. Logout (top right)
2. Email: `admin@alif.com`
3. Password: `admin123`
4. Should see admin dashboard ✅

---

## 🔍 Still Not Working?

### Check Browser Console

1. Open your browser
2. Press F12 (or right-click > Inspect)
3. Click "Console" tab
4. Look for red errors
5. Share the error message for specific help

### Check Terminal Output

Look for errors in the terminal where you ran `npm run dev`

### Common Console Errors:

**"Failed to fetch"**
- Check internet connection
- Verify Firebase config is correct

**"Permission denied"**
- Check Firestore rules
- Use "test mode" for development

**"Module not found"**
- Run `npm install` again
- Check if all dependencies installed

---

## 📋 Quick Checklist

Before asking for help, verify:

- [ ] Node.js 18+ installed
- [ ] npm install completed successfully
- [ ] Firebase project created
- [ ] Authentication enabled in Firebase
- [ ] Firestore enabled in Firebase
- [ ] Firebase config updated in code
- [ ] At least one test user created
- [ ] User has matching document in Firestore
- [ ] Dev server running (`npm run dev`)
- [ ] Browser shows login page
- [ ] Browser console checked for errors

---

## 🆘 Getting Help

If still stuck, provide:

1. **Error message** from browser console
2. **Error message** from terminal
3. **What step** you're stuck on
4. **What happens** when you try to login
5. **Screenshot** of the error (helpful!)

---

## 💡 Pro Tips

1. **Use Chrome/Firefox** - Better error messages
2. **Check Firebase Console** - Real-time error logs
3. **Start Simple** - Get login working first
4. **One Step at a Time** - Don't skip setup steps
5. **Clear Cache** - Sometimes helps: Ctrl+Shift+R

---

## ✅ Success Checklist

You know it's working when:

- ✅ No errors in terminal
- ✅ Login page shows
- ✅ Can login as student
- ✅ Dashboard shows with data
- ✅ Navigation works
- ✅ Can logout and login as admin

---

## 🎯 Next Steps After It Works

1. Add more test data in Firestore
2. Create courses
3. Add enrollments
4. Test all pages
5. Configure Razorpay for payments
6. Deploy to Firebase Hosting

---

**Still having issues?** Tell me:
- What error message you see
- What step you're on
- What happens when you try

I'll help you fix it! 🚀
