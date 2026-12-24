import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import ProtectedRoute from './components/protectedRoute.jsx';

// CONTEXT PROVIDER
import { CartProvider } from './context/CartProvider.jsx';

// LAYOUT COMPONENTS
import Navbar from './components/Navbar/Navbar.jsx';
import Footer from './components/Footer/Footer.jsx';

// PAGE COMPONENTS
import HomePage from './pages/HomePage/homePage.jsx';
import MensPage from './pages/MensPage/mensPage.jsx';
import WomensPage from './pages/WomensPage/WomensPage.jsx';
import KidsPage from './pages/KidsPage/KidsPage.jsx';
import LoginPage from './pages/LoginPage/loginPage.jsx';
import ForgotPasswordPage from './pages/PasswordReset/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/PasswordReset/ResetPasswordPage.jsx';
import SignUpPage from './pages/SignUp/SignUpPage.jsx';
import CartPage from './pages/CartPage/CartPage.jsx';
import ProductDetailPage from './pages/productDetails/productDetails.jsx';
import ProfilePage from './pages/Profile/ProfilePage.jsx';
import OrderPage from './pages/OrderPage/OrderPage.jsx';
import VerifyEmailPage from './pages/VerifyEmail/VerifyEmailPage.jsx';
import SupportPage from './pages/SupportPage/SupportPage.jsx';

// Import Admin components
import AdminRoute from './components/AdminRoute.jsx';
import AdminDashboard from './pages/Admin/AdminDashboard.jsx';
import AddProductPage from './pages/Admin/AddProductPage.jsx';
import AdminProductEditPage from './pages/Admin/AdminProductEditPage.jsx';
import InventoryPage from './pages/Admin/InventoryPage.jsx';
import AdminOrderDetails from './pages/Admin/AdminOrderDetails.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

function App() {
  // --- THEME LOGIC ---
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleThemeSwitch = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <AuthProvider>

      <CartProvider>
        <div className="min-h-screen flex flex-col">
          <Router>
            <Navbar theme={theme} handleThemeSwitch={handleThemeSwitch} />

            <main className="flex-grow">
              <Routes>
                {/* --- Public Routes --- */}
                <Route path="/" element={<HomePage />} />
                <Route path="/men" element={<MensPage />} />
                <Route path="/women" element={<WomensPage />} />
                <Route path="/kids" element={<KidsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignUpPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/about" element={<SupportPage pageKey="about" />} />
                <Route path="/help" element={<SupportPage pageKey="help" />} />
                <Route path="/contact" element={<SupportPage pageKey="contact" />} />
                <Route path="/faq" element={<SupportPage pageKey="faq" />} />
                <Route path="/track-order" element={<SupportPage pageKey="track-order" />} />
                <Route path="/returns" element={<SupportPage pageKey="returns" />} />
                <Route path="/new-arrivals" element={<SupportPage pageKey="new-arrivals" />} />
                <Route path="/privacy" element={<SupportPage pageKey="privacy" />} />
                <Route path="/terms" element={<SupportPage pageKey="terms" />} />
                <Route path="/shipping" element={<SupportPage pageKey="shipping" />} />
                <Route path="/refunds" element={<SupportPage pageKey="refunds" />} />
                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute>
                      <CartPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/orders/:orderId"
                  element={
                    <ProtectedRoute>
                      <OrderPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="/product/:id" element={<ProductDetailPage />} />

                {/* --- Admin Protected Routes --- */}
                <Route element={<AdminRoute />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/add-product" element={<AddProductPage />} />
                  <Route path="/admin/products/:productId/edit" element={<AdminProductEditPage />} />
                  <Route path="/admin/inventory" element={<InventoryPage />} />
                  <Route path="/admin/orders/:orderId" element={<AdminOrderDetails />} />
                </Route>

              </Routes>
            </main>

            <Footer />
          </Router>
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
