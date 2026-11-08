import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import AuthModal from '../components/common/AuthModal';
import ChangePasswordModal from '../components/common/ChangePasswordModal';
import BackToTopButton from '../components/common/BackToTopButton';
import ChatBot from '../components/common/ChatBot'; // <-- 1. Import ChatBot vào đây

export default function MainLayout() {
    return (
        <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-800">
            <Header />
            <main className="flex-1 pb-16">
                <Outlet />
            </main>
            <Footer />
            {/* Nút cuộn lên đầu trang */}
            <BackToTopButton />
            {/* Component Chatbot AI nổi ở góc màn hình */}
            <ChatBot />
            {/* Modal Popup Đăng nhập / Đăng ký không reload trang */}
            <AuthModal />
            {/* Modal Đổi mật khẩu hiển thị rõ ràng giữa màn hình */}
            <ChangePasswordModal />
        </div>
    );
}