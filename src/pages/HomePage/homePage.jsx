// src/pages/HomePage/HomePage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { getProductsByCategory } from '../../services/productService';
import ProductCard from '../../components/ProductCard/productCards.jsx';
import cardStyles from '../../components/ProductCard/ProductCards.module.css';
import { useLoad } from '../../utils/useLoad.js';
import { usePageMeta } from '../../utils/usePageMeta.js';
import styles from './HomePage.module.css';

const FEATURED = 5;
const SECTIONS = [
  { category: 'men', title: 'For Men', description: "Discover the latest trends in men's fashion, from casual wear to formal attire." },
  { category: 'women', title: 'For Women', description: "Explore our women's collection for chic, comfortable, and stylish outfits." },
  { category: 'kids', title: 'For Kids', description: 'Fun, durable, and trendy kidswear for every age. Shop playful prints and comfy basics.' },
];

const FeaturedSection = ({ category, title, description }) => {
  const { data, error } = useLoad(() => getProductsByCategory(category, { limit: FEATURED, options: false }), category, `home-${category}`);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          <p className={styles.sectionDescription}>{description}</p>
        </div>
        <Link to={`/${category}`} className={styles.viewAllLink}>View All</Link>
      </div>
      {error ? <p role="alert">These products could not be loaded. Please refresh the page.</p> : (
        <div className={styles.productGrid} aria-busy={!data}>
          {data
            ? data.products.map((product) => <ProductCard key={product._id} product={product} />)
            : Array.from({ length: FEATURED }, (_, index) => <div key={index} className={`${cardStyles.productCard} ${cardStyles.placeholder}`} />)}
        </div>
      )}
    </section>
  );
};

const HomePage = () => {
  usePageMeta({});

  return (
    <div className="container">
      {/* Hero Section */}
      <div className={styles.hero}>
        <img
          className={styles.heroImage}
          src="/assets/hero-1600.webp"
          srcSet="/assets/hero-800.webp 800w, /assets/hero-1600.webp 1600w"
          sizes="(max-width: 1200px) 100vw, 1200px"
          alt=""
          fetchPriority="high"
        />
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>New Season Arrivals</h1>
          <p className={styles.heroSubtitle}>Check out all the new trends for this season</p>
          <Link to="/new-arrivals" className={styles.heroButton}>Shop The Collection</Link>
        </div>
      </div>

      {SECTIONS.map((section) => <FeaturedSection key={section.category} {...section} />)}
    </div>
  );
};

export default HomePage;
