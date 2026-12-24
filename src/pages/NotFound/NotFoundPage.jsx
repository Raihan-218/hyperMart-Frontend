import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container py-24 text-center">
      <h1 className="mb-3 text-3xl font-bold">Page not found</h1>
      <p className="mb-6">This page does not exist or has moved.</p>
      <Link to="/" className="rounded-full bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800">Continue shopping</Link>
    </div>
  );
}
