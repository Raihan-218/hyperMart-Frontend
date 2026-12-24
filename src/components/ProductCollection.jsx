import React from 'react';
import ProductCard from './ProductCard/productCards.jsx';
import Pagination from './Pagination.jsx';
import TextFilter from './TextFilter.jsx';
import styles from './ProductCollection.module.css';
import { getProducts } from '../services/productService.js';
import { useLoad } from '../utils/useLoad.js';
import { useUrlFilters } from '../utils/useUrlFilters.js';

const PAGE_SIZE = 12;
const FILTERS = ['type', 'color', 'size', 'minPrice', 'maxPrice', 'inStock'];
const SORTS = { newest: 'Newest', price_asc: 'Price: low to high', price_desc: 'Price: high to low', rating: 'Top rated', name: 'Name' };

// hasSearchBox is off on the results page, where the search box in the menu does that job.
export default function ProductCollection({ category, title, description, hasSearchBox = true }) {
  const { get, page, setFilters, setPage, key } = useUrlFilters();
  const name = `${category || 'all'}?${key}`;
  const { data, loading, error } = useLoad(() => {
    const params = { page, limit: PAGE_SIZE, sort: get('sort') || 'newest' };
    if (category) params.category = category;
    if (get('q').trim()) params.search = get('q').trim();
    FILTERS.forEach((name) => { if (get(name)) params[name] = get(name); });
    return getProducts(params);
  }, name, name);

  const products = data?.products || [];
  const total = data?.pagination?.total ?? 0;
  const clearable = hasSearchBox ? ['q', ...FILTERS] : FILTERS;
  const hasFilters = clearable.some((name) => get(name));
  const typing = { replace: true }; // Typing should not fill up the back button.

  const renderSelect = (name, label, options = []) => (
    <select value={get(name)} onChange={(event) => setFilters({ [name]: event.target.value })} aria-label={label}>
      <option value="">{label}</option>
      {/* Keeps the current choice visible even when nothing matches it. */}
      {[...new Set([...options, get(name)])].filter(Boolean).map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );

  return (
    <section className={`container ${styles.collection}`}>
      <h1>{title}</h1>
      <p className={styles.description}>{description}</p>
      <div className={styles.filters} role="group" aria-label="Filter products">
        {hasSearchBox && <TextFilter value={get('q')} onCommit={(value) => setFilters({ q: value }, typing)} placeholder="Search this collection" aria-label="Search this collection" maxLength={100} />}
        {renderSelect('type', 'All types', data?.types)}
        {renderSelect('color', 'All colors', data?.colors)}
        {renderSelect('size', 'All sizes', data?.sizes)}
        <TextFilter type="number" min="0" value={get('minPrice')} onCommit={(value) => setFilters({ minPrice: value }, typing)} placeholder="Min ₹" aria-label="Minimum price" />
        <TextFilter type="number" min="0" value={get('maxPrice')} onCommit={(value) => setFilters({ maxPrice: value }, typing)} placeholder="Max ₹" aria-label="Maximum price" />
        <label className={styles.checkbox}>
          <input type="checkbox" checked={get('inStock') === 'true'} onChange={(event) => setFilters({ inStock: event.target.checked ? 'true' : '' })} /> In stock
        </label>
        <select value={get('sort') || 'newest'} onChange={(event) => setFilters({ sort: event.target.value === 'newest' ? '' : event.target.value })} aria-label="Sort products">
          {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {hasFilters && <button type="button" className={styles.clear} onClick={() => setFilters(Object.fromEntries(clearable.map((name) => [name, ''])))}>Clear filters</button>}
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!data && loading && <p className={styles.firstLoad} role="status">Loading products…</p>}
      {data && !error && (
        <div className={loading ? styles.refreshing : undefined} aria-busy={loading}>
          <p className={styles.resultCount} role="status">{total} {total === 1 ? 'product' : 'products'}</p>
          {products.length
            ? <div className={styles.grid}>{products.map((product) => <ProductCard key={product._id} product={product} />)}</div>
            : <p>{hasFilters || get('q') ? 'No products match.' : 'No products here yet.'}</p>}
          <Pagination page={page} pages={data.pagination?.pages} onChange={(next) => { setPage(next); window.scrollTo(0, 0); }} label="Product pages" />
        </div>
      )}
    </section>
  );
}
