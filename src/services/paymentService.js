import api from './api';

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let scriptPromise;

export const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.onload = resolve;
    script.onerror = () => {
      scriptPromise = undefined;
      script.remove();
      reject(new Error('The payment window could not be loaded. Check your connection or choose cash on delivery.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

// Resolves with Razorpay's response after a payment, or null if the customer closes the window.
const openPaymentWindow = (payment, user, phone) => new Promise((resolve) => {
  new window.Razorpay({
    key: payment.keyId,
    order_id: payment.razorpayOrderId,
    amount: payment.amount,
    currency: payment.currency,
    name: 'HyperMart',
    prefill: { name: user?.fullName || '', email: user?.email || '', contact: phone },
    handler: resolve,
    modal: { ondismiss: () => resolve(null) },
  }).open();
});

const verifyPayment = (orderId, response) => api.post('/payments/verify', {
  orderId,
  paymentId: response.razorpay_payment_id,
  signature: response.razorpay_signature,
});

const syncPayment = (orderId) => api.post(`/payments/${orderId}/sync`);

export const payForOrder = async ({ orderDetails, payment }, user, phone) => {
  const response = await openPaymentWindow(payment, user, phone);
  let order;
  try {
    if (response) ({ data: { order } } = await verifyPayment(orderDetails._id, response));
  } catch (error) {
    console.error('Payment verification failed, checking its status instead', error);
  }
  try {
    // Also covers a customer who paid in their UPI app and then closed the window.
    if (!order) ({ data: { order } } = await syncPayment(orderDetails._id));
  } catch (error) {
    console.error('Payment status check failed', error);
    throw new Error('We could not confirm your payment. If money was taken, do not pay again: check Order History in a few minutes.');
  }

  if (order.status !== 'Awaiting Payment') return order;
  throw new Error(response
    ? 'We could not confirm your payment yet. Please do not pay again: check Order History in a few minutes.'
    : 'Payment was not completed. Your cart has not changed, so you can try again.');
};
