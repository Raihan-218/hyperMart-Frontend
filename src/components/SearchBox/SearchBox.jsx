import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getProducts } from '../../services/productService.js';
import { formatPrice } from '../../utils/orders.js';
import { resizedImage } from '../../utils/images.js';
import styles from './SearchBox.module.css';

export default function SearchBox() {
  const navigate = useNavigate();
  const location = useLocation();
  const box = useRef(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState(null); // { term, products, total }
  const term = text.trim();

  // Show the current search on the results page, and start empty everywhere else.
  useEffect(() => {
    setText(location.pathname === '/search' ? new URLSearchParams(location.search).get('q') || '' : '');
    setOpen(false);
  }, [location]);

  useEffect(() => {
    if (!open || term.length < 2) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      getProducts({ search: term, limit: 5, options: false })
        .then(({ data }) => { if (active) setResults({ term, products: data.products || [], total: data.pagination?.total || 0 }); })
        .catch(() => { if (active) setResults(null); }); // Pressing Enter still opens the results page.
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [term, open]);

  const resultsPath = `/search?q=${encodeURIComponent(term)}`;
  const submit = (event) => {
    event.preventDefault();
    if (term) navigate(resultsPath);
  };

  return (
    <form
      ref={box}
      role="search"
      className={styles.search}
      onSubmit={submit}
      onBlur={(event) => { if (!box.current.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
    >
      <input
        type="search"
        value={text}
        onChange={(event) => { setText(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search products"
        aria-label="Search the shop"
        autoComplete="off"
        maxLength={100}
      />
      <button type="submit" aria-label="Search"><Search size={18} aria-hidden="true" /></button>
      {open && term.length >= 2 && results?.term === term && (
        <div className={styles.suggestions}>
          {results.products.map((product) => (
            <Link key={product._id} to={`/product/${product._id}`}>
              <img src={resizedImage(product.images?.[0]?.url, 100)} alt="" width="36" height="45" />
              <span>{product.name}</span>
              <span className={styles.price}>{formatPrice(product.price)}</span>
            </Link>
          ))}
          {results.total > 0
            ? <Link to={resultsPath} className={styles.all}>See all {results.total} {results.total === 1 ? 'result' : 'results'}</Link>
            : <p role="status">No products found for “{term}”.</p>}
        </div>
      )}
    </form>
  );
}
