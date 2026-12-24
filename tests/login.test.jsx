import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import App from '../src/App.jsx';
import { mockApi, sentTo, signIn, USER } from './helpers.jsx';

const PRODUCT = {
  _id: 'p1', name: 'Red Tee', description: 'A soft tee.', price: 1050, category: 'men', type: 'T-Shirt',
  images: [], colors: [{ name: 'Red' }], sizes: ['S'], inventory: [{ color: 'Red', size: 'S', stock: 3 }], averageRating: 0, numReviews: 0,
};
const endSession = () => [401, { message: 'Your session has ended. Please log in again.' }];
const address = () => window.location.pathname + window.location.search;

const open = (path) => {
  window.history.pushState(null, '', path);
  return render(<App />);
};
const logIn = async (user) => {
  await user.type(await screen.findByLabelText('Email'), USER.email);
  await user.type(screen.getByLabelText('Password'), 'correct horse');
  await user.click(screen.getByRole('button', { name: 'Login' }));
};

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  mockApi({
    'get /users/me': endSession,
    'post /users/login': () => [200, { user: USER }],
    'get /carts': () => [200, { cartItems: [] }],
    'get /products': () => [200, { products: [], pagination: { page: 1, pages: 0, total: 0 } }],
    'get /products/p1': () => [200, { product: PRODUCT }],
    'get /reviews/p1': () => [200, { reviews: [] }],
    'get /users/wishlist': () => [200, { wishlist: [] }],
  });
});

test('logging in returns to the page that needed it', async () => {
  const user = userEvent.setup();
  open('/cart');
  await logIn(user);
  await screen.findByText('Your cart is empty.');
  expect(address()).toBe('/cart');
});

test('logging in from a product returns to it, even after signing up first', async () => {
  const user = userEvent.setup();
  mockApi({ 'post /users/register': () => [201, { message: 'You can now log in.' }] });
  open('/product/p1?color=red');
  await screen.findByRole('link', { name: 'Log in to write a review' });
  await user.click(await screen.findByRole('button', { name: 'S' }));
  await user.click(screen.getByRole('button', { name: 'Add to Cart' }));
  await user.click(screen.getByRole('link', { name: 'Log in' }));

  await user.click(await screen.findByRole('link', { name: 'Sign up' }));
  await user.type(await screen.findByLabelText('Full Name'), 'Asha');
  await user.type(screen.getByLabelText('Email'), USER.email);
  await user.type(screen.getByLabelText('Password'), 'correct horse');
  await user.click(screen.getByRole('button', { name: 'Create Account' }));

  await screen.findByText('You can now log in.');
  await logIn(user);
  await screen.findByRole('heading', { name: 'Red Tee' });
  expect(address()).toBe('/product/p1?color=red');
});

test('without an earlier page, customers start at home and admins at the overview', async () => {
  const user = userEvent.setup();
  const { unmount } = open('/login');
  await logIn(user);
  await screen.findByText('New Season Arrivals');
  unmount();

  sessionStorage.clear();
  mockApi({ 'post /users/login': () => [200, { user: { ...USER, role: 'admin' } }] });
  open('/login');
  await logIn(user);
  await waitFor(() => expect(address()).toBe('/admin/dashboard'));
});

test('a session that ends while shopping leads to login and back', async () => {
  const user = userEvent.setup();
  signIn();
  mockApi({
    'get /carts': () => [200, { cartItems: [{ _id: 'c1', qty: 1, color: 'Red', size: 'S', product: PRODUCT }], totals: { totalAmount: 1050 } }],
    'delete /carts/remove/c1': endSession,
  });
  open('/cart');
  await user.click(await screen.findByRole('button', { name: 'Remove' }));
  await logIn(user);
  await screen.findByText('Red Tee');
  expect(address()).toBe('/cart');
});

test('a session that ends on a product keeps the chosen size and offers to log in', async () => {
  const user = userEvent.setup();
  signIn();
  mockApi({ 'post /carts/add': endSession });
  open('/product/p1');
  await user.click(await screen.findByRole('button', { name: 'S' }));
  await user.click(screen.getByRole('button', { name: 'Add to Cart' }));
  await screen.findByText(/Your session has ended/);
  screen.getByRole('link', { name: 'Log in' });
  expect(screen.getByRole('button', { name: 'S' }).getAttribute('aria-pressed')).toBe('true');
  expect(sentTo('get /products/p1')).toHaveLength(1);
});

test('a server problem does not sign anyone out', async () => {
  sessionStorage.setItem('hypermart.session.user', JSON.stringify(USER));
  mockApi({ 'get /users/me': () => [500, { message: 'We could not check your login right now.' }] });
  open('/profile');
  await screen.findByText('Account information');
});
