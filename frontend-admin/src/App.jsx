import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { PopupProvider } from './context/PopupContext';
import AdminRoutes from './routes/AdminRoutes';
import ScrollToTop from './components/common/ScrollToTop';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <PopupProvider>
        <AdminAuthProvider>
          <AdminRoutes />
        </AdminAuthProvider>
      </PopupProvider>
    </BrowserRouter>
  );
}
