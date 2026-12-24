import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import App from '../src/App.jsx';
import { resizedImage } from '../src/utils/images.js';
import { mockApi, queriesTo, sentTo, signIn, USER } from './helpers.jsx';

const PHOTO = 'https://res.cloudinary.com/shop/image/upload/v1/tee.jpg';
const createProduct = (fields = {}) => ({
  _id: 'p1', name: 'Red Tee', description: 'A soft tee.', price: 1050, category: 'men', type: 'T-Shirt',
  images: [{ url: PHOTO }], colors: [{ name: 'Red' }], sizes: ['S'], inventory: [{ color: 'Red', size: 'S', stock: 3 }],
  averageRating: 0, numReviews: 0, ...fields,
});
const listOf = (products, pages = 1) => [200, {
  products, types: ['Dress', 'T-Shirt'], colors: ['Blue', 'Red'], sizes: ['S', 'M'], pagination: { page: 1, pages, total: products.length },
}];

const open = (path) => {
  window.history.pushState(null, '', path);
  return render(<App />);
};
const metaContent = (selector) => document.head.querySelector(selector)?.getAttribute('content');
const canonical = () => document.head.querySelector('link[rel="canonical"]')?.href;
const lastQuery = () => queriesTo('get /products').at(-1);

beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  mockApi({ 'get /products': () => listOf([createProduct()]) });
});

describe('search', () => {
  test('suggests products while typing and opens the results page', async () => {
    const user = userEvent.setup();
    open('/about');
    await screen.findByText('About HyperMart');
    await user.type(screen.getByLabelText('Search the shop'), 'tee');
    const form = screen.getByRole('search');
    expect((await within(form).findByText('Red Tee')).closest('a').getAttribute('href')).toBe('/product/p1');
    expect(queriesTo('get /products')).toEqual([{ search: 'tee', limit: 5, options: false }]);

    await user.keyboard('{Enter}');
    await screen.findByRole('heading', { name: 'Results for “tee”' });
    await screen.findByText('1 product');
    expect(lastQuery()).toMatchObject({ search: 'tee', page: 1 });
    expect(within(form).queryByText('Red Tee')).toBeNull();
    expect(screen.queryByLabelText('Search this collection')).toBeNull();
    expect(metaContent('meta[name="robots"]')).toBe('noindex');
  });

  test('says when nothing matches', async () => {
    const user = userEvent.setup();
    mockApi({ 'get /products': () => listOf([]) });
    open('/about');
    await user.type(screen.getByLabelText('Search the shop'), 'zzz');
    await screen.findByText('No products found for “zzz”.');
  });
});

describe('filters', () => {
  test('are read from the address, saved to it, and can be cleared', async () => {
    const user = userEvent.setup();
    open('/men?color=Red&page=2');
    await screen.findByText('Red Tee');
    expect(lastQuery()).toEqual({ category: 'men', color: 'Red', page: 2, limit: 12, sort: 'newest' });
    expect(screen.getByLabelText('All colors').value).toBe('Red');

    await user.selectOptions(screen.getByLabelText('All sizes'), 'M');
    await user.click(screen.getByLabelText('In stock'));
    await waitFor(() => expect(lastQuery()).toEqual({ category: 'men', color: 'Red', size: 'M', inStock: 'true', page: 1, limit: 12, sort: 'newest' }));
    expect(window.location.search).toBe('?color=Red&size=M&inStock=true');

    await user.click(screen.getByText('Clear filters'));
    await waitFor(() => expect(lastQuery()).toEqual({ category: 'men', page: 1, limit: 12, sort: 'newest' }));
    expect(window.location.search).toBe('');
  });

  test('typing sends one request after a pause', async () => {
    const user = userEvent.setup();
    open('/women');
    await screen.findByText('Red Tee');
    const before = queriesTo('get /products').length;
    await user.type(screen.getByLabelText('Maximum price'), '1500');
    await waitFor(() => expect(lastQuery().maxPrice).toBe('1500'));
    expect(queriesTo('get /products').length).toBe(before + 1);
  });
});

test('cards show sold out products and ratings', async () => {
  mockApi({ 'get /products': () => listOf([
    createProduct({ inventory: [{ color: 'Red', size: 'S', stock: 0 }], averageRating: 4.5, numReviews: 2 }),
    createProduct({ _id: 'p2', name: 'Old Tee', inventory: [] }),
    createProduct({ _id: 'p3', name: 'New Tee' }),
  ]) });
  open('/kids');
  expect(within((await screen.findByText('Red Tee')).closest('a')).getByText('Sold out')).toBeTruthy();
  screen.getByLabelText('Rated 4.5 out of 5 by 2');
  expect(within(screen.getByText('Old Tee').closest('a')).getByText('Sold out')).toBeTruthy();
  expect(within(screen.getByText('New Tee').closest('a')).queryByText('Sold out')).toBeNull();
});

