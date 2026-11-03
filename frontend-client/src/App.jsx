import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { PopupProvider } from './context/PopupContext';
import AppRoutes from './routes/AppRoutes';
import ScrollToTop from './components/common/ScrollToTop';
import UserActivityTracker from './components/common/UserActivityTracker';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <UserActivityTracker />
      <PopupProvider>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </PopupProvider>
    </BrowserRouter>
  );
}
