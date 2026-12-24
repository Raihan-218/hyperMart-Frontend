import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-gray-100 dark:bg-[#0A0A0A] text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-[#262626]">
      <div className="container mx-auto px-6 py-12">
        {/* Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div>
            <h3 className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-2">hyperMart</h3>
            <p className="text-sm">Your one-stop destination for the latest trends in fashion for the whole family.</p>
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="font-semibold mb-4">Shop</h4>
            <ul className="space-y-2">
              <li><Link to="/men" className="hover:text-blue-600">Men</Link></li>
              <li><Link to="/women" className="hover:text-blue-600">Women</Link></li>
              <li><Link to="/kids" className="hover:text-blue-600">Kids</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-blue-600">New Arrivals</Link></li>
            </ul>
          </div>

          {/* Help Links */}
          <div>
            <h4 className="font-semibold mb-4">Help</h4>
            <ul className="space-y-2">
              <li><Link to="/contact" className="hover:text-blue-600">Contact Us</Link></li>
              <li><Link to="/faq" className="hover:text-blue-600">FAQs</Link></li>
              <li><Link to="/track-order" className="hover:text-blue-600">Track Order</Link></li>
            </ul>
          </div>

          {/* Policy Links */}
          <div>
            <h4 className="font-semibold mb-4">Policies</h4>
            <ul className="space-y-2">
              <li><Link to="/shipping" className="hover:text-blue-600">Shipping</Link></li>
              <li><Link to="/returns" className="hover:text-blue-600">Returns</Link></li>
              <li><Link to="/refunds" className="hover:text-blue-600">Refunds</Link></li>
              <li><Link to="/privacy" className="hover:text-blue-600">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-blue-600">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            © {new Date().getFullYear()} hyperMart. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;