test('a product without stock records cannot be added to the cart', async () => {
  signIn();
  mockApi({ 'get /products/p1': () => [200, { product: createProduct({ inventory: [] }) }], 'get /reviews/p1': () => [200, { reviews: [] }] });
  open('/product/p1');
  expect((await screen.findByRole('button', { name: 'Out of Stock' })).disabled).toBe(true);
  expect(screen.getByRole('button', { name: 'S' }).disabled).toBe(true);
  expect(JSON.parse(document.querySelector('#page-json-ld').textContent).offers.availability).toBe('https://schema.org/OutOfStock');
});

describe('going back to a list', () => {
  const visitProductAndReturn = async (user) => {
    mockApi({ 'get /products/p1': () => [200, { product: createProduct() }], 'get /reviews/p1': () => [200, { reviews: [] }] });
    await user.click(await screen.findByText('Red Tee'));
    await screen.findByRole('button', { name: 'Add to Cart' });
    window.history.back();
    await screen.findByRole('heading', { name: "Men's Collection" });
  };

  test('shows it at once, and then the latest prices', async () => {
    const user = userEvent.setup();
    open('/men?sort=name');
    let answer;
    await screen.findByText('Red Tee');
    mockApi({ 'get /products': (body, { sort }) => (sort ? new Promise((resolve) => { answer = resolve; }) : listOf([])) });
    await visitProductAndReturn(user);
    screen.getByText('₹1,050.00');
    screen.getByText('1 product');
    expect(screen.queryByText('Loading products…')).toBeNull();

    answer(listOf([createProduct({ price: 900 })]));
    await screen.findByText('₹900.00');
  });

  test('keeps showing it when the connection is lost, but other lists say so', async () => {
    const user = userEvent.setup();
    open('/men');
    await screen.findByText('Red Tee');
    mockApi({ 'get /products': () => [500, { message: 'No connection' }] });
    await visitProductAndReturn(user);
    await waitFor(() => expect(lastQuery()).toMatchObject({ category: 'men', page: 1 }));
    screen.getByText('Red Tee');
    expect(screen.queryByText('No connection')).toBeNull();
    await user.click(screen.getByLabelText('In stock'));
    await screen.findByText('No connection');
  });
});

test('images from Cloudinary are resized, and others are left alone', () => {
  expect(resizedImage(PHOTO, 300)).toBe('https://res.cloudinary.com/shop/image/upload/f_auto,q_auto,c_limit,w_300/v1/tee.jpg');
  expect(resizedImage('/assets/a.jpg', 300)).toBe('/assets/a.jpg');
  expect(resizedImage(undefined, 300)).toBeUndefined();
});

describe('search engine details', () => {
  test('a product page describes the product, and leaves nothing behind', async () => {
    const user = userEvent.setup();
    mockApi({
      'get /products/p1': () => [200, { product: createProduct({ averageRating: 4.25, numReviews: 4 }) }],
      'get /reviews/p1': () => [200, { reviews: [] }],
    });
    open('/product/p1?from=mail');
    await screen.findByRole('heading', { name: 'Red Tee', level: 1 });
    expect(document.title).toBe('Red Tee | HyperMart');
    expect(metaContent('meta[name="description"]')).toBe('A soft tee.');
    expect(canonical()).toBe('http://localhost:3000/product/p1');
    const data = JSON.parse(document.querySelector('#page-json-ld').textContent);
    expect(data.offers).toMatchObject({ price: 1050, priceCurrency: 'INR', availability: 'https://schema.org/InStock' });
    expect(data.aggregateRating).toMatchObject({ ratingValue: 4.3, reviewCount: 4 });

    await user.click(screen.getAllByRole('link', { name: 'Women' })[0]);
    await waitFor(() => expect(document.title).toBe("Women's clothing | HyperMart"));
    expect(document.querySelector('#page-json-ld')).toBeNull();
    expect(canonical()).toBe('http://localhost:3000/women');
  });

  test('unknown addresses show a not found page that is not indexed', async () => {
    open('/no-such-page');
    await screen.findByText('Page not found');
    expect(metaContent('meta[name="robots"]')).toBe('noindex');
    expect(canonical()).toBeUndefined();
  });
});

