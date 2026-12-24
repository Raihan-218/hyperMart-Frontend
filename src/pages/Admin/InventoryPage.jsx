import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TextFilter from '../../components/TextFilter.jsx';
import { deleteProduct, getProducts, updateStock } from '../../services/productService.js';
import styles from './InventoryPage.module.css';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getProducts({ page, limit: 12, search: search.trim() || undefined, options: false })
      .then(({ data }) => { if (active) { setProducts(data.products || []); setPages(data.pagination?.pages || 1); setDrafts({}); } })
      .catch((err) => { if (active) setError(err?.response?.data?.message || err?.message || 'Unable to load inventory.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, search]);

  const changeStock = (product, index, value) => {
    const key = product._id;
    const current = drafts[key] || (product.inventory || []).map((variant) => ({ ...variant }));
    const next = current.map((variant, variantIndex) => variantIndex === index ? { ...variant, stock: value } : variant);
    setDrafts((all) => ({ ...all, [key]: next }));
  };

  const save = async (product) => {
    setError(''); setMessage('');
    const draft = drafts[product._id] || [];
    if (draft.some((variant) => String(variant.stock).trim() === '')) { setError(`Enter a stock count for every ${product.name} variant.`); return; }
    // Send only what was edited, with the value it was edited from, so new orders are never overwritten.
    const changes = draft
      .map((variant, index) => ({ color: variant.color, size: variant.size, from: product.inventory[index].stock, to: Number(variant.stock) }))
      .filter((change) => change.from !== change.to);
    const showLatest = (latest) => {
      setProducts((all) => all.map((item) => item._id === product._id ? latest : item));
      setDrafts((all) => { const next = { ...all }; delete next[product._id]; return next; });
    };
    if (!changes.length) { showLatest(product); return; }

    setSaving(product._id);
    try {
      const { data } = await updateStock(product._id, changes);
      showLatest(data.updatedProduct);
      setMessage(`${product.name} inventory saved.`);
    } catch (err) {
      const latest = err?.response?.status === 409 && err.response.data?.product;
      if (latest) {
        showLatest(latest);
        setError(`${product.name}: stock changed while you were editing, for example because of a new order. The latest stock is now shown; please enter your change again.`);
      } else setError(err?.message || 'Unable to save inventory.');
    }
    finally { setSaving(''); }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete ${product.name}? It will disappear from the shop, carts and wishlists. This cannot be undone.`)) return;
    setError(''); setMessage(''); setSaving(product._id);
    try {
      await deleteProduct(product._id);
      setProducts((all) => all.filter((item) => item._id !== product._id));
      setMessage(`${product.name} deleted.`);
    } catch (err) { setError(err?.message || 'Unable to delete this product.'); }
    finally { setSaving(''); }
  };

  return <main className={`container ${styles.page}`}>
    <header className={styles.header}><div><h1>Products</h1><p>Edit products and update how many are in stock.</p></div><Link to="/admin/add-product">Add product</Link></header>
    <label className={styles.search}>Search products<TextFilter value={search} onCommit={(value) => { setPage(1); setSearch(value); }} placeholder="Name, type or color" /></label>
    {message && <p role="status" className={styles.success}>{message}</p>}{error && <p role="alert" className={styles.error}>{error}</p>}
    {loading ? <p>Loading inventory…</p> : products.length ? <div className={styles.list}>{products.map((product) => {
      const variants = drafts[product._id] || product.inventory || [];
      const stockTotal = variants.reduce((total, variant) => total + Number(variant.stock || 0), 0);
      return <article className={styles.product} key={product._id}>
        <div className={styles.productHead}><div><h2>{product.name}</h2><p>{product.category} · {product.type}</p></div><div className={styles.productActions}><strong>{stockTotal} units</strong><Link to={`/admin/products/${product._id}/edit`}>Edit product</Link><button type="button" className={styles.delete} disabled={saving === product._id} onClick={() => remove(product)} aria-label={`Delete ${product.name}`}>Delete</button></div></div>
        {variants.length ? <div className={styles.variants}>{variants.map((variant, index) => <label key={`${variant.color}-${variant.size}-${index}`}><span>{variant.color} / {variant.size}</span><input type="number" min="0" value={variant.stock} onChange={(event) => changeStock(product, index, event.target.value)} aria-label={`${product.name}, ${variant.color} ${variant.size} stock`} /></label>)}</div> : <p className={styles.empty}>Customers cannot order this product yet. Edit it to add its colors, sizes and stock.</p>}
        {variants.length > 0 && <button type="button" disabled={saving === product._id || !drafts[product._id]} onClick={() => save(product)}>{saving === product._id ? 'Saving…' : 'Save stock'}</button>}
      </article>;
    })}</div> : <p>No products found.</p>}
    {pages > 1 && <nav className={styles.pagination} aria-label="Inventory pages"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></nav>}
  </main>;
}
