export const formatPrice = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const getOrderNumber = (order) => String(order._id).slice(-8).toUpperCase();

export const getPaymentMethodLabel = (order) => ({
  cod: 'Cash on delivery',
  razorpay: 'Paid online',
}[order.paymentMethod] || 'Not recorded');

export const getPaymentStatusLabel = (order) => {
  if (order.refundStatus === 'processed') return 'Refunded';
  if (order.refundStatus === 'pending') return 'Refund in progress';
  if (order.refundStatus === 'failed') return 'Refund delayed';
  if (order.paymentStatus === 'paid') return 'Paid';
  if (order.status === 'Cancelled') return 'Not charged';
  return order.paymentMethod === 'cod' ? 'Pay on delivery' : 'Payment pending';
};

// Rows between the item list and the total. Newer orders have GST inside the prices; older ones had it added on top.
export const getOrderTotalRows = (order) => {
  const lineSubtotal = (order.items || []).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
  const subtotal = Number(order.subtotal) || lineSubtotal;
  const shipping = Number(order.shippingAmount || 0);
  const discount = Number(order.discountAmount || 0);
  const tax = Number(order.taxAmount ?? Math.max(0, Number(order.totalAmount || 0) + discount - subtotal - shipping));

  return [
    { label: 'Items subtotal', value: formatPrice(subtotal) },
    !order.taxIncluded && { label: 'GST', value: formatPrice(tax) },
    { label: 'Shipping', value: shipping === 0 ? 'Free' : formatPrice(shipping) },
    discount > 0 && { label: 'Discount', value: `−${formatPrice(discount)}` },
    order.taxIncluded && { label: 'GST included in prices', value: formatPrice(tax) },
  ].filter(Boolean);
};
