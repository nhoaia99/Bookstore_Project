import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Search,
  BookOpen,
  MapPin,
  Phone,
  Calendar,
  ArrowRight,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import publisherService from '../../services/publisherService';
import bookService from '../../services/bookService';

export default function PublisherListPage() {
  const [publishers, setPublishers] = useState([]);
  const [books, setBooks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    publisherService.getPublishers().then((res) => {
      const list = res?.data || (Array.isArray(res) ? res : []);
      setPublishers(
        list.map((p) => {
          const logoUrl =
            p.logoUrl ||
            p.logo_url ||
            p.logo ||
            'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
          return {
            id: p.id,
            name: p.name,
            code: p.code || 'NXB',
            slug: p.slug || (p.code ? p.code.toLowerCase() : String(p.id)),
            logo: logoUrl,
            logoUrl,
            description: p.description || 'Nhà xuất bản sách uy tín tại Việt Nam.',
            website: p.website || '#',
            address: p.address || 'Việt Nam',
            phone: p.phone || '1900 6868',
            foundedYear: p.foundedYear || p.founded_year || null,
            booksCount: p.booksCount ?? p.books_count ?? 0,
          };
        })
      );
    }).catch((err) => {
      console.warn('Lỗi tải nhà xuất bản:', err);
      setPublishers([]);
    });

    bookService.getBooks({ size: 100 }).then((res) => {
      const bList = res?.content || res?.data?.content || [];
      setBooks(bList);
    }).catch(() => setBooks([]));
  }, []);

  const filteredPublishers = useMemo(() => {
    if (!searchQuery.trim()) return publishers;
    const q = searchQuery.toLowerCase().trim();
    return publishers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [publishers, searchQuery]);

  const getBookCount = (publisherId) => {
    const matchedPub = publishers.find((p) => p.id === publisherId);
    const counted = books.filter(
      (b) =>
        b.publisherId === publisherId ||
        b.publisher?.id === publisherId ||
        (matchedPub?.code && b.publisherCode?.toLowerCase() === matchedPub.code.toLowerCase())
    ).length;
    return counted || matchedPub?.booksCount || 0;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">Nhà xuất bản</span>
      </nav>

      {/* 2. HERO BANNER NHÀ XUẤT BẢN */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-950 text-white rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-indigo-300 text-xs font-bold border border-white/10">
            <Building2 className="w-3.5 h-3.5" /> Đối Tác Phát Hành Chính Hãng
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Các Nhà Xuất Bản Uy Tín Hàng Đầu Việt Nam
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            BookStore hợp tác trực tiếp với các đơn vị xuất bản lớn để mang đến cho bạn đọc 100% sách có bản quyền, chuẩn nội dung và đẹp về hình thức.
          </p>
        </div>
      </div>

      {/* 3. Ô TÌM KIẾM NHÀ XUẤT BẢN */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm NXB (Trẻ, Kim Đồng, Nhã Nam, First News...)"
            className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
          />
        </div>

        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-rose-600 text-xs font-bold hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xóa tìm kiếm
          </button>
        )}
      </div>

      {/* 4. LƯỚI DANH SÁCH NHÀ XUẤT BẢN */}
      {filteredPublishers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPublishers.map((pub) => {
            const count = getBookCount(pub.id);

            return (
              <div
                key={pub.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-sky-300 transition-all p-6 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  {/* Logo NXB & Năm thành lập */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 p-2 flex items-center justify-center flex-shrink-0 shadow-2xs">
                      <img
                        src={pub.logo}
                        alt={pub.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] font-mono font-bold text-slate-400 uppercase block">
                        {pub.code}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold mt-1">
                        <Calendar className="w-3 h-3 text-sky-600" /> Năm {pub.foundedYear}
                      </span>
                    </div>
                  </div>

                  {/* Tên NXB & Mô tả */}
                  <div>
                    <h3 className="text-base font-black text-slate-900 group-hover:text-sky-600 transition-colors">
                      {pub.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {pub.description}
                    </p>
                  </div>

                  {/* Thông tin ngắn */}
                  <div className="space-y-1.5 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                    <p className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                      <span className="truncate">{pub.address}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      <span>{pub.phone}</span>
                    </p>
                  </div>
                </div>

                {/* Footer thẻ NXB */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1 font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    {count} đầu sách
                  </span>

                  <Link
                    to={`/publishers/${pub.slug}`}
                    className="font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  >
                    <span>Xem danh mục</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">
            Không tìm thấy Nhà xuất bản nào
          </h3>
          <p className="text-xs text-slate-400">
            Thử tìm kiếm với tên hoặc từ khóa khác.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Xem tất cả NXB
          </button>
        </div>
      )}
    </div>
  );
}
