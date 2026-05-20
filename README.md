# Alif Online Moral Madrassa - Academic Student Portal

A complete production-ready Islamic online madrassa web application with student portal, admin panel, course management, fee subscription system, exam tracking, and payment integration.

## 🎯 Features

### Student Portal
- **Dashboard**: Overview of subscription, courses, attendance, and grades
- **Course Management**: View enrolled courses, watch video lessons, download notes
- **Fee & Subscription System**: Monthly/Quarterly/Yearly plans with Razorpay integration
- **Attendance Tracking**: View attendance records and statistics
- **Exams & Marks**: Track quiz, assignment, mid-term, and final exam scores
- **PDF Reports**: Generate and download academic reports

### Admin Panel
- Manage students, courses, and enrollments
- Track attendance and enter marks
- View payment records
- Post announcements
- Generate reports

### Technical Features
- Role-based authentication (Student/Admin)
- Subscription management with grace period
- Automated expiry checks via Cloud Functions
- Secure Firestore rules
- Razorpay payment integration
- PDF report generation
- Responsive Islamic-themed UI

## 🧱 Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, React Router
- **Backend**: Firebase (Authentication, Firestore, Cloud Functions, Hosting)
- **Payments**: Razorpay
- **Charts**: Chart.js, react-chartjs-2
- **PDF**: jsPDF, jspdf-autotable
- **Date Handling**: date-fns

## 📦 Project Structure

```
alif-madrassa/
├── src/
│   ├── components/
│   │   ├── Layout.jsx              # Main layout with sidebar
│   │   └── ProtectedRoute.jsx      # Route protection component
│   ├── contexts/
│   │   └── AuthContext.jsx         # Authentication context
│   ├── pages/
│   │   ├── Login.jsx               # Login page
│   │   ├── student/                # Student pages
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Courses.jsx
│   │   │   ├── Fees.jsx
│   │   │   ├── Attendance.jsx
│   │   │   ├── Marks.jsx
│   │   │   └── Reports.jsx
│   │   └── admin/                  # Admin pages
│   │       └── Dashboard.jsx
│   ├── services/
│   │   ├── firebase.js             # Firebase configuration
│   │   └── razorpay.js             # Razorpay integration
│   ├── utils/
│   │   ├── subscription.js         # Subscription utilities
│   │   └── pdfGenerator.js         # PDF generation
│   ├── App.jsx                     # Main app component
│   ├── main.jsx                    # Entry point
│   └── index.css                   # Styles
├── functions/
│   ├── index.js                    # Cloud Functions
│   └── package.json
├── firebase.json                   # Firebase configuration
├── firestore.rules                 # Security rules
├── package.json
└── README.md

```

## 🚀 Setup Instructions

### 1. Prerequisites

- Node.js 18+ installed
- Firebase account
- Razorpay account (for payments)

### 2. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Authentication (Email/Password)
4. Enable Firestore Database
5. Enable Cloud Functions
6. Enable Hosting

### 3. Get Firebase Configuration

1. In Firebase Console, go to Project Settings
2. Scroll to "Your apps" and click Web icon
3. Register your app and copy the configuration
4. Update `src/services/firebase.js` with your config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Razorpay Setup

