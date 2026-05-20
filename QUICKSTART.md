# Quick Start Guide - Alif Madrassa

Get your Islamic online madrassa portal up and running in 10 minutes!

## 🚀 Fast Track Setup

### 1. Clone and Install (2 minutes)

```bash
# If you have the files
cd alif-madrassa
npm install
```

### 2. Firebase Quick Setup (3 minutes)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create Project"
3. Name it "alif-madrassa" (or anything)
4. Enable Google Analytics (optional)
5. Click "Create Project"

### 3. Enable Firebase Services (2 minutes)

**Authentication:**
1. In Firebase Console, click "Authentication"
2. Click "Get Started"
3. Enable "Email/Password"

**Firestore:**
1. Click "Firestore Database"
2. Click "Create database"
3. Start in "test mode" (we'll add rules later)
4. Choose location (closest to you)

**Hosting:**
1. Click "Hosting"
2. Click "Get started"
3. Follow the prompts

### 4. Get Your Config (1 minute)

1. Click the gear icon (⚙️) > "Project settings"
2. Scroll down to "Your apps"
3. Click the web icon `</>`
4. Register app name: "Alif Madrassa Web"
5. Copy the config code

### 5. Update Configuration (2 minutes)

Open `src/services/firebase.js` and replace:

```javascript
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_AUTH_DOMAIN",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_STORAGE_BUCKET",
  messagingSenderId: "PASTE_YOUR_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID"
};
```

### 6. Run Locally!

```bash
npm run dev
```

Open `http://localhost:3000`

You'll see the login page! 🎉

---

## ✅ Create Your First Users

### Create Admin (via Firebase Console)

1. Go to Firebase Console > Authentication
2. Click "Add user"
3. Email: `admin@alif.com`
4. Password: `admin123`
5. Click "Add user"
6. **Copy the User UID!**

Now add to Firestore:
1. Go to Firestore Database
2. Click "Start collection"
3. Collection ID: `users`
4. Document ID: (paste the UID you copied)
5. Add fields:
   - `email` (string): `admin@alif.com`
   - `role` (string): `admin`
   - `name` (string): `Admin`
   - `createdAt` (string): `2024-01-01T00:00:00.000Z`
6. Save

### Create Student

Repeat for student:
- Email: `student@alif.com`
- Password: `password123`
- In Firestore `users`, add same fields but `role`: `student`

Then create `students` collection:
- Collection ID: `students`
- Document ID: Auto
- Fields:
  - `userId` (string): [paste student UID]
  - `studentId` (string): `STU001`
  - `name` (string): `Demo Student`
  - `email` (string): `student@alif.com`
  - `planType` (string): `MONTHLY`
  - `subscriptionStart` (string): `2024-01-01T00:00:00.000Z`
  - `subscriptionEnd` (string): `2025-12-31T00:00:00.000Z`
  - `status` (string): `active`
  - `totalPaid` (number): `500`

---

## 🎯 Test Your Portal

### Login as Student
1. Go to `http://localhost:3000`
2. Email: `student@alif.com`
3. Password: `password123`
4. You should see the student dashboard! ✅

### Login as Admin
1. Logout (top right)
2. Email: `admin@alif.com`
3. Password: `admin123`
4. You should see the admin dashboard! ✅

---

## 📦 Add Sample Data (Optional)

### Add a Course

In Firestore, create `courses` collection:
```json
{
  "courseName": "Islamic Ethics 101",
  "code": "IE101",
  "teacherId": "Ustadh Ahmad",
  "duration": "3 months",
  "description": "Introduction to Islamic moral principles"
}
```

### Enroll Student in Course

Create `enrollments` collection:
```json
{
  "studentId": "STU001",
  "courseId": "[COURSE_ID_FROM_ABOVE]",
  "progress": 45
}
```

### Add Attendance Record

Create `attendance` collection:
```json
{
  "studentId": "STU001",
  "courseId": "[COURSE_ID]",
  "courseName": "Islamic Ethics 101",
  "date": "2024-01-15T00:00:00.000Z",
  "status": "present"
}
```

### Add Marks

Create `marks` collection:
```json
{
  "studentId": "STU001",
  "courseId": "[COURSE_ID]",
  "courseName": "Islamic Ethics 101",
  "assignment": 20,
  "quiz": 18,
  "midExam": 35,
  "finalExam": 42,
}
```

---

## 🌐 Deploy to Production

When ready to go live:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize (if not done)
firebase init

# Build
npm run build

# Deploy!
firebase deploy
```

Your app will be live at: `https://YOUR_PROJECT_ID.web.app`

---

## 🔒 Secure Your App (Important!)

Before production:

1. **Deploy Firestore Rules:**
```bash
firebase deploy --only firestore:rules
```

2. **Change Default Passwords:**
   - Admin password: Change from `admin123`
   - Student password: Change from `password123`

3. **Add Razorpay Keys:**
   - Sign up at [razorpay.com](https://razorpay.com)
   - Get API keys
   - Update in `src/services/razorpay.js`

---

## 📱 Next Steps

✅ Customize the design colors in `tailwind.config.js`
✅ Add your madrassa logo
✅ Create more courses
✅ Invite actual students
✅ Configure payment gateway
✅ Set up email notifications
✅ Deploy Cloud Functions

---

## 🆘 Quick Troubleshooting

**Can't login?**
- Check if user exists in Authentication
- Check if user role is set in Firestore `users` collection

**Dashboard is empty?**
- Add sample data as shown above
- Check Firestore rules (use test mode initially)

**Build fails?**
- Run `npm install` again
- Delete `node_modules` and reinstall

**Firebase errors?**
- Check if you copied config correctly
- Verify all Firebase services are enabled

---

## 🎓 Learning Resources

- Watch the Firebase quickstart: [firebase.google.com/docs](https://firebase.google.com/docs)
- React basics: [react.dev](https://react.dev)
- Firestore queries: [firebase.google.com/docs/firestore](https://firebase.google.com/docs/firestore)

---

**Congratulations!** 🎉 You now have a working Islamic online madrassa portal!

Need help? Check `README.md` for detailed documentation.

---

Built with ❤️ for Islamic education
