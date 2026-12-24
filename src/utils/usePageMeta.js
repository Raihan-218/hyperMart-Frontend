import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_TITLE = 'HyperMart | Fashion for men, women and kids';
const SITE_DESCRIPTION = "Shop the latest men's, women's and kids' fashion at HyperMart, with secure online payment or cash on delivery across India.";

const setTag = (selector, tagName, attributes) => {
  let tag = document.head.querySelector(selector);
  if (!attributes) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement(tagName);
    document.head.append(tag);
  }
  Object.entries(attributes).forEach(([name, value]) => tag.setAttribute(name, value));
};

const setMeta = (key, name, content) => setTag(`meta[${key}="${name}"]`, 'meta', content && { [key]: name, content });

const applyMeta = ({ title, description, image, noindex, canonical, jsonLd }) => {
  const pageTitle = title ? `${title} | HyperMart` : SITE_TITLE;
  const pageDescription = String(description || SITE_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 160);
  document.title = pageTitle;
  setMeta('name', 'description', pageDescription);
  setMeta('name', 'robots', noindex && 'noindex');
  setMeta('property', 'og:title', pageTitle);
  setMeta('property', 'og:description', pageDescription);
  setMeta('property', 'og:image', image || `${window.location.origin}/assets/share.jpg`);
  setMeta('property', 'og:url', canonical);
  setTag('link[rel="canonical"]', 'link', canonical && { rel: 'canonical', href: canonical });

  document.head.querySelector('#page-json-ld')?.remove();
  if (jsonLd) {
    const script = document.createElement('script');
    script.id = 'page-json-ld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.append(script);
  }
};

// Sets what search engines and browser tabs show. canonicalQuery names a page that has its own content, such as "?page=2".
export const usePageMeta = ({ canonicalQuery = '', ...meta }) => {
  const { pathname } = useLocation();
  const key = JSON.stringify({ ...meta, canonical: meta.noindex ? undefined : `${window.location.origin}${pathname}${canonicalQuery}` });

  useEffect(() => {
    applyMeta(JSON.parse(key));
    return () => applyMeta({});
  }, [key]);
};
