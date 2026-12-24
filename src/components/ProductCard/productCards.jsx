// src/components/ProductCard/productCards.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { imageSources, resizedImage } from '../../utils/images.js';
import { formatPrice } from '../../utils/orders.js';
import styles from './ProductCards.module.css';

const ProductCard = ({ product }) => {
  const image = product.images?.[0]?.url;
  const soldOut = product.inventory?.length > 0 && product.inventory.every(({ stock }) => stock <= 0);

  return (
    <Link to={`/product/${product._id}`} className={styles.productCard}>
      <div className={styles.imageContainer}>
        <img
          src={resizedImage(image, 500)}
          srcSet={imageSources(image, [250, 500, 750])}
          sizes="(max-width: 600px) 50vw, 270px"
          alt={product.name}
          loading="lazy"
          decoding="async"
          className={styles.productImage}
        />
        {soldOut && <span className={styles.soldOut}>Sold out</span>}
        <div className={styles.viewOverlay}>
          <span>View Details</span>
        </div>
      </div>
      <div className={styles.cardContent}>
        <h3 className={styles.productName}>{product.name}</h3>
        <p className={styles.productPrice}>{formatPrice(product.price)}</p>
        {product.numReviews > 0 && (
          <p className={styles.rating} aria-label={`Rated ${product.averageRating.toFixed(1)} out of 5 by ${product.numReviews}`}>
            <Star size={14} fill="currentColor" aria-hidden="true" /> {product.averageRating.toFixed(1)} ({product.numReviews})
          </p>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
