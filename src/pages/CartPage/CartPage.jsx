import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/useCart';
import { useAuth } from '../../context/AuthContext';
import { formatPrice } from '../../utils/orders';
import styles from './CartPage.module.css';
import { resizedImage } from '../../utils/images.js';

const defaultAddress = (user) => ({
  street: user?.address?.street || '',
  city: user?.address?.city || '',
  state: user?.address?.state || '',
  postalCode: user?.address?.postalCode || '',
  country: user?.address?.country || 'India',
});

const PAYMENT_METHOD_LABELS = {
  razorpay: 'Pay online (UPI, card or netbanking)',
  cod: 'Cash on delivery',
};

const CartPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, cartTotals, paymentMethods, removeFromCart, updateQuantity, checkoutCart, loading } = useCart();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [cartError, setCartError] = useState('');
  const [pendingItemId, setPendingItemId] = useState('');
  const [shippingAddress, setShippingAddress] = useState(defaultAddress(user));
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [chosenMethod, setChosenMethod] = useState('');
  const paymentMethod = paymentMethods.includes(chosenMethod) ? chosenMethod : paymentMethods[0];

  useEffect(() => {
    setShippingAddress(defaultAddress(user));
    setPhone(user?.phoneNumber || '');
  }, [user]);

  const totalItems = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  const updateAddressField = (field, value) => {
    setShippingAddress((current) => ({ ...current, [field]: value }));
  };

  const changeCartItem = async (item, change) => {
    if (pendingItemId) return;
    setPendingItemId(item.cartItemId);
    setCartError('');
    try {
      await change();
    } catch (error) {
      setCartError(`${item.name || 'Item'}: ${error?.message || 'Unable to update your cart right now.'}`);
    } finally {
      setPendingItemId('');
    }
  };

  const changeQuantity = (item, difference) => changeCartItem(
    item,
    () => updateQuantity(item.cartItemId, Number(item.quantity || 0) + difference)
  );

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }

    const missing = !shippingAddress.street || !shippingAddress.city || !shippingAddress.state || !shippingAddress.postalCode;
    if (missing) {
      setCheckoutError('Please add a complete shipping address before checkout.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setCheckoutError('Please add a phone number so the courier can reach you.');
      return;
    }

    try {
      setCheckoutLoading(true);
      setCheckoutError('');
      const { order, alreadyPaid } = await checkoutCart({
        shippingAddress,
        phone,
        paymentMethod,
        expectedTotal: cartTotals.totalAmount,
      });
      navigate(`/orders/${order._id}`, { state: { justPlaced: true, alreadyPaid } });
    } catch (error) {
      setCheckoutError(error?.message || 'Unable to create your order right now.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className={`${styles.cartContainer} container`}>
      <h1 className={styles.pageTitle}>Your Shopping Cart</h1>
      {cartItems.length === 0 ? (
        <div className={styles.emptyCart}>
          <p>Your cart is empty.</p>
          <Link to="/" className={styles.shopLink}>Continue Shopping</Link>
        </div>
      ) : (
        <div className={styles.cartGrid}>
          <div className={styles.cartItems}>
            {cartError && <p className={styles.errorMessage} role="alert">{cartError}</p>}
            {cartItems.map((item) => (
              <div key={item.cartItemId} className={styles.cartItem}>
                <img src={resizedImage(item.image, 300)} alt={item.name} className={styles.itemImage} />
                <div className={styles.itemDetails}>
                  <h3 className={styles.itemName}>{item.name}</h3>
                  <p className={styles.itemPrice}>₹{Number(item.price || 0).toFixed(2)}</p>
                  <p className={styles.itemOptions}>{item.color || 'Default'} / {item.size || 'One Size'}</p>
                  <div className={styles.quantityControls}>
                    <button type="button" onClick={() => changeQuantity(item, -1)} disabled={Boolean(pendingItemId)} aria-label="Decrease quantity">-</button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => changeQuantity(item, 1)} disabled={Boolean(pendingItemId)} aria-label="Increase quantity">+</button>
                  </div>
                </div>
                <button type="button" onClick={() => changeCartItem(item, () => removeFromCart(item.cartItemId))} disabled={Boolean(pendingItemId)} className={styles.removeButton}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className={styles.cartSummary}>
            <h2 className={styles.summaryTitle}>Order Summary</h2>
            <div className={styles.summaryLine}>
              <span>Subtotal ({totalItems} items)</span>
              <span>₹{Number(cartTotals.subtotal || 0).toFixed(2)}</span>
            </div>
            <div className={styles.summaryLine}>
              <span>Shipping</span>
              <span>{Number(cartTotals.shippingAmount || 0) === 0 ? 'Free' : `₹${Number(cartTotals.shippingAmount).toFixed(2)}`}</span>
            </div>
            {Number(cartTotals.discountAmount || 0) > 0 && (
              <div className={styles.summaryLine}>
                <span>Discount</span>
                <span>-₹{Number(cartTotals.discountAmount).toFixed(2)}</span>
              </div>
            )}
            <div className={`${styles.summaryLine} ${styles.summaryTotal}`}>
              <span>Total</span>
              <span>₹{Number(cartTotals.totalAmount || 0).toFixed(2)}</span>
            </div>
            <p className={styles.taxNote}>Includes GST of {formatPrice(cartTotals.taxAmount)}</p>

            <div className={styles.addressSection}>
              <h3>Shipping Address</h3>
              <div className={styles.addressFields}>
                <input value={shippingAddress.street} onChange={(event) => updateAddressField('street', event.target.value)} placeholder="Street address" />
                <input value={shippingAddress.city} onChange={(event) => updateAddressField('city', event.target.value)} placeholder="City" />
                <input value={shippingAddress.state} onChange={(event) => updateAddressField('state', event.target.value)} placeholder="State" />
                <input value={shippingAddress.postalCode} onChange={(event) => updateAddressField('postalCode', event.target.value)} placeholder="Postal code" />
                <input value={shippingAddress.country} onChange={(event) => updateAddressField('country', event.target.value)} placeholder="Country" />
                <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone number for delivery" aria-label="Phone number for delivery" />
              </div>
            </div>

            <fieldset className={styles.paymentSection}>
              <legend>Payment method</legend>
              {paymentMethods.map((method) => (
                <label key={method}>
                  <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setChosenMethod(method)} />
                  {PAYMENT_METHOD_LABELS[method]}
                </label>
              ))}
            </fieldset>

            {checkoutError && <p className={styles.errorMessage} role="alert">{checkoutError}</p>}
            <button className={styles.checkoutButton} onClick={handleCheckout} disabled={checkoutLoading || loading}>
              {checkoutLoading
                ? 'Processing...'
                : paymentMethod === 'razorpay' ? `Pay ${formatPrice(cartTotals.totalAmount)}` : 'Place order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;