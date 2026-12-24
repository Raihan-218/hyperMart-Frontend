import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import AdminDashboard from '../src/pages/Admin/AdminDashboard.jsx';
import AdminOrderDetails from '../src/pages/Admin/AdminOrderDetails.jsx';
import AdminOrdersPage from '../src/pages/Admin/AdminOrdersPage.jsx';
import AdminUsersPage from '../src/pages/Admin/AdminUsersPage.jsx';
import InventoryPage from '../src/pages/Admin/InventoryPage.jsx';
import ProductForm from '../src/pages/Admin/ProductForm.jsx';
import { mockApi, queriesTo, renderPages, sentTo, signIn, USER } from './helpers.jsx';

const inventoryOf = (first, second) => [{ color: 'Red', size: 'X', stock: first }, { color: 'Red', size: 'XL', stock: second }];
const createProduct = (fields = {}) => ({
  _id: 'p1',
  name: 'Tee',
  description: 'A tee',
  price: 5,
  category: 'men',
  type: 'T-Shirt',
  images: [{ url: 'http://images.test/1', public_id: '1' }],
  colors: [{ name: 'Red', hex: '#f00' }],
  sizes: ['X', 'XL'],
  inventory: inventoryOf(5, 7),
  ...fields,
});

describe('inventory page', () => {
  test('sends only the edited count, and shows the latest stock after a conflict', async () => {
    const user = userEvent.setup();
    const endpoint = 'patch /products/p1/stock';
    mockApi({
      'get /products': () => [200, { products: [createProduct()], pagination: { pages: 1 } }],
      [endpoint]: () => [409, { message: 'Conflict', product: createProduct({ inventory: inventoryOf(4, 2) }) }],
    });
    renderPages({ '/': <InventoryPage /> }, '/');
    const stock = (size) => screen.getByLabelText(`Tee, Red ${size} stock`);
    const setStock = async (value) => {
      await user.clear(stock('XL'));
      if (value) await user.type(stock('XL'), value);
      await user.click(screen.getByText('Save stock'));
    };
    await screen.findByText('Tee');

    await setStock('');
    await screen.findByText(/Enter a stock count/);
    expect(sentTo(endpoint)).toEqual([]);

    await setStock('9');
    await screen.findByText(/The latest stock is now shown/);
    expect([stock('X').value, stock('XL').value]).toEqual(['4', '2']);

    mockApi({ [endpoint]: () => [200, { updatedProduct: createProduct({ inventory: inventoryOf(4, 9) }) }] });
    await setStock('9');
    await screen.findByText('Tee inventory saved.');
    expect(sentTo(endpoint)).toEqual([7, 2].map((from) => ({ changes: [{ color: 'Red', size: 'XL', from, to: 9 }] })));
  });
});

