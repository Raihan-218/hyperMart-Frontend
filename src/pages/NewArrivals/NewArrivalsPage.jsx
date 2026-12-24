import React from 'react';
import ProductCollection from '../../components/ProductCollection.jsx';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import { usePageMeta } from '../../utils/usePageMeta.js';

const DESCRIPTION = "The newest styles for men, women and kids, latest first.";

export default function NewArrivalsPage() {
  const { page } = useUrlFilters();
  usePageMeta({ title: "New arrivals", description: DESCRIPTION, canonicalQuery: page > 1 ? `?page=${page}` : '' });
  return <ProductCollection title="New Arrivals" description={DESCRIPTION} />;
}
