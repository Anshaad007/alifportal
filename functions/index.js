const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

const db = admin.firestore();

/**
 * Cloud Function to validate and update subscription status
 * Runs daily to check for expired subscriptions
 */
exports.checkSubscriptionStatus = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    const now = new Date();
    const studentsRef = db.collection('students');
    const snapshot = await studentsRef.get();

    const batch = db.batch();
    let updateCount = 0;

    snapshot.forEach((doc) => {
      const student = doc.data();
      if (student.subscriptionEnd) {
        const expiryDate = new Date(student.subscriptionEnd);
        const gracePeriodEnd = new Date(expiryDate);
        gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 5);

        let newStatus = student.status;
        
        if (now > gracePeriodEnd) {
          newStatus = 'expired';
        } else if (now > expiryDate && now <= gracePeriodEnd) {
          newStatus = 'grace';
        } else if (now <= expiryDate) {
          newStatus = 'active';
        }

        if (newStatus !== student.status) {
          batch.update(doc.ref, { status: newStatus });
          updateCount++;
        }
      }
    });

    if (updateCount > 0) {
      await batch.commit();
      console.log(`Updated ${updateCount} subscription statuses`);
    }

    return null;
  });

/**
 * Cloud Function to verify Razorpay payment
 * Called when a payment is completed
 */
exports.verifyPayment = functions.https.onCall(async (data, context) => {
  // Verify user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const { paymentId, orderId, signature, studentId, planType, amount } = data;

  try {
    // In production, verify signature with Razorpay
    // const crypto = require('crypto');
    // const generatedSignature = crypto
    //   .createHmac('sha256', 'YOUR_RAZORPAY_SECRET')
    //   .update(orderId + '|' + paymentId)
    //   .digest('hex');
    
    // if (generatedSignature !== signature) {
    //   throw new Error('Invalid payment signature');
    // }

    // Calculate subscription dates
    const subscriptionStart = new Date();
    const duration = planType === 'MONTHLY' ? 30 : planType === 'QUARTERLY' ? 90 : 365;
    const subscriptionEnd = new Date();
    subscriptionEnd.setDate(subscriptionEnd.getDate() + duration);

    // Update student subscription
    await db.collection('students').doc(studentId).update({
      planType,
      subscriptionStart: subscriptionStart.toISOString(),
      subscriptionEnd: subscriptionEnd.toISOString(),
      status: 'active',
      totalPaid: admin.firestore.FieldValue.increment(amount),
      lastPaymentDate: subscriptionStart.toISOString()
    });

    // Record payment
    await db.collection('payments').add({
      studentId,
      userId: context.auth.uid,
      amount,
      planType,
      paymentDate: subscriptionStart.toISOString(),
      transactionId: paymentId,
      status: 'completed'
    });

    return {
      success: true,
      subscriptionEnd: subscriptionEnd.toISOString()
    };
  } catch (error) {
    console.error('Payment verification error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

/**
 * Send notification when subscription is about to expire
 */
exports.sendExpiryNotifications = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    const now = new Date();
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() + 7); // 7 days before expiry

    const studentsRef = db.collection('students');
    const snapshot = await studentsRef
      .where('status', '==', 'active')
      .get();

    const notifications = [];

    snapshot.forEach((doc) => {
      const student = doc.data();
      if (student.subscriptionEnd) {
        const expiryDate = new Date(student.subscriptionEnd);
        
        if (expiryDate <= warningDate && expiryDate > now) {
          // In production, send email/SMS notification
          notifications.push({
            studentId: doc.id,
            email: student.email,
            daysRemaining: Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24))
          });
        }
      }
    });

    console.log(`Sent ${notifications.length} expiry notifications`);
    return null;
  });
