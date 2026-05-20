import { doc, setDoc, collection } from 'firebase/firestore';
import { db } from './firebase';
import { calculateExpiryDate } from '../utils/subscription';

// Load Razorpay script
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const initiatePayment = async (amount, planType, studentData, onSuccess, onFailure) => {
  const res = await loadRazorpayScript();

  if (!res) {
    alert('Razorpay SDK failed to load. Please check your internet connection.');
    return;
  }

  const options = {
    key: 'YOUR_RAZORPAY_KEY_ID', // Replace with your Razorpay key
    amount: amount * 100, // Razorpay accepts amount in paise
    currency: 'INR',
    name: 'Alif Online Moral Madrassa',
    description: `${planType} Subscription`,
    image: '/logo.png', // Add your logo
    handler: async function (response) {
      try {
        // Save payment details to Firestore
        const paymentRef = doc(collection(db, 'payments'));
        const paymentDate = new Date().toISOString();
        const subscriptionStart = new Date().toISOString();
        const subscriptionEnd = calculateExpiryDate(subscriptionStart, planType).toISOString();

        await setDoc(paymentRef, {
          studentId: studentData.studentId,
          userId: studentData.userId,
          amount: amount,
          planType: planType,
          paymentDate: paymentDate,
          transactionId: response.razorpay_payment_id,
          status: 'completed'
        });

        // Update student subscription
        await setDoc(doc(db, 'students', studentData.studentId), {
          ...studentData,
          planType: planType,
          subscriptionStart: subscriptionStart,
          subscriptionEnd: subscriptionEnd,
          status: 'active',
          totalPaid: (studentData.totalPaid || 0) + amount,
          lastPaymentDate: paymentDate,
          lastTransactionId: response.razorpay_payment_id
        }, { merge: true });

        if (onSuccess) {
          onSuccess({
            transactionId: response.razorpay_payment_id,
            subscriptionEnd: subscriptionEnd
          });
        }
      } catch (error) {
        console.error('Payment processing error:', error);
        if (onFailure) onFailure(error);
      }
    },
    prefill: {
      name: studentData.name,
      email: studentData.email,
      contact: studentData.phone || ''
    },
    theme: {
      color: '#16a34a'
    },
    modal: {
      ondismiss: function() {
        if (onFailure) {
          onFailure(new Error('Payment cancelled by user'));
        }
      }
    }
  };

  const paymentObject = new window.Razorpay(options);
  paymentObject.open();
};
