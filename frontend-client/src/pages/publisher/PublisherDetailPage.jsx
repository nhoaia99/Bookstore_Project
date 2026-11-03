import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  Calendar,
  ShieldCheck,
  BookOpen,
  SlidersHorizontal,
  RotateCcw,
  Search,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import publisherService from '../../services/publisherService';
import bookService from '../../services/bookService';
import BookCard from '../../components/book/BookCard';

export default function PublisherDetailPage() {
  const { slug } = useParams();
  const [publisher, setPublisher] = useState(null);
  const [allPublishers, setAllPublishers] = useState([]);
  const [publisherBooks, setPublisherBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const loadPublisherAndBooks = async () => {
      let data = null;
      try {
        const res = await publisherService.getPublisherByCode(slug ? slug.toUpperCase() : '');
        data = res?.data || res;
      } catch (err) {
        console.warn('Lỗi lấy thông tin NXB:', err);
      }

      try {
        const pubRes = await publisherService.getPublishers();
        const list = pubRes?.data || (Array.isArray(pubRes) ? pubRes : []);
        const normalizedList = list.map((p) => {
          const logoUrl =
            p.logoUrl ||
            p.logo_url ||
            p.logo ||
            'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
          return {
            ...p,
            logo: logoUrl,
            logoUrl,
            slug: p.slug || (p.code ? p.code.toLowerCase() : String(p.id)),
            description: p.description || 'Nhà xuất bản sách uy tín tại Việt Nam.',
            booksCount: p.booksCount ?? p.books_count ?? 0,
          };
        });
        if (isMounted) setAllPublishers(normalizedList);
        if (!data) {
          data = normalizedList.find(
            (p) =>
              p.slug?.toLowerCase() === slug?.toLowerCase() ||
              p.code?.toLowerCase() === slug?.toLowerCase() ||
              String(p.id) === String(slug)
          );
        }
      } catch {}

      if (data && isMounted) {
        const logoUrl =
          data.logoUrl ||
          data.logo_url ||
          data.logo ||
          'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
        setPublisher({
          id: data.id,
          name: data.name,
          code: data.code || '',
          slug: data.slug || (data.code ? data.code.toLowerCase() : String(data.id)),
          logo: logoUrl,
          logoUrl,
          description: data.description || 'Nhà xuất bản sách uy tín tại Việt Nam.',
          website: data.website || '#',
          address: data.address || 'Việt Nam',
          phone: data.phone || '1900 6868',
          email: data.email || 'contact@bookstore.vn',
          foundedYear: data.foundedYear || data.founded_year || null,
          booksCount: data.booksCount ?? data.books_count ?? 0,
        });
      }

      try {
        const bookRes = await bookService.getBooks({ size: 50 });
        if (isMounted) {
          const list = bookRes?.content || bookRes?.data?.content || [];
          const filtered = list.filter(
            (b) =>
              b.publisherCode?.toLowerCase() === slug?.toLowerCase() ||
              b.publisher?.code?.toLowerCase() === slug?.toLowerCase() ||
              (data?.id && b.publisherId === data.id)
          );
          setPublisherBooks(filtered);
        }
      } catch {
        if (isMounted) setPublisherBooks([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadPublisherAndBooks();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  // Bộ lọc & tìm kiếm
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('popular');

  // Danh mục sách thuộc NXB
  const availableCategories = useMemo(() => {
    const cats = new Map();
    publisherBooks.forEach((b) => {
      if (b.categorySlug && b.categoryName) {
        cats.set(b.categorySlug, b.categoryName);
      }
    });
    return Array.from(cats.entries()).map(([cSlug, name]) => ({ slug: cSlug, name }));
  }, [publisherBooks]);

  // Lọc và sắp xếp sách
  const filteredBooks = useMemo(() => {
    let result = [...publisherBooks];

    // Lọc theo từ khóa tìm kiếm
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) => b.title.toLowerCase().includes(q) || (b.authorName && b.authorName.toLowerCase().includes(q))
      );
    }

    // Lọc theo thể loại
    if (selectedCategory !== 'all') {
      result = result.filter((b) => b.categorySlug === selectedCategory);
    }

    // Sắp xếp
    if (sortBy === 'priceAsc') {
      result.sort((a, b) => a.salePrice - b.salePrice);
    } else if (sortBy === 'priceDesc') {
      result.sort((a, b) => b.salePrice - a.salePrice);
    } else if (sortBy === 'sold') {
      result.sort((a, b) => b.soldCount - a.soldCount);
    } else if (sortBy === 'newest') {
      result.sort((a, b) => b.publicationYear - a.publicationYear);
    } else {
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [publisherBooks, searchQuery, selectedCategory, sortBy]);

  // Các NXB đối tác khác
  const otherPublishers = useMemo(() => {
    if (!publisher) return [];
    return allPublishers.filter((p) => p.id !== publisher.id).slice(0, 4);
  }, [allPublishers, publisher]);

  if (isLoading || !publisher) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-3 font-sans">
        <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-sm font-bold text-slate-700">Đang tải thông tin Nhà xuất bản...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-400">Nhà xuất bản</span>
        <span>/</span>
        <span className="text-slate-800 font-semibold">{publisher.name}</span>
      </nav>

      {/* 2. HERO BANNER NHÀ XUẤT BẢN */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-indigo-100/50 via-sky-50/40 to-transparent rounded-full -mr-16 -mt-16 pointer-events-none"></div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start relative z-10">
          {/* Logo & Năm thành lập */}
          <div className="md:col-span-3 flex flex-col items-center text-center">
            <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-slate-50 border-2 border-slate-100 p-4 flex items-center justify-center shadow-inner group">
              <img
                src={publisher.logo}
                alt={publisher.name}
                className="max-h-full max-w-full object-contain rounded-2xl group-hover:scale-105 transition-transform"
              />
            </div>

            <div className="mt-4 flex items-center gap-1.5 px-3 py-1 bg-sky-50 text-sky-700 text-xs font-bold rounded-full">
              <Calendar className="w-3.5 h-3.5" />
              <span>Thành lập năm {publisher.foundedYear}</span>
            </div>

            <div className="mt-3 flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đối tác xuất bản chính hãng</span>
            </div>
          </div>

          {/* Chi tiết NXB & Thông tin liên hệ */}
          <div className="md:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {publisher.name}
                  </h1>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-mono text-slate-600 font-bold">
                    {publisher.code}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Đơn vị xuất bản & phát hành sách có bản quyền
                </p>
              </div>

              <div className="px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                <span className="text-base font-black text-sky-600 block">
                  {publisherBooks.length}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Tác phẩm phát hành</span>
              </div>
            </div>

            {/* Giới thiệu */}
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {publisher.description}
            </p>

            {/* Thông tin liên hệ chi tiết (Schema Publishers) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="flex items-start gap-2.5 text-slate-600">
                <MapPin className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                <span>{publisher.address}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Phone className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>Hotline: <strong>{publisher.phone}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="w-4 h-4 text-sky-500 flex-shrink-0" />
                <span>{publisher.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Globe className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <a
                  href={publisher.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-600 hover:underline flex items-center gap-1 font-semibold"
                >
                  {publisher.website.replace('https://', '')}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. KHU VỰC DANH MỤC SÁCH THUỘC NXB */}
      <div className="space-y-6">
        {/* Toolbar lọc và tìm kiếm */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Ô tìm kiếm trong danh mục NXB */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm sách của ${publisher.name}...`}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Lọc thể loại */}
            {availableCategories.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Thể loại:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">Tất cả thể loại</option>
                  {availableCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Sắp xếp */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="popular">Bán chạy nhất</option>
                <option value="newest">Mới nhất</option>
                <option value="priceAsc">Giá tăng dần</option>
                <option value="priceDesc">Giá giảm dần</option>
              </select>
            </div>

            {(selectedCategory !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="text-rose-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {/* Lưới sách NXB */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredBooks.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">
              Không tìm thấy sách nào của {publisher.name} theo điều kiện lọc
            </h3>
            <p className="text-xs text-slate-400">
              Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc để hiển thị toàn bộ sách.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Xem toàn bộ sách NXB
            </button>
          </div>
        )}
      </div>

      {/* 4. CÁC NXB ĐỐI TÁC KHÁC */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">
          Các Nhà Xuất Bản Uy Tín Khác
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {otherPublishers.map((other) => (
            <Link
              key={other.id}
              to={`/publishers/${other.slug || (other.code ? other.code.toLowerCase() : other.id)}`}
              className="p-4 rounded-2xl border border-slate-100 hover:border-sky-300 hover:shadow-md transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
            >
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 p-2 flex items-center justify-center">
                <img
                  src={other.logo || other.logoUrl}
                  alt={other.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <h4 className="text-xs font-bold text-slate-800 mt-3 group-hover:text-sky-600 transition-colors">
                {other.name}
              </h4>
              <span className="text-[10px] text-slate-400 mt-0.5">
                Thành lập {other.foundedYear}
              </span>
              <span className="text-[10px] text-sky-600 font-bold mt-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                Xem đầu sách &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