1. Sign up at [Razorpay](https://razorpay.com/)
2. Get your API Key from Dashboard
3. Update `src/services/razorpay.js`:

```javascript
key: 'YOUR_RAZORPAY_KEY_ID'
```

### 5. Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install Cloud Functions dependencies
cd functions
npm install
cd ..
```

### 6. Firebase CLI Setup

```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init

# Select:
# - Firestore
# - Functions
# - Hosting
```

### 7. Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### 8. Create Initial Admin User

In Firebase Console > Authentication > Users, manually add:
- Email: admin@alif.com
- Password: admin123

Then in Firestore, create a document in `users` collection:
```json
{
  "email": "admin@alif.com",
  "role": "admin",
  "name": "Admin",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

### 9. Create Demo Student

In Firebase Console > Authentication, add:
- Email: student@alif.com
- Password: password123

Then create documents in Firestore:

**users collection:**
```json
{
  "email": "student@alif.com",
  "role": "student",
  "name": "Demo Student",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

**students collection:**
```json
{
  "userId": "[USER_UID_FROM_AUTH]",
  "studentId": "STU001",
  "name": "Demo Student",
  "email": "student@alif.com",
  "planType": "MONTHLY",
  "subscriptionStart": "2024-01-01T00:00:00.000Z",
  "subscriptionEnd": "2025-12-31T00:00:00.000Z",
  "status": "active",
  "totalPaid": 500
}
```

## 🏃 Running Locally

```bash
# Start development server
npm run dev

# Open browser to http://localhost:3000
```

## 📱 Demo Credentials

**Student:**
- Email: student@alif.com
- Password: password123

**Admin:**
- Email: admin@alif.com
- Password: admin123

## 🌐 Deployment

### Deploy to Firebase Hosting

```bash
# Build the project
npm run build

# Deploy to Firebase
firebase deploy
```

### Deploy Cloud Functions

```bash
# Deploy only functions
firebase deploy --only functions

# Or deploy everything
npm run deploy
```

Your app will be live at: `https://YOUR_PROJECT_ID.web.app`

## 📊 Firestore Database Structure

### Collections

**users**
- id (auto)
- email: string
- role: "student" | "admin"
- name: string
- createdAt: timestamp

**students**
- id (auto)
- userId: reference to users
- studentId: string
- name: string
- email: string
- planType: "MONTHLY" | "QUARTERLY" | "YEARLY"
- subscriptionStart: timestamp
- subscriptionEnd: timestamp
- status: "active" | "grace" | "expired"
- totalPaid: number

**courses**
- id (auto)
- courseName: string
- code: string
- teacherId: string
- duration: string
- description: string

**enrollments**
- id (auto)
- studentId: reference
- courseId: reference
- progress: number (0-100)

**attendance**
- id (auto)
- studentId: reference
- courseId: reference
- courseName: string
- date: timestamp
- status: "present" | "absent"

**marks**
- id (auto)
- studentId: reference
- courseId: reference
- courseName: string
- assignment: number
- quiz: number
- midExam: number
- finalExam: number

**payments**
- id (auto)
- studentId: reference
- userId: reference
- amount: number
- planType: string
- paymentDate: timestamp
- transactionId: string
- status: "completed" | "pending"

**announcements**
- id (auto)
- title: string
- message: string
- createdAt: timestamp

## 🔐 Security Features

- Role-based Firestore security rules
- Protected routes based on user role
- Subscription status validation
- Secure payment verification via Cloud Functions
- Input validation and sanitization

## 💰 Subscription Plans

| Plan | Duration | Price |
|------|----------|-------|
| Monthly | 30 days | ₹500 |
| 3-Month | 90 days | ₹1,350 |
| Yearly | 365 days | ₹5,000 |

**Grace Period**: 5 days after expiry

## 🎨 UI/UX Features

- Clean Islamic design with green color theme
- Fully responsive (mobile, tablet, desktop)
- Smooth animations and transitions
- Professional academic look
- Accessible and user-friendly

## 🔄 Cloud Functions

1. **checkSubscriptionStatus**: Runs daily to update subscription statuses
2. **verifyPayment**: Validates Razorpay payments
3. **sendExpiryNotifications**: Sends warnings 7 days before expiry

## 📝 Environment Variables

Create `.env` file for local development:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_RAZORPAY_KEY=your_razorpay_key
```

## 🐛 Troubleshooting

**Issue**: Firebase config error
- Solution: Ensure firebase.js has correct configuration

**Issue**: Payment not working
- Solution: Check Razorpay key and test mode

**Issue**: Cloud Functions not running
- Solution: Deploy functions and check Firebase Console logs

**Issue**: Subscription status not updating
- Solution: Trigger Cloud Function manually or wait for scheduled run

## 📚 Future Enhancements

- Email/SMS notifications
- Video conferencing integration
- Assignment submission system
- Quiz builder
- Certificate generation
- Mobile app (React Native)
- Multiple language support
- Advanced analytics

## 🤝 Contributing

This is a production-ready template. Customize as needed for your madrassa.

## 📄 License

MIT License - Free to use and modify

## 💬 Support

For issues and questions, please check the code comments or Firebase documentation.

---

Built with ❤️ for Islamic education
