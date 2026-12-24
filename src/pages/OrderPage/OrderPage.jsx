import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getMyOrder } from '../../services/orderService.js';
import { formatPrice, getOrderNumber, getOrderTotalRows, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orders.js';
import styles from './OrderPage.module.css';

const getHeading = (order, justPlaced) => {
  if (order.status === 'Awaiting Payment') {
    return ['Payment not completed', 'This order has not been placed. Your cart has not changed, so you can try again from there.'];
  }
  if (order.status === 'Cancelled') {
    return ['Order cancelled', [
      order.cancellationReason,
      order.refundStatus === 'pending' && 'Your full payment is being refunded.',
      order.refundStatus === 'processed' && 'Your payment has been refunded.',
      order.refundStatus === 'failed' && 'Your refund is delayed. Please contact support with your order number.',
    ].filter(Boolean).join(' ')];
  }
  if (!justPlaced) return ['Order details', `Current status: ${order.status}`];
  return ['Thank you, your order is placed', order.paymentMethod === 'cod'
    ? `Please keep ${formatPrice(order.totalAmount)} ready to pay on delivery.`
    : 'We have received your payment.'];
};

const OrderPage = () => {
  const { orderId } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setOrder(null);
    setError('');
    window.scrollTo(0, 0);
    getMyOrder(orderId)
      .then(({ data }) => { if (active) setOrder(data.order); })
      .catch((loadError) => { if (active) setError(loadError?.message || 'Unable to load this order.'); });
    return () => { active = false; };
  }, [orderId]);

  if (error) {
    return (
      <section className={`container ${styles.page}`}>
        <p role="alert">{error}</p>
        <Link to="/profile">Go to my account</Link>
      </section>
    );
  }
  if (!order) return <section className={`container ${styles.page}`}><p role="status">Loading your order…</p></section>;

  const [title, message] = getHeading(order, state?.justPlaced);
  const address = order.shippingAddress || {};

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1>{title}</h1>
        {message && <p>{message}</p>}
        {state?.alreadyPaid && <p role="status">Your earlier payment had already gone through, so we did not charge you again.</p>}
        <p className={styles.muted}>Order #{getOrderNumber(order)} · {new Date(order.createdAt).toLocaleDateString()}</p>
      </header>

      <ul className={styles.items}>
        {order.items.map((item, index) => (
          <li key={`${item.product}-${index}`}>
            <span>
              {item.name} × {item.quantity}
              {(item.color || item.size) && <small className={styles.muted}>{[item.color, item.size].filter(Boolean).join(' / ')}</small>}
            </span>
            <span>{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className={styles.totals}>
        {getOrderTotalRows(order).map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div className={styles.total}><dt>Total</dt><dd>{formatPrice(order.totalAmount)}</dd></div>
      </dl>

      <div className={styles.details}>
        <div>
          <h2>Delivery address</h2>
          <p>{[address.street, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ')}</p>
          {order.contactPhone && <p>Phone: {order.contactPhone}</p>}
        </div>
        <div>
          <h2>Payment</h2>
          {order.status !== 'Awaiting Payment' && <p>{getPaymentMethodLabel(order)}</p>}
          <p>{getPaymentStatusLabel(order)}</p>
        </div>
      </div>

      <div className={styles.actions}>
        {order.status === 'Awaiting Payment'
          ? <Link className={styles.primary} to="/cart">Back to cart</Link>
          : <Link className={styles.primary} to="/">Continue shopping</Link>}
        <Link to="/profile">My account</Link>
      </div>
    </section>
  );
};

export default OrderPage;
