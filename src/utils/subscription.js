import { addDays, isAfter, isBefore, differenceInDays } from 'date-fns';

export const PLAN_TYPES = {
  MONTHLY: {
    name: 'Monthly',
    duration: 30,
    price: 500
  },
  QUARTERLY: {
    name: '3-Month',
    duration: 90,
    price: 1350
  },
  YEARLY: {
    name: 'Yearly',
    duration: 365,
    price: 5000
  }
};

export const calculateExpiryDate = (startDate, planType) => {
  const duration = PLAN_TYPES[planType]?.duration || 30;
  return addDays(new Date(startDate), duration);
};

export const isSubscriptionActive = (subscriptionEnd) => {
  if (!subscriptionEnd) return false;
  const now = new Date();
  const expiry = new Date(subscriptionEnd);
  return isAfter(expiry, now);
};

export const isInGracePeriod = (subscriptionEnd) => {
  if (!subscriptionEnd) return false;
  const now = new Date();
  const expiry = new Date(subscriptionEnd);
  const gracePeriodEnd = addDays(expiry, 5);
  
  return isBefore(now, gracePeriodEnd) && isAfter(now, expiry);
};

export const getDaysRemaining = (subscriptionEnd) => {
  if (!subscriptionEnd) return 0;
  const now = new Date();
  const expiry = new Date(subscriptionEnd);
  return Math.max(0, differenceInDays(expiry, now));
};

export const getSubscriptionStatus = (subscriptionEnd) => {
  if (!subscriptionEnd) return 'inactive';
  
  if (isSubscriptionActive(subscriptionEnd)) {
    return 'active';
  } else if (isInGracePeriod(subscriptionEnd)) {
    return 'grace';
  } else {
    return 'expired';
  }
};