describe('product form', () => {
  const renderForm = (product, onSubmit) => render(<ProductForm product={product} title="Edit" submitLabel="Save" onSubmit={onSubmit} />);
  // The form is long, so a message far from the button would be off screen.
  const expectBesideSave = (message) => expect(message.nextElementSibling.contains(screen.getByText('Save'))).toBe(true);

  test('keeps stock when a color or size is cleared and renamed', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => ({}));
    renderForm(createProduct(), onSubmit);
    for (const [label, name] of [['Color 1 name', 'Blue'], ['Size 2', 'XXL']]) {
      await user.clear(screen.getByLabelText(label));
      await user.type(screen.getByLabelText(label), name);
    }
    await user.click(screen.getByText('Save'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const [form] = onSubmit.mock.calls[0];
    expect(JSON.parse(form.get('inventory'))).toEqual([{ color: 'Blue', size: 'X', stock: 5 }, { color: 'Blue', size: 'XXL', stock: 7 }]);
    expect(JSON.parse(form.get('expectedInventory'))).toEqual(inventoryOf(5, 7));
  });

  test('leaves stock out of unrelated edits', async () => {
    const user = userEvent.setup();
    const updatedProduct = createProduct({ inventory: inventoryOf(4, 7) }); // One was sold meanwhile.
    const onSubmit = vi.fn(async () => ({ updatedProduct }));
    renderForm(createProduct(), onSubmit);
    await user.click(screen.getByText('Save'));
    expectBesideSave(await screen.findByText('Product saved successfully.'));
    expect(onSubmit.mock.calls[0][0].has('inventory')).toBe(false);
    expect(screen.getByLabelText('Red X stock').value).toBe('4');
  });

  test('refuses new images over 4 MB in total', async () => {
    const user = userEvent.setup();
    renderForm(createProduct({ images: [] }), vi.fn());
    const image = (name, megabytes) => new File([new Uint8Array(megabytes * 1024 * 1024)], name, { type: 'image/png' });
    const input = screen.getByLabelText(/Add images/);
    const previews = () => document.querySelectorAll('img[src="blob:preview"]').length;

    await user.upload(input, image('first.png', 3));
    expect(previews()).toBe(1);
    await user.upload(input, image('second.png', 2));
    expect(screen.getByRole('alert').textContent).toMatch(/4 MB in total/);
    expect(previews()).toBe(1);
    await user.upload(input, image('small.png', 1));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(previews()).toBe(2);
  });

  test('requires a size and refuses duplicates', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm(createProduct({ sizes: [], inventory: [] }), onSubmit);
    await user.click(screen.getByText('Save'));
    expectBesideSave(await screen.findByText(/Add at least one size so/));
    for (const label of ['Size 1', 'Size 2']) {
      await user.click(screen.getByText('+ Add size'));
      await user.type(screen.getByLabelText(label), 'S');
    }
    await user.click(screen.getByText('Save'));
    await screen.findByText(/can only be listed once/);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

test('an admin can retry a refund', async () => {
  const user = userEvent.setup();
  mockApi({
    'get /admin/orders/o1': () => [200, {
      order: { _id: 'o1', status: 'Cancelled', paymentMethod: 'razorpay', paymentStatus: 'paid', refundStatus: 'pending', items: [], totalAmount: 100 },
    }],
    'get /admin/delivery-people': () => [200, { deliveryPeople: [] }],
    'post /admin/orders/o1/refund': () => [200, { refundStatus: 'processed' }],
  });
  renderPages({ '/admin/orders/:orderId': <AdminOrderDetails /> }, '/admin/orders/o1');
  await user.click(await screen.findByText('Retry refund'));
  await screen.findByText('Refund completed.');
  screen.getByText('Refunded');
  expect(screen.queryByText('Retry refund')).toBeNull();
});

test('an admin can cancel an order with a reason', async () => {
  const user = userEvent.setup();
  mockApi({
    'get /admin/orders/o1': () => [200, { order: { _id: 'o1', status: 'Confirmed', paymentMethod: 'cod', paymentStatus: 'pending', items: [], totalAmount: 100 } }],
    'get /admin/delivery-people': () => [200, { deliveryPeople: [] }],
    'post /admin/orders/o1/cancel': ({ reason }) => [200, { message: 'Order cancelled.', order: { status: 'Cancelled', cancellationReason: reason, refundStatus: 'not_required' } }],
  });
  renderPages({ '/admin/orders/:orderId': <AdminOrderDetails /> }, '/admin/orders/o1');
  await user.click(await screen.findByText('Cancel this order'));
  expect(screen.getByText('Confirm cancellation').disabled).toBe(true);
  await user.type(screen.getByLabelText(/Reason/), 'Out of area.');
  await user.click(screen.getByText('Confirm cancellation'));
  await screen.findByText('Order cancelled.');
  screen.getByText('Out of area.');
  expect(screen.queryByText('Cancel this order')).toBeNull();
  expect(sentTo('post /admin/orders/o1/cancel')).toEqual([{ reason: 'Out of area.' }]);
});

test('a product is deleted only after confirming', async () => {
  const user = userEvent.setup();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  mockApi({
    'get /products': () => [200, { products: [createProduct()], pagination: { pages: 1 } }],
    'delete /products/delete/p1': () => [200, {}],
  });
  renderPages({ '/': <InventoryPage /> }, '/');
  await user.click(await screen.findByLabelText('Delete Tee'));
  expect(sentTo('delete /products/delete/p1')).toEqual([]);
  await user.click(screen.getByLabelText('Delete Tee'));
  await screen.findByText('Tee deleted.');
  expect(confirm).toHaveBeenCalledTimes(2);
  screen.getByText('No products found.');
});

test('the overview compares periods and reads the chart by keyboard', async () => {
  const user = userEvent.setup();
  const daily = [['2026-12-23', 0, 0], ['2026-12-24', 1500, 2]].map(([date, sales, orders]) => ({ date, sales, orders }));
  mockApi({
    'get /admin/stats': (_, { days }) => [200, {
      sales: 1500, orders: 2, averageOrder: 750, previous: { sales: 1000, orders: 4, averageOrder: 0 }, daily,
      topProducts: [{ _id: 'p1', name: `Best of ${days}`, quantity: 3, sales: 1500 }],
      lowStock: { limit: 5, total: 9, items: [{ _id: 'p1', name: 'Tee', color: 'Red', size: 'S', stock: 0 }] },
      toConfirm: 4, refundsDue: 1, customers: 12,
    }],
  });
  renderPages({ '/': <AdminDashboard /> }, '/');
  await screen.findByText('▲ 50%');
  screen.getByText('▼ 50%');
  screen.getByText('Sold out');
  screen.getByText('and 8 more');

  fireEvent.keyDown(screen.getByRole('group', { name: /Sales per day/ }), { key: 'ArrowLeft' });
  await screen.findByText('24 Dec, 2 orders');

  await user.click(screen.getByText('Last 90 days'));
  await screen.findByText('Best of 90');
});

test('orders are filtered by status, refund and search', async () => {
  const user = userEvent.setup();
  const order = { _id: '64b000000000000000abcdef', status: 'Pending', totalAmount: 100, createdAt: '2026-12-24', user: { fullName: 'Asha', email: 'a@example.com' } };
  mockApi({ 'get /admin/orders': () => [200, { orders: [order], pagination: { page: 1, pages: 2, total: 21 } }] });
  renderPages({ '/': <AdminOrdersPage /> }, '/');
  await screen.findByText('#00ABCDEF');
  const lastQuery = () => queriesTo('get /admin/orders').at(-1);

  await user.click(screen.getByText('Next'));
  await waitFor(() => expect(lastQuery()).toMatchObject({ page: 2 }));
  await user.selectOptions(screen.getByLabelText('Show orders'), 'Refund not finished');
  await waitFor(() => expect(lastQuery()).toMatchObject({ page: 1, refund: 'due', status: undefined }));
  await user.selectOptions(screen.getByLabelText('Show orders'), 'Shipped');
  await user.type(screen.getByLabelText('Search orders'), 'asha');
  await waitFor(() => expect(lastQuery()).toMatchObject({ search: 'asha', status: 'Shipped', refund: undefined }));
});

test('roles can be changed, except your own, and making an admin needs confirming', async () => {
  const user = userEvent.setup();
  signIn();
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  const person = { _id: 'user-2', fullName: 'Ravi', email: 'ravi@example.com', role: 'user' };
  mockApi({
    'get /admin/users': () => [200, { users: [{ ...USER, role: 'admin' }, person], pagination: { page: 1, pages: 1, total: 2 } }],
    'patch /admin/users/user-2/role': ({ role }) => [200, { user: { ...person, role } }],
  });
  renderPages({ '/': <AdminUsersPage /> }, '/');
  await screen.findByText('Admin (you)');
  const role = screen.getByLabelText('Role of Ravi');
  await user.selectOptions(role, 'Admin');
  expect(role.value).toBe('user');
  await user.selectOptions(role, 'Delivery staff');
  await screen.findByText('Ravi is now: Delivery staff.');
  expect(sentTo('patch /admin/users/user-2/role')).toEqual([{ role: 'employee' }]);
});
