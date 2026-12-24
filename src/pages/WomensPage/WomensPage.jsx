import React from 'react';
import ProductCollection from '../../components/ProductCollection.jsx';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import { usePageMeta } from '../../utils/usePageMeta.js';

const DESCRIPTION = "Discover the latest in women's fashion, from elegant dresses to casual wear.";

export default function WomensPage() {
  const { page } = useUrlFilters();
  usePageMeta({ title: "Women's clothing", description: DESCRIPTION, canonicalQuery: page > 1 ? `?page=${page}` : '' });
  return <ProductCollection category="women" title="Women's Collection" description={DESCRIPTION} />;
}
