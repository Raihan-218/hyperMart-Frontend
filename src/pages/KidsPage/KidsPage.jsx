import React from 'react';
import ProductCollection from '../../components/ProductCollection.jsx';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import { usePageMeta } from '../../utils/usePageMeta.js';

const DESCRIPTION = "Shop comfortable kidswear, from playful prints to everyday basics.";

export default function KidsPage() {
  const { page } = useUrlFilters();
  usePageMeta({ title: "Kids' clothing", description: DESCRIPTION, canonicalQuery: page > 1 ? `?page=${page}` : '' });
  return <ProductCollection category="kids" title="Kids' Collection" description={DESCRIPTION} />;
}
