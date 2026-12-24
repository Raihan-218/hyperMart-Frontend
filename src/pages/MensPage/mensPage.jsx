import React from 'react';
import ProductCollection from '../../components/ProductCollection.jsx';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import { usePageMeta } from '../../utils/usePageMeta.js';

const DESCRIPTION = "Upgrade your wardrobe with our latest men's wear. Find everyday essentials and statement pieces.";

export default function MensPage() {
  const { page } = useUrlFilters();
  usePageMeta({ title: "Men's clothing", description: DESCRIPTION, canonicalQuery: page > 1 ? `?page=${page}` : '' });
  return <ProductCollection category="men" title="Men's Collection" description={DESCRIPTION} />;
}