describe('reviews', () => {
  const openReviews = async (canReview) => {
    signIn();
    mockApi({
      'get /products/p1': () => [200, { product: createProduct() }],
      'get /reviews/p1': () => [200, { reviews: [] }],
      'get /reviews/p1/can-review': canReview,
    });
    open('/product/p1');
    return within((await screen.findByRole('heading', { name: 'Customer Reviews' })).closest('section'));
  };
  const submitReview = async (user, section) => {
    await user.click(await section.findByRole('button', { name: '4 out of 5 stars' }));
    await user.click(section.getByRole('button', { name: 'Submit Review' }));
  };

  test('are closed until the product has been delivered', async () => {
    const section = await openReviews(() => [200, { canReview: false }]);
    await section.findByText(/after an order with it has been delivered/);
    expect(section.queryByRole('button', { name: 'Submit Review' })).toBeNull();
  });

  test('can be written by buyers, with the result shown beside the form', async () => {
    const user = userEvent.setup();
    const section = await openReviews(() => [200, { canReview: true }]);
    mockApi({ 'post /reviews/p1': () => [201, {}] });
    await submitReview(user, section);
    await section.findByText('Your review has been submitted.');
    expect(sentTo('post /reviews/p1')).toEqual([{ rating: 4, comment: '' }]);
  });

  test('show why the server refused one', async () => {
    const user = userEvent.setup();
    const section = await openReviews(() => [500, {}]);
    mockApi({ 'post /reviews/p1': () => [403, { message: 'Not delivered yet.' }] });
    await submitReview(user, section);
    await section.findByText('Not delivered yet.');
  });
});

test('the login page and footer have no buttons or links that do nothing', async () => {
  open('/login');
  await screen.findByLabelText(/password/i, { selector: 'input' });
  expect(screen.queryByText(/google|facebook/i)).toBeNull();
  const footer = within(screen.getByRole('contentinfo'));
  expect(footer.queryByRole('textbox')).toBeNull();
  expect(footer.queryByRole('button')).toBeNull();
  const targets = footer.getAllByRole('link').map((link) => link.getAttribute('href'));
  expect(targets.filter((target) => !/^\/[a-z]/.test(target))).toEqual([]);
});

test('the footer leads to every policy page', async () => {
  const user = userEvent.setup();
  open('/about');
  await screen.findByText('About HyperMart');
  const footer = within(screen.getByRole('contentinfo'));
  for (const [link, title] of [
    ['Shipping', 'Shipping Information'], ['Returns', 'Returns'], ['Refunds', 'Refund Policy'],
    ['Privacy Policy', 'Privacy Policy'], ['Terms & Conditions', 'Terms & Conditions'],
  ]) {
    await user.click(footer.getByRole('link', { name: link }));
    await screen.findByRole('heading', { level: 1, name: title });
  }
});

test('the size guide shows the chart for the product and closes again', async () => {
  const user = userEvent.setup();
  for (const [category, title, row] of [
    ['men', "Men's sizes", 'M 38–40 in 97–102 cm 32–34 in 81–86 cm'],
    ['women', "Women's sizes", 'M 36 in 91 cm 30 in 76 cm 40 in 102 cm'],
    ['kids', "Kids' sizes", '2–3 years 38 in 97 cm 21.5 in 55 cm'],
  ]) {
    mockApi({ 'get /products/p1': () => [200, { product: createProduct({ category }) }], 'get /reviews/p1': () => [200, { reviews: [] }] });
    const { unmount } = open('/product/p1');
    const button = await screen.findByRole('button', { name: 'Size Guide' });
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(button);
    const guide = screen.getByRole('dialog', { name: title });
    within(guide).getByRole('row', { name: row });
    await user.click(within(guide).getByRole('table'));
    expect(screen.queryByRole('dialog')).toBe(guide);
    await user.click(within(guide).getByRole('button', { name: 'Close size guide' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(button);
    await user.click(guide); // The dark area around it.
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();
  }
});

describe('admin area', () => {
  test('is closed to customers', async () => {
    signIn();
    open('/admin/users');
    await screen.findByText('New Season Arrivals');
    expect(queriesTo('get /admin/users')).toEqual([]);
  });

  test('opens for admins with its own menu', async () => {
    mockApi({
      'get /users/me': () => [200, { user: { ...USER, role: 'admin' } }],
      'get /admin/users': () => [200, { users: [], pagination: { page: 1, pages: 0, total: 0 } }],
    });
    open('/admin/users');
    await screen.findByText('Nobody matches.');
    within(screen.getByLabelText('Admin pages')).getByText('Orders');
  });
});
