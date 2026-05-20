# 🚀 SIMPLE INSTALLATION GUIDE

## Before You Start

You need:
1. Computer with Windows/Mac/Linux
2. Internet connection
3. 30 minutes

---

## Step 1: Install Node.js (5 minutes)

### Download Node.js
1. Go to: https://nodejs.org/
2. Click the big green button (LTS version)
3. Download and install
4. Restart your computer

### Verify Installation
Open terminal/command prompt and type:
```bash
node --version
```
Should show: `v20.x.x` or similar

---

## Step 2: Get the Project Files (1 minute)

You should already have the `alif-madrassa` folder.

Open terminal and go to the project:
```bash
cd path/to/alif-madrassa
```

**Windows Example:**
```bash
cd C:\Users\YourName\Downloads\alif-madrassa
```

**Mac/Linux Example:**
```bash
cd ~/Downloads/alif-madrassa
```

---

## Step 3: Install Dependencies (3 minutes)

In the terminal, run:
```bash
npm install
```

Wait for it to finish. You'll see lots of text scrolling - that's normal!

**If you see errors:**
- Try: `npm install --legacy-peer-deps`
- Or: Delete `package-lock.json` and try `npm install` again

---

## Step 4: Create Firebase Project (10 minutes)

### 4.1 Go to Firebase
Open browser: https://console.firebase.google.com/

### 4.2 Create Project
1. Click "Add project"
2. Project name: `alif-madrassa-test`
3. Click "Continue"
4. Disable Google Analytics (toggle off)
5. Click "Create project"
6. Wait... then click "Continue"

### 4.3 Enable Authentication
1. In left menu, click "Authentication"
2. Click "Get started"
3. Click "Email/Password"
4. Toggle ON the first switch (Email/Password)
5. Click "Save"

### 4.4 Enable Firestore
1. In left menu, click "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (radio button)
4. Click "Next"
5. Choose location closest to you
6. Click "Enable"
7. Wait for it to create...

### 4.5 Get Configuration
1. Click the gear icon ⚙️ (top left, next to "Project Overview")
2. Click "Project settings"
3. Scroll down to "Your apps"
4. Click the `</>` icon (looks like code brackets)
5. App nickname: `Alif Web`
6. Click "Register app"
7. You'll see a code block with config - **COPY THIS!**

It looks like:
```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "alif-madrassa-test.firebaseapp.com",
  projectId: "alif-madrassa-test",
  // ... more lines
};
```

---

## Step 5: Update Firebase Config (2 minutes)

### Open the project in a code editor:
- **VS Code** (recommended): https://code.visualstudio.com/
- **Notepad++** (Windows)
- **TextEdit** (Mac)
- Any text editor

### Update the file:
1. Open: `src/services/firebase.js`
2. Find this section:
```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  // ...
};
```

3. Replace it with YOUR config from Firebase (the one you copied)
4. Save the file (Ctrl+S or Cmd+S)

**Example of what it should look like after:**
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyAbc123...",  // ← Real values, not YOUR_API_KEY
  authDomain: "alif-madrassa-test.firebaseapp.com",
  projectId: "alif-madrassa-test",
  storageBucket: "alif-madrassa-test.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

---

## Step 6: Run the App! (1 minute)

In terminal, run:
```bash
npm run dev
```

You should see:
```
VITE v5.0.8  ready in 523 ms

➜  Local:   http://localhost:3000/
```

**Open browser to:** http://localhost:3000

You should see a login page! 🎉

---

## Step 7: Create Test Users (5 minutes)

### Create Student User

1. Go back to Firebase Console
2. Click "Authentication" (left menu)
3. Click "Users" tab
4. Click "Add user" button
5. Fill in:
   - **Email:** `student@alif.com`
   - **Password:** `password123`
6. Click "Add user"
7. **IMPORTANT:** Copy the "User UID" (looks like: `xYz123AbC...`)

### Add to Firestore

1. Click "Firestore Database" (left menu)
2. Click "Start collection"
3. Collection ID: `users`
4. Click "Next"
5. Document ID: (paste the UID you copied)
6. Add these fields (click "Add field" button):

| Field | Type | Value |
|-------|------|-------|
| email | string | student@alif.com |
| role | string | student |
| name | string | Test Student |

7. Click "Save"

### Create Student Profile

1. Still in Firestore, click "Start collection"
2. Collection ID: `students`
3. Document ID: (leave as Auto-ID)
4. Add these fields:

| Field | Type | Value |
|-------|------|-------|
| userId | string | (paste the student UID again) |
| studentId | string | STU001 |
| name | string | Test Student |
| email | string | student@alif.com |
| planType | string | MONTHLY |
| subscriptionStart | string | 2024-01-01T00:00:00.000Z |
| subscriptionEnd | string | 2025-12-31T00:00:00.000Z |
| status | string | active |
| totalPaid | number | 500 |

5. Click "Save"

### Create Admin User (Optional)

Repeat the same process:
- Email: `admin@alif.com`
- Password: `admin123`
- Role: `admin` (in users collection)
- No need for students collection entry

---

## Step 8: Test Login! (1 minute)

1. Go to http://localhost:3000
2. Login with:
   - Email: `student@alif.com`
   - Password: `password123`
3. You should see the dashboard! 🎊

---

## ✅ Success Checklist

- [ ] Node.js installed
- [ ] npm install completed
- [ ] Firebase project created
- [ ] Authentication enabled
- [ ] Firestore enabled
- [ ] Firebase config updated in code
- [ ] Test user created
- [ ] App running on localhost:3000
- [ ] Successfully logged in

---

## 🆘 Having Problems?

### The app won't start
- Make sure you ran `npm install`
- Check if port 3000 is free
- Look for error messages in terminal

### Can't login
- Did you create the user in Firebase Authentication?
- Did you add the user document in Firestore?
- Check if email/password match exactly

### Blank screen after login
- Check browser console (F12) for errors
- Make sure Firebase config is correct
- Verify user has 'role' field in Firestore

### Still stuck?
Open **TROUBLESHOOTING.md** for detailed help!

---

## 🎯 What to Do Next

Once you have it running:

1. **Explore the App**
   - Check all student pages
   - Create an admin account
   - Look at the different features

2. **Add More Data**
   - Create courses in Firestore
   - Add enrollments
   - Add sample attendance records
   - Add sample marks

3. **Customize**
   - Change colors in `tailwind.config.js`
   - Update madrassa name
   - Add your logo

4. **Deploy**
   - When ready, follow DEPLOYMENT.md
   - Deploy to Firebase Hosting
   - Share with students!

---

## 📚 Documentation Files

- **TROUBLESHOOTING.md** - Fix common problems
- **QUICKSTART.md** - Quick overview
- **DEPLOYMENT.md** - How to deploy online
- **README.md** - Full documentation

---

**Congratulations!** 🎉 You've set up your Islamic online madrassa portal!

Need more help? Read the troubleshooting guide or check the code comments.

Barakallahu Feekum! 🌟
