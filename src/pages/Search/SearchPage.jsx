import React from 'react';
import ProductCollection from '../../components/ProductCollection.jsx';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import { usePageMeta } from '../../utils/usePageMeta.js';

export default function SearchPage() {
  const term = useUrlFilters().get('q').trim();
  usePageMeta({ title: term ? `Search: ${term}` : 'Search', noindex: true });
  return <ProductCollection title={term ? `Results for “${term}”` : 'All products'} description="Search by name, type or color across the whole shop." hasSearchBox={false} />;
}
