# Deployment Guide - Alif Madrassa

## Pre-Deployment Checklist

- [ ] Firebase project created
- [ ] Firebase configuration updated in `src/services/firebase.js`
- [ ] Razorpay API key updated in `src/services/razorpay.js`
- [ ] Dependencies installed (`npm install`)
- [ ] Firebase CLI installed (`npm install -g firebase-tools`)
- [ ] Logged into Firebase (`firebase login`)

## Step-by-Step Deployment

### 1. Initialize Firebase

```bash
firebase init
```

Select:
- ✓ Firestore
- ✓ Functions
- ✓ Hosting

Configuration:
- Firestore rules: `firestore.rules`
- Functions: Node 18, JavaScript
- Hosting public directory: `dist`
- Single-page app: Yes
- GitHub deployment: No

### 2. Build the Application

```bash
npm run build
```

This creates an optimized production build in the `dist` folder.

### 3. Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

Verify in Firebase Console > Firestore > Rules that rules are updated.

### 4. Deploy Cloud Functions

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

Verify in Firebase Console > Functions that functions are deployed.

### 5. Deploy Hosting

```bash
firebase deploy --only hosting
```

Your app is now live at: `https://YOUR_PROJECT_ID.web.app`

### 6. Deploy Everything at Once

```bash
npm run deploy
```

Or manually:

```bash
firebase deploy
```

## Post-Deployment Setup

### 1. Create Admin User

In Firebase Console:
1. Go to Authentication > Users
2. Add user:
   - Email: admin@alif.com
   - Password: admin123 (change this!)
3. Note the UID

In Firestore:
1. Go to Firestore Database
2. Create collection: `users`
3. Add document with UID as ID:
```json
{
  "email": "admin@alif.com",
  "role": "admin",
  "name": "Admin",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. Create Demo Student

In Authentication, add:
- Email: student@alif.com
- Password: password123

In Firestore `users` collection:
```json
{
  "email": "student@alif.com",
  "role": "student",
  "name": "Demo Student",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

In Firestore `students` collection:
```json
{
  "userId": "USER_UID_HERE",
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

### 3. Add Sample Course

In Firestore `courses` collection:
```json
{
  "courseName": "Islamic Ethics",
  "code": "IE101",
  "teacherId": "Ustadh Ahmad",
  "duration": "3 months",
  "description": "Introduction to Islamic moral principles and ethics"
}
```

### 4. Add Sample Enrollment

In Firestore `enrollments` collection:
```json
{
  "studentId": "STU001",
  "courseId": "COURSE_ID_HERE",
  "progress": 45
}
```

## Testing Deployment

1. Open: `https://YOUR_PROJECT_ID.web.app`
2. Login with student credentials
3. Verify:
   - Dashboard loads
   - Courses display
   - Attendance shows
   - Fees page accessible
4. Login with admin credentials
5. Verify admin panel access

## Environment-Specific Configurations

### Development
```bash
npm run dev
```

### Staging
```bash
firebase use staging
npm run build
firebase deploy
```

### Production
```bash
firebase use production
npm run build
firebase deploy
```

## Custom Domain Setup

1. In Firebase Console > Hosting
2. Click "Add custom domain"
3. Enter your domain (e.g., madrassa.example.com)
4. Follow DNS configuration steps
5. Wait for SSL certificate provisioning (up to 24 hours)

## Monitoring & Maintenance

### View Logs

```bash
# View hosting logs
firebase hosting:channel:list

# View function logs
firebase functions:log

# View Firestore usage
# Check Firebase Console > Firestore > Usage
```

### Update Application

```bash
# Make changes to code
git pull origin main

# Build and deploy
npm run build
firebase deploy
```

### Rollback Deployment

```bash
# View previous deployments
firebase hosting:channel:list

# Rollback to previous version
# (Manual in Firebase Console > Hosting > Release history)
```

## Cost Optimization

### Free Tier Limits
- Firestore: 1 GB storage, 50K reads/day, 20K writes/day
- Functions: 125K invocations/month, 40K GB-seconds
- Hosting: 10 GB storage, 360 MB/day transfer
- Authentication: Unlimited

### Optimization Tips
1. Use Firestore queries efficiently
2. Implement caching for frequently accessed data
3. Optimize images and assets
4. Use Cloud Functions sparingly
5. Monitor usage in Firebase Console

## Security Checklist

- [ ] Firestore rules deployed and tested
- [ ] Authentication enabled
- [ ] Admin credentials changed from defaults
- [ ] Razorpay keys are production keys (not test)
- [ ] HTTPS enforced (automatic with Firebase Hosting)
- [ ] Rate limiting configured for Cloud Functions
- [ ] Input validation implemented

## Backup Strategy

### Automated Backups
1. In Firebase Console > Firestore
2. Enable daily backups (Blaze plan required)
3. Configure backup location

### Manual Backup
```bash
# Export Firestore data
firebase firestore:export gs://YOUR_BUCKET/backups/$(date +%Y%m%d)
```

## Troubleshooting

**Issue**: Build fails
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

**Issue**: Functions not deploying
```bash
# Check Node version
node --version  # Should be 18+

# Redeploy
cd functions
npm install
cd ..
firebase deploy --only functions
```

**Issue**: 403 Forbidden errors
- Check Firestore rules
- Verify user authentication
- Check user role in Firestore

**Issue**: Payment not working
- Verify Razorpay API key
- Check payment gateway mode (test vs live)
- Check browser console for errors

## Support & Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Razorpay Documentation](https://razorpay.com/docs/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

---

For questions or issues, check the code comments or Firebase Console logs.
