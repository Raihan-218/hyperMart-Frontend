import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import CartPage from '../src/pages/CartPage/CartPage.jsx';
import OrderPage from '../src/pages/OrderPage/OrderPage.jsx';
import { getOrderTotalRows } from '../src/utils/orders.js';
import { mockApi, renderPages, sentTo, signIn } from './helpers.jsx';

const ID = '64b000000000000000abcdef';
const createOrder = (fields = {}) => ({
  _id: ID,
  createdAt: '2026-12-24',
  status: 'Pending',
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  refundStatus: 'not_required',
  items: [{ product: 'p1', name: 'Tee', price: 1050, quantity: 2, color: 'Red', size: 'S' }],
  subtotal: 2100,
  taxAmount: 100,
  taxIncluded: true,
  totalAmount: 2100,
  shippingAddress: { street: '1 Main Road', city: 'Kochi' },
  ...fields,
});
const PAID_ORDER = createOrder({ paymentMethod: 'razorpay', paymentStatus: 'paid' });
const UNPAID_ORDER = createOrder({ paymentMethod: 'razorpay', status: 'Awaiting Payment' });
const PAY = 'Pay ₹2,100.00';

const openCart = () => renderPages({ '/cart': <CartPage />, '/orders/:orderId': <OrderPage /> }, '/cart');
const showOrder = (order) => mockApi({ [`get /users/orders/${ID}`]: () => [200, { order }] });

beforeEach(() => {
  signIn();
  mockApi({
    'get /carts': () => [200, {
      cartItems: [{ _id: 'line-1', qty: 2, color: 'Red', size: 'S', product: { name: 'Tee', price: 1050, images: [] } }],
      totals: { subtotal: 2100, taxAmount: 100, totalAmount: 2100 },
      paymentMethods: ['razorpay', 'cod'],
    }],
  });
});

describe('cart', () => {
  test('shows why a change was refused', async () => {
    const user = userEvent.setup();
    mockApi({
      'patch /carts/update/line-1': () => [409, { message: 'Requested quantity exceeds available stock' }],
      'delete /carts/remove/line-1': () => [500, { message: 'Could not remove it' }],
    });
    openCart();
    await user.click(await screen.findByLabelText('Increase quantity'));
    await screen.findByText('Tee: Requested quantity exceeds available stock');
    await user.click(screen.getByText('Remove'));
    await screen.findByText('Tee: Could not remove it');
  });
});

describe('cash on delivery', () => {
  test('places the order and shows the confirmation', async () => {
    const user = userEvent.setup();
    mockApi({ 'post /carts/checkout': () => [200, { orderDetails: createOrder() }] });
    showOrder(createOrder());
    openCart();
    await screen.findByText('Includes GST of ₹100.00');
    await user.click(screen.getByLabelText('Cash on delivery'));
    await user.click(screen.getByText('Place order'));
    await screen.findByText('Thank you, your order is placed');
    screen.getByText('Please keep ₹2,100.00 ready to pay on delivery.');
    expect(sentTo('post /carts/checkout')).toMatchObject([{ paymentMethod: 'cod', phone: '9876543210', expectedTotal: 2100 }]);
  });

  test('needs a phone number, and shows server errors', async () => {
    const user = userEvent.setup();
    mockApi({ 'post /carts/checkout': () => [409, { message: 'Tee sold out' }] });
    openCart();
    await user.click(await screen.findByLabelText('Cash on delivery'));
    const phone = screen.getByLabelText('Phone number for delivery');
    await user.clear(phone);
    await user.click(screen.getByText('Place order'));
    await screen.findByText(/add a phone number/);
    expect(sentTo('post /carts/checkout')).toEqual([]);

    await user.type(phone, '9876543210');
    await user.click(screen.getByText('Place order'));
    await screen.findByText('Tee sold out');
  });
});

describe('online payment', () => {
  // act receives Razorpay's options and plays the customer's part.
  const mockPaymentWindow = (act) => {
    window.Razorpay = class {
      constructor(options) { this.options = options; }
      open() { act(this.options); }
    };
  };
  const pay = (options) => options.handler({ razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_1', razorpay_signature: 'signature' });

  beforeEach(() => {
    mockApi({
      'post /carts/checkout': () => [201, {
        orderDetails: UNPAID_ORDER,
        payment: { keyId: 'key', razorpayOrderId: 'order_1', amount: 210000, currency: 'INR' },
      }],
    });
    showOrder(PAID_ORDER);
  });

  test('is verified by the server before the order is confirmed', async () => {
    const user = userEvent.setup();
    mockPaymentWindow((options) => {
      expect(options).toMatchObject({ key: 'key', order_id: 'order_1', amount: 210000 });
      pay(options);
    });
    mockApi({ 'post /payments/verify': () => [200, { order: PAID_ORDER }] });
    openCart();
    await user.click(await screen.findByText(PAY));
    await screen.findByText('We have received your payment.');
    expect(sentTo('post /payments/verify')).toEqual([{ orderId: ID, paymentId: 'pay_1', signature: 'signature' }]);
  });

  test('can be closed without losing the cart', async () => {
    const user = userEvent.setup();
    mockPaymentWindow((options) => options.modal.ondismiss());
    mockApi({ [`post /payments/${ID}/sync`]: () => [200, { order: UNPAID_ORDER }] });
    openCart();
    await user.click(await screen.findByText(PAY));
    await screen.findByText(/Payment was not completed. Your cart has not changed/);
    screen.getByText(PAY);
  });

  test('is still found when verification fails', async () => {
    const user = userEvent.setup();
    mockPaymentWindow(pay);
    mockApi({
      'post /payments/verify': () => [500, {}],
      [`post /payments/${ID}/sync`]: () => [200, { order: PAID_ORDER }],
    });
    openCart();
    await user.click(await screen.findByText(PAY));
    await screen.findByText('We have received your payment.');
  });

  test('warns against paying twice when the result is unknown', async () => {
    const user = userEvent.setup();
    mockPaymentWindow(pay);
    openCart();
    await user.click(await screen.findByText(PAY));
    await screen.findByText(/do not pay again/);
  });
});

describe('order page', () => {
  test('explains a refund when an item sold out', async () => {
    showOrder({ ...PAID_ORDER, status: 'Cancelled', refundStatus: 'pending', cancellationReason: 'Tee sold out.' });
    renderPages({ '/orders/:orderId': <OrderPage /> }, `/orders/${ID}`);
    await screen.findByText('Tee sold out. Your full payment is being refunded.');
  });

  test('shows older orders with the GST that was added on top', () => {
    const rows = getOrderTotalRows({ items: [], subtotal: 1000, taxAmount: 180, totalAmount: 1180 });
    expect(rows).toEqual([
      { label: 'Items subtotal', value: '₹1,000.00' },
      { label: 'GST', value: '₹180.00' },
      { label: 'Shipping', value: 'Free' },
    ]);
  });
});
