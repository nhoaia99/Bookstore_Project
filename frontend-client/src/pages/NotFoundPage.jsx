import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookX,
  Home,
  ArrowLeft,
  Search,
  BookOpen,
  Sparkles,
  Truck,
  Compass
} from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const POPULAR_TOPICS = [
    { label: 'Sách Bán Chạy', path: '/books?sort=sold_desc' },
    { label: 'Sách Văn Học', path: '/category/sach-van-hoc' },
    { label: 'Kỹ Năng Sống', path: '/category/sach-ky-nang-song' },
    { label: 'Sách Kinh Tế', path: '/category/sach-kinh-te' },
    { label: 'Truyện Tranh Manga', path: '/category/sach-thieu-nhi' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center font-sans space-y-8">
      {/* 404 Illustration Badge */}
      <div className="relative inline-block">
        <div className="w-28 h-28 sm:w-32 sm:h-32 bg-gradient-to-tr from-sky-100 via-rose-50 to-amber-100 text-rose-500 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-sky-500/10 rotate-3">
          <BookX className="w-14 h-14 sm:w-16 sm:h-16 text-rose-600 -rotate-3" />
        </div>
        <div className="absolute -top-2 -right-2 w-9 h-9 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-md animate-bounce">
          <Sparkles className="w-5 h-5" />
        </div>
      </div>

      {/* Tiêu đề & Thông điệp */}
      <div className="space-y-3">
        <span className="text-5xl sm:text-7xl font-black text-slate-900 tracking-tighter">
          404
        </span>
        <h1 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
          Trang Sách Này Chưa Được Xuất Bản!
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
          Đường dẫn bạn vừa truy cập có thể đã bị đổi tên, cuốn sách đã dọn sang kệ khác hoặc tạm thời không tồn tại.
        </p>
      </div>

      {/* Ô tìm kiếm trực tiếp trên trang 404 */}
      <div className="max-w-md mx-auto">
        <form onSubmit={handleSearch} className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm tựa sách, tác giả bạn cần..."
            className="w-full pl-11 pr-24 py-3 text-xs bg-white border border-slate-200 rounded-2xl shadow-sm focus:border-sky-500 outline-none font-medium text-slate-800"
          />
          <button
            type="submit"
            className="absolute right-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Tìm
          </button>
        </form>

        {/* Gợi ý danh mục phổ biến */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-400 text-[11px]">Hoặc xem:</span>
          {POPULAR_TOPICS.map((topic) => (
            <Link
              key={topic.label}
              to={topic.path}
              className="px-3 py-1 bg-slate-100 hover:bg-sky-50 hover:text-sky-600 text-slate-600 rounded-full text-[11px] font-semibold transition-colors"
            >
              {topic.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Các nút điều hướng nhanh */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs border border-slate-200 shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang trước</span>
        </button>

        <Link
          to="/"
          className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-sky-600/25 transition-all flex items-center gap-2 cursor-pointer hover:scale-105"
        >
          <Home className="w-4 h-4" />
          <span>Về trang chủ</span>
        </Link>

        <Link
          to="/tracking"
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <Truck className="w-4 h-4" />
          <span>Tra cứu đơn hàng</span>
        </Link>
      </div>
    </div>
  );
}
