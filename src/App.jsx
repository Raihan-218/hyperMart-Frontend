import React, { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import ProtectedRoute from './components/protectedRoute.jsx';

// CONTEXT PROVIDER
import { CartProvider } from './context/CartProvider.jsx';

// LAYOUT COMPONENTS
import Navbar from './components/Navbar/Navbar.jsx';
import Footer from './components/Footer/Footer.jsx';

// Pages load when they are first opened, except the home page.
import HomePage from './pages/HomePage/homePage.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import PageTitle from './components/PageTitle.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

const MensPage = lazy(() => import('./pages/MensPage/mensPage.jsx'));
const WomensPage = lazy(() => import('./pages/WomensPage/WomensPage.jsx'));
const KidsPage = lazy(() => import('./pages/KidsPage/KidsPage.jsx'));
const NewArrivalsPage = lazy(() => import('./pages/NewArrivals/NewArrivalsPage.jsx'));
const SearchPage = lazy(() => import('./pages/Search/SearchPage.jsx'));
const ProductDetailPage = lazy(() => import('./pages/productDetails/productDetails.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage/loginPage.jsx'));
const SignUpPage = lazy(() => import('./pages/SignUp/SignUpPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/PasswordReset/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/PasswordReset/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmail/VerifyEmailPage.jsx'));
const SupportPage = lazy(() => import('./pages/SupportPage/SupportPage.jsx'));
const CartPage = lazy(() => import('./pages/CartPage/CartPage.jsx'));
const ProfilePage = lazy(() => import('./pages/Profile/ProfilePage.jsx'));
const OrderPage = lazy(() => import('./pages/OrderPage/OrderPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFound/NotFoundPage.jsx'));

const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard.jsx'));
const AdminOrdersPage = lazy(() => import('./pages/Admin/AdminOrdersPage.jsx'));
const AdminOrderDetails = lazy(() => import('./pages/Admin/AdminOrderDetails.jsx'));
const AdminUsersPage = lazy(() => import('./pages/Admin/AdminUsersPage.jsx'));
const InventoryPage = lazy(() => import('./pages/Admin/InventoryPage.jsx'));
const AddProductPage = lazy(() => import('./pages/Admin/AddProductPage.jsx'));
const AdminProductEditPage = lazy(() => import('./pages/Admin/AdminProductEditPage.jsx'));

const titled = (title, page) => <PageTitle title={title}>{page}</PageTitle>;
const signedIn = (title, page) => <ProtectedRoute>{titled(title, page)}</ProtectedRoute>;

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
            <ScrollToTop />
            <Navbar theme={theme} handleThemeSwitch={handleThemeSwitch} />

            <main className="flex-grow">
              <Suspense fallback={<p className="container min-h-screen py-10" role="status">Loading…</p>}>
                <Routes>
                  {/* --- Public Routes --- */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/men" element={<MensPage />} />
                  <Route path="/women" element={<WomensPage />} />
                  <Route path="/kids" element={<KidsPage />} />
                  <Route path="/new-arrivals" element={<NewArrivalsPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/product/:id" element={<ProductDetailPage />} />
                  <Route path="/login" element={titled('Log in', <LoginPage />)} />
                  <Route path="/signup" element={titled('Create an account', <SignUpPage />)} />
                  <Route path="/forgot-password" element={titled('Forgot password', <ForgotPasswordPage />)} />
                  <Route path="/reset-password" element={titled('Reset password', <ResetPasswordPage />)} />
                  <Route path="/verify-email" element={titled('Verify your email', <VerifyEmailPage />)} />
                  <Route path="/about" element={<SupportPage pageKey="about" />} />
                  <Route path="/help" element={<SupportPage pageKey="help" />} />
                  <Route path="/contact" element={<SupportPage pageKey="contact" />} />
                  <Route path="/faq" element={<SupportPage pageKey="faq" />} />
                  <Route path="/track-order" element={<SupportPage pageKey="track-order" />} />
                  <Route path="/returns" element={<SupportPage pageKey="returns" />} />
                  <Route path="/privacy" element={<SupportPage pageKey="privacy" />} />
                  <Route path="/terms" element={<SupportPage pageKey="terms" />} />
                  <Route path="/shipping" element={<SupportPage pageKey="shipping" />} />
                  <Route path="/refunds" element={<SupportPage pageKey="refunds" />} />

                  {/* --- Customer Routes --- */}
                  <Route path="/cart" element={signedIn('Your cart', <CartPage />)} />
                  <Route path="/profile" element={signedIn('Your account', <ProfilePage />)} />
                  <Route path="/orders/:orderId" element={signedIn('Your order', <OrderPage />)} />

                  {/* --- Admin Protected Routes --- */}
                  <Route element={titled('Admin', <AdminRoute />)}>
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/orders" element={<AdminOrdersPage />} />
                    <Route path="/admin/orders/:orderId" element={<AdminOrderDetails />} />
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                    <Route path="/admin/inventory" element={<InventoryPage />} />
                    <Route path="/admin/add-product" element={<AddProductPage />} />
                    <Route path="/admin/products/:productId/edit" element={<AdminProductEditPage />} />
                  </Route>

                  <Route path="*" element={titled('Page not found', <NotFoundPage />)} />
                </Routes>
              </Suspense>
            </main>

            <Footer />
          </Router>
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
