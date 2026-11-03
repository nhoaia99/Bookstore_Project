import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import CustomerLayout from '../layouts/CustomerLayout';

// Import các trang chính (Pages)
import HomePage from '../pages/home/HomePage';
import BookListPage from '../pages/book/BookListPage';
import BookDetailPage from '../pages/book/BookDetailPage';
import CartPage from '../pages/cart/CartPage';
import CheckoutPage from '../pages/checkout/CheckoutPage';
import OrderSuccessPage from '../pages/checkout/OrderSuccessPage';
import PaymentReturnPage from '../pages/checkout/PaymentReturnPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

// Import Phân hệ tài khoản khách hàng
import ProfilePage from '../pages/account/ProfilePage';
import AddressBookPage from '../pages/account/AddressBookPage';
import OrderHistoryPage from '../pages/account/OrderHistoryPage';
import OrderDetailPage from '../pages/account/OrderDetailPage';
import WishlistPage from '../pages/account/WishlistPage';
import AuthorListPage from '../pages/author/AuthorListPage';
import AuthorDetailPage from '../pages/author/AuthorDetailPage';
import PublisherListPage from '../pages/publisher/PublisherListPage';
import PublisherDetailPage from '../pages/publisher/PublisherDetailPage';
import PromotionsPage from '../pages/promotions/PromotionsPage';
import OrderTrackingPage from '../pages/order/OrderTrackingPage';
import AboutPage from '../pages/static/AboutPage';
import ContactPage from '../pages/static/ContactPage';
import ShippingPolicyPage from '../pages/static/ShippingPolicyPage';
import ReturnPolicyPage from '../pages/static/ReturnPolicyPage';
import PrivacyPolicyPage from '../pages/static/PrivacyPolicyPage';
import OrderGuidePage from '../pages/static/OrderGuidePage';
import NotFoundPage from '../pages/NotFoundPage';
import Error429Page from '../pages/Error429Page';
import Error403Page from '../pages/Error403Page';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Khung giao diện chính bao gồm Header & Footer */}
      <Route path="/" element={<MainLayout />}>
        {/* 1. Trang chủ */}
        <Route index element={<HomePage />} />

        {/* 2. Danh mục, tìm kiếm & chi tiết sách */}
        <Route path="books" element={<BookListPage />} />
        <Route path="books/:slug" element={<BookDetailPage />} />
        <Route path="category/:slug" element={<BookListPage />} />
        <Route path="search" element={<BookListPage />} />
        <Route path="promotions" element={<PromotionsPage />} />
        <Route path="authors" element={<AuthorListPage />} />
        <Route path="authors/:slug" element={<AuthorDetailPage />} />
        <Route path="publishers" element={<PublisherListPage />} />
        <Route path="publishers/:slug" element={<PublisherDetailPage />} />
        <Route path="tracking" element={<OrderTrackingPage />} />

        {/* Các trang tĩnh & Chính sách hỗ trợ khách hàng */}
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="policy/shipping" element={<ShippingPolicyPage />} />
        <Route path="policy/return" element={<ReturnPolicyPage />} />
        <Route path="policy/privacy" element={<PrivacyPolicyPage />} />
        <Route path="help/order-tracking" element={<OrderGuidePage />} />

        {/* 3. Phân hệ giỏ hàng & thanh toán */}
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="checkout/vnpay-callback" element={<PaymentReturnPage />} />
        <Route path="payment/callback" element={<PaymentReturnPage />} />
        <Route path="order-success/:orderCode" element={<OrderSuccessPage />} />

        {/* 4. Phân hệ tài khoản khách hàng (bọc trong CustomerLayout với Sidebar điều hướng) */}
        <Route path="account" element={<CustomerLayout />}>
          <Route index element={<Navigate to="profile" replace />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="password" element={<Navigate to="profile" replace />} />
          <Route path="addresses" element={<AddressBookPage />} />
          <Route path="orders" element={<OrderHistoryPage />} />
          <Route path="orders/:orderCode" element={<OrderDetailPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
        </Route>

        {/* 5. Phân hệ xác thực */}
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* 6. Trang Lỗi Bảo Mật & Tần Suất */}
        <Route path="error/429" element={<Error429Page />} />
        <Route path="rate-limit" element={<Error429Page />} />
        <Route path="error/403" element={<Error403Page />} />
        <Route path="banned" element={<Error403Page />} />

        {/* 7. Trang 404 */}
        <Route path="404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
