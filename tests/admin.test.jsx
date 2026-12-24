import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import AdminOrderDetails from '../src/pages/Admin/AdminOrderDetails.jsx';
import InventoryPage from '../src/pages/Admin/InventoryPage.jsx';
import ProductForm from '../src/pages/Admin/ProductForm.jsx';
import { mockApi, renderPages, sentTo } from './helpers.jsx';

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
    await screen.findByText('Product saved successfully.');
    expect(onSubmit.mock.calls[0][0].has('inventory')).toBe(false);
    expect(screen.getByLabelText('Red X stock').value).toBe('4');
  });

  test('requires a size and refuses duplicates', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderForm(createProduct({ sizes: [], inventory: [] }), onSubmit);
    await user.click(screen.getByText('Save'));
    await screen.findByText(/Add at least one size so/);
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
