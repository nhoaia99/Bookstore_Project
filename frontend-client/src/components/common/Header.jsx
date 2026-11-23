import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  ChevronDown,
  ChevronRight,
  Menu,
  PhoneCall,
  Truck,
  Sparkles,
  BookOpen,
  TrendingUp,
  Smile,
  Globe,
  LogOut,
  ShoppingBag,
  Package,
  Layers,
  KeyRound,
  Clock,
  Check,
  X
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { categoryService } from '../../services/categoryService';
import bookService from '../../services/bookService';

const POPULAR_SEARCHES = ['Đắc Nhân Tâm', 'Mắt Biếc', 'Dale Carnegie', 'Nguyễn Nhật Ánh', 'Clean Code'];

/** Icon mặc định cho các danh mục gốc khi dữ liệu danh mục không có trường icon */
const CATEGORY_ICON_BY_SLUG = {
  'sach-kinh-te': 'TrendingUp',
  'sach-van-hoc': 'BookOpen',
  'sach-thieu-nhi': 'Smile',
  'sach-cong-nghe-thong-tin': 'Globe',
  'sach-ky-nang-song': 'Sparkles',
};

export default function Header() {
  const navigate = useNavigate();
  const { totalCount, totalAmount, cartItems } = useCart();
  const { user, isAuthenticated, logout, openAuthModal, openPasswordModal } = useAuth();

  // State quản lý danh mục và hover đa cấp
  const [categories, setCategories] = useState([]);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [activeParentCategory, setActiveParentCategory] = useState(null);

  // State tìm kiếm & Autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState('all');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // State menu người dùng & Refs
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const categoryMenuRef = useRef(null);
  const searchContainerRef = useRef(null);
  const categoryPickerRef = useRef(null);
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

  // Lịch sử tìm kiếm gần đây (lưu trên trình duyệt) & từ khóa phổ biến hiển thị khi ô tìm kiếm đang trống
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bookstore_recent_searches') || '[]').slice(0, 5);
    } catch {
      return [];
    }
  });

  const saveRecentSearch = (keyword) => {
    const next = [keyword, ...recentSearches.filter((k) => k.toLowerCase() !== keyword.toLowerCase())].slice(0, 5);
    setRecentSearches(next);
    try {
      localStorage.setItem('bookstore_recent_searches', JSON.stringify(next));
    } catch {
      /* bỏ qua khi trình duyệt chặn localStorage */
    }
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('bookstore_recent_searches');
    } catch {
      /* bỏ qua */
    }
  };

  const runSearch = (keyword) => {
    const q = keyword.trim();
    if (!q) return;
    saveRecentSearch(q);
    setSearchQuery(q);
    setIsSearchFocused(false);
    const catQuery = selectedCategorySlug !== 'all' ? `&category=${selectedCategorySlug}` : '';
    navigate(`/search?q=${encodeURIComponent(q)}${catQuery}`);
  };

  // Gợi ý Live Search Autocomplete (Sách + Tác giả) lấy từ GET /api/books?keyword=...
  const [searchSuggestions, setSearchSuggestions] = useState({ books: [], authors: [] });

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchSuggestions({ books: [], authors: [] });
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      bookService
        .getBooks({ keyword: q, size: 4, sort: 'sold_desc' }, { headers: { 'X-Live-Search': 'true' } })
        .then((res) => {
          if (cancelled) return;
          const lower = q.toLowerCase();
          const authorMap = new Map();
          res.content.forEach((book) =>
            book.authors.forEach((author) => {
              if (author.name.toLowerCase().includes(lower)) authorMap.set(author.id, author);
            })
          );
          setSearchSuggestions({
            books: res.content,
            authors: [...authorMap.values()].slice(0, 2),
          });
        })
        .catch(() => {
          if (!cancelled) setSearchSuggestions({ books: [], authors: [] });
        });
    }, 300); // debounce tránh gọi API sau mỗi phím gõ

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Tải danh mục đa cấp từ Backend (GET /api/categories/tree)
  useEffect(() => {
    categoryService
      .getCategoryTree()
      .then((data) => {
        if (data && data.length > 0) {
          setCategories(data);
          setActiveParentCategory(data[0]);
        }
      })
      .catch(() => setCategories([]));
  }, []);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target)) {
        setIsCategoryMenuOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchFocused(false);
      }
      if (categoryPickerRef.current && !categoryPickerRef.current.contains(e.target)) {
        setIsCategoryPickerOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsCategoryPickerOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const selectedCategoryName =
    categories.find((c) => c.slug === selectedCategorySlug)?.name || 'Tất cả danh mục';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(searchQuery);
  };

  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'TrendingUp':
        return <TrendingUp className="w-4 h-4 text-emerald-500" />;
      case 'BookOpen':
        return <BookOpen className="w-4 h-4 text-sky-500" />;
      case 'Sparkles':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'Smile':
        return <Smile className="w-4 h-4 text-rose-500" />;
      case 'Globe':
        return <Globe className="w-4 h-4 text-indigo-500" />;
      default:
        return <Layers className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-sm border-b border-slate-100 font-sans">
      {/* 1. TOP BANNER / ANNOUNCEMENT BAR */}
      <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-indigo-700 text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium bg-white/20 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3 text-amber-300" /> Khuyến Mãi Tháng
            </span>
            <span className="hidden sm:inline">
              Miễn phí vận chuyển toàn quốc cho đơn hàng từ <strong>250.000đ</strong>!
            </span>
          </div>

          <div className="flex items-center gap-5">
            <a
              href="tel:19006868"
              className="flex items-center gap-1.5 hover:text-sky-200 transition-colors"
            >
              <PhoneCall className="w-3 h-3" />
              <span>Hotline: 1900 6868 (24/7)</span>
            </a>
            <Link
              to="/tracking"
              className="hidden md:flex items-center gap-1.5 hover:text-sky-200 transition-colors"
            >
              <Truck className="w-3 h-3" />
              <span>Tra cứu đơn hàng</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. MAIN HEADER (Logo, Search, Actions) */}
      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-4 md:gap-8">
          {/* LOGO */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-slate-800 flex items-center">
                Book<span className="text-sky-600">Store</span>
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-medium -mt-1">
                Thế Giới Tri Thức
              </span>
            </div>
          </Link>

          {/* SEARCH BAR */}
          <div ref={searchContainerRef} className="flex-1 max-w-2xl relative">
            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className={`flex items-center h-11 rounded-full border transition-all ${
                isSearchFocused
                  ? 'bg-white border-sky-500 ring-4 ring-sky-100'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Search className="w-4 h-4 text-slate-400 ml-4 shrink-0" />

              {/* Input */}
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsSearchFocused(false);
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Tìm sách, tác giả, ISBN..."
                aria-label="Tìm sách, tác giả, ISBN"
                className="flex-1 min-w-0 h-full px-3 text-sm text-slate-800 placeholder-slate-400 bg-transparent outline-none"
              />

              {/* Clear button */}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa"
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 mr-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Lọc theo danh mục (chỉ hiện trên màn hình rộng) - dropdown tự vẽ thay cho <select> mặc định */}
              <div ref={categoryPickerRef} className="hidden xl:flex items-center relative h-6 border-l border-slate-200 pl-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsSearchFocused(false);
                    setIsCategoryPickerOpen((open) => !open);
                  }}
                  aria-haspopup="listbox"
                  aria-expanded={isCategoryPickerOpen}
                  aria-label="Lọc theo danh mục"
                  className={`flex items-center gap-1 max-w-[10rem] h-7 px-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategorySlug !== 'all'
                      ? 'bg-sky-50 text-sky-700'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <span className="truncate">{selectedCategoryName}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${isCategoryPickerOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isCategoryPickerOpen && (
                  <ul
                    role="listbox"
                    aria-label="Danh mục tìm kiếm"
                    className="absolute right-0 top-full mt-3 w-60 p-1.5 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50"
                  >
                    {[{ id: 'all', slug: 'all', name: 'Tất cả danh mục' }, ...categories].map((cat) => {
                      const isSelected = selectedCategorySlug === cat.slug;
                      return (
                        <li key={cat.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setSelectedCategorySlug(cat.slug);
                              setIsCategoryPickerOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-sky-50 text-sky-700 font-bold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                              {cat.slug === 'all' ? (
                                <Layers className="w-4 h-4 text-slate-500" />
                              ) : (
                                getCategoryIcon(cat.icon || CATEGORY_ICON_BY_SLUG[cat.slug])
                              )}
                            </span>
                            <span className="flex-1 truncate">{cat.name}</span>
                            {isSelected && <Check className="w-4 h-4 text-sky-600 shrink-0" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Search button */}
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="m-1 h-9 px-3 lg:px-5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 lg:hidden" />
                <span className="hidden lg:inline">Tìm kiếm</span>
              </button>
            </form>

            {/* GỢI Ý KHI Ô TÌM KIẾM ĐANG TRỐNG: tìm kiếm gần đây + phổ biến */}
            {isSearchFocused && !searchQuery.trim() && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 p-4 space-y-4">
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2 px-1">
                      <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                        Tìm kiếm gần đây
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-[11px] font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                    <div className="space-y-0.5">
                      {recentSearches.map((keyword) => (
                        <button
                          key={keyword}
                          type="button"
                          onClick={() => runSearch(keyword)}
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 text-left cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{keyword}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="block text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 px-1">
                    Tìm kiếm phổ biến
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((keyword) => (
                      <button
                        key={keyword}
                        type="button"
                        onClick={() => runSearch(keyword)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
                      >
                        <TrendingUp className="w-3 h-3" />
                        {keyword}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* LIVE SEARCH AUTOCOMPLETE DROPDOWN */}
            {isSearchFocused && searchQuery.trim().length >= 1 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in divide-y divide-slate-100">
                {searchSuggestions.books.length === 0 && searchSuggestions.authors.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Không tìm thấy kết quả nào phù hợp với "{searchQuery}"
                  </div>
                ) : (
                  <>
                    {/* Danh sách sách khớp */}
                    {searchSuggestions.books.length > 0 && (
                      <div className="p-3">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-2 mb-1.5 flex items-center justify-between">
                          <span>Sách phù hợp</span>
                          <span>{searchSuggestions.books.length} kết quả</span>
                        </div>
                        <div className="space-y-1">
                          {searchSuggestions.books.map((b) => (
                            <Link
                              key={b.id}
                              to={`/books/${b.slug}`}
                              onClick={() => setIsSearchFocused(false)}
                              className="flex items-center gap-3 p-2 rounded-xl hover:bg-sky-50 transition-colors group"
                            >
                              <img
                                src={b.images?.[0] || b.imageUrl}
                                alt={b.title}
                                className="w-9 h-12 object-cover rounded-md flex-shrink-0 shadow-xs"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 group-hover:text-sky-600 truncate">
                                  {b.title}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {b.authorName} • {b.publisherName}
                                </p>
                                <div className="flex items-baseline gap-2 mt-0.5">
                                  <span className="text-xs font-black text-rose-600">
                                    {b.salePrice.toLocaleString('vi-VN')} đ
                                  </span>
                                  {b.originalPrice > b.salePrice && (
                                    <span className="text-[10px] text-slate-400 line-through">
                                      {b.originalPrice.toLocaleString('vi-VN')} đ
                                    </span>
                                  )}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Danh sách tác giả khớp */}
                    {searchSuggestions.authors.length > 0 && (
                      <div className="p-3 bg-slate-50/50">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-2 mb-1.5">
                          Tác giả liên quan
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {searchSuggestions.authors.map((a) => (
                            <Link
                              key={a.id}
                              to={`/authors/${a.slug}`}
                              onClick={() => setIsSearchFocused(false)}
                              className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200/80 hover:border-sky-300 hover:bg-sky-50 transition-colors"
                            >
                              <img
                                src={a.avatarUrl}
                                alt={a.name}
                                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{a.name}</p>
                                <p className="text-[10px] text-slate-400">{a.role || 'Tác giả'}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Nút xem toàn bộ */}
                    <button
                      type="button"
                      onClick={(e) => {
                        setIsSearchFocused(false);
                        handleSearchSubmit(e);
                      }}
                      className="w-full py-2.5 px-4 text-center text-xs font-bold text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer flex items-center justify-center gap-1"
                    >
                      <span>Xem tất cả kết quả cho "{searchQuery}"</span>
                      <span>&rarr;</span>
                    </button>
                  </>
                )}
              </div>
            )}

          </div>

          {/* ACTION BUTTONS (Wishlist, Cart, Account) */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            {/* Wishlist */}
            <Link
              to="/account/wishlist"
              onClick={(e) => {
                if (!isAuthenticated) {
                  e.preventDefault();
                  openAuthModal('login');
                }
              }}
              className="relative p-2.5 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Sách yêu thích"
            >
              <Heart className="w-5 h-5" />
            </Link>

            {/* Mini Cart Button */}
            <Link
              to="/cart"
              onClick={(e) => {
                if (!isAuthenticated) {
                  e.preventDefault();
                  openAuthModal('login');
                }
              }}
              className="relative flex items-center gap-2 p-2 sm:px-3 sm:py-2 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors group"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" />
                {isAuthenticated && totalCount > 0 && (
                  <span className="absolute -top-2 -right-2.5 bg-rose-500 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow">
                    {totalCount > 99 ? '99+' : totalCount}
                  </span>
                )}
              </div>
              <div className="hidden lg:block text-left text-xs leading-tight">
                <span className="text-slate-500 block">Giỏ hàng</span>
                <span className="font-bold text-sky-800">
                  {isAuthenticated ? totalAmount.toLocaleString('vi-VN') : 0} đ
                </span>
              </div>
            </Link>

            {/* Account / Auth */}
            <div className="relative" ref={userMenuRef}>
              {isAuthenticated ? (
                <div>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                      {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="hidden md:inline text-xs font-semibold max-w-[100px] truncate">
                      {user?.fullName || 'Tài khoản'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-xs text-slate-400">Xin chào,</p>
                        <p className="text-sm font-bold text-slate-800 truncate">{user?.fullName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                      </div>
                      <Link
                        to="/account/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600"
                      >
                        <User className="w-4 h-4" /> Hồ sơ cá nhân
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          openPasswordModal();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 cursor-pointer text-left"
                      >
                        <KeyRound className="w-4 h-4" /> Đổi mật khẩu
                      </button>
                      <Link
                        to="/account/orders"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600"
                      >
                        <Package className="w-4 h-4" /> Đơn hàng của tôi
                      </Link>
                      <Link
                        to="/account/wishlist"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600"
                      >
                        <Heart className="w-4 h-4" /> Sách đã lưu
                      </Link>
                      <div className="border-t border-slate-100 my-1"></div>
                      <button
                        onClick={() => {
                          logout();
                          setIsUserMenuOpen(false);
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" /> Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-sky-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="hidden sm:inline-block px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors shadow-sm cursor-pointer"
                  >
                    Đăng ký
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. SUB-NAVBAR: MENU ĐA CẤP HOVER (TIKI/FAHASA STYLE) & QUICK LINKS */}
      <div className="bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between text-xs font-semibold text-slate-700">
          {/* MENU ĐA CẤP TRIGGER */}
          <div
            className="relative"
            ref={categoryMenuRef}
            onMouseEnter={() => {
              setIsCategoryMenuOpen(true);
              if (!activeParentCategory && categories.length > 0) {
                setActiveParentCategory(categories[0]);
              }
            }}
          >
            <button
              onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
              className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white px-5 py-2.5 rounded-t-lg transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
              <span className="uppercase tracking-wider font-bold">Danh Mục Sản Phẩm</span>
              <ChevronDown className="w-3.5 h-3.5 ml-1" />
            </button>

            {/* MEGAMENU CONTAINER (SPLIT HOVER MENU LIKE FAHASA/TIKI) */}
            {isCategoryMenuOpen && (
              <div
                className="absolute top-full left-0 w-[780px] bg-white rounded-b-2xl rounded-r-2xl shadow-2xl border border-slate-200 z-50 flex overflow-hidden animate-in fade-in"
                onMouseLeave={() => setIsCategoryMenuOpen(false)}
              >
                {/* CỘT TRÁI: DANH MỤC CHA (parent_id == null) */}
                <div className="w-64 bg-slate-50/70 border-r border-slate-200/80 py-2 flex flex-col">
                  {categories.map((cat) => {
                    const isSelected = activeParentCategory?.id === cat.id;
                    return (
                      <div
                        key={cat.id}
                        onMouseEnter={() => setActiveParentCategory(cat)}
                        className={`flex items-center justify-between px-4 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-white text-sky-600 font-bold border-l-4 border-sky-600 shadow-sm'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-sky-600'
                        }`}
                      >
                        <Link
                          to={`/category/${cat.slug}`}
                          onClick={() => setIsCategoryMenuOpen(false)}
                          className="flex items-center gap-2.5 flex-1"
                        >
                          {getCategoryIcon(cat.icon)}
                          <span>{cat.name}</span>
                        </Link>
                        {cat.children && cat.children.length > 0 && (
                          <ChevronRight
                            className={`w-3.5 h-3.5 transition-transform ${
                              isSelected ? 'text-sky-600 translate-x-0.5' : 'text-slate-400'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}

                  <div className="mt-auto p-3 border-t border-slate-200/80">
                    <Link
                      to="/books"
                      onClick={() => setIsCategoryMenuOpen(false)}
                      className="block text-center text-xs font-bold text-sky-600 hover:underline"
                    >
                      Xem tất cả sách &rarr;
                    </Link>
                  </div>
                </div>

                {/* CỘT PHẢI: DANH MỤC CON THEO PARENT ĐƯỢC HOVER */}
                <div className="flex-1 p-6 bg-white min-h-[360px] flex flex-col justify-between">
                  {activeParentCategory ? (
                    <div>
                      {/* Tiêu đề danh mục cha hiện tại */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                        <Link
                          to={`/category/${activeParentCategory.slug}`}
                          onClick={() => setIsCategoryMenuOpen(false)}
                          className="text-base font-bold text-slate-800 hover:text-sky-600 transition-colors flex items-center gap-2"
                        >
                          {getCategoryIcon(activeParentCategory.icon)}
                          {activeParentCategory.name}
                        </Link>
                        <Link
                          to={`/category/${activeParentCategory.slug}`}
                          onClick={() => setIsCategoryMenuOpen(false)}
                          className="text-xs text-sky-600 hover:underline font-semibold"
                        >
                          Xem tất cả &rarr;
                        </Link>
                      </div>

                      {/* Lưới danh mục con (Children) */}
                      {activeParentCategory.children && activeParentCategory.children.length > 0 ? (
                        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                          {activeParentCategory.children.map((sub) => (
                            <Link
                              key={sub.id}
                              to={`/category/${sub.slug}`}
                              onClick={() => setIsCategoryMenuOpen(false)}
                              className="group flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors text-slate-600 hover:text-sky-700"
                            >
                              <span className="text-xs group-hover:font-semibold">
                                {sub.name}
                              </span>
                              <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all" />
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="text-slate-400 text-xs italic py-8 text-center">
                          Chưa có thể loại con cho mục này.
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Banner ưu đãi dưới đáy mega menu */}
                  <div className="mt-6 p-3 rounded-xl bg-gradient-to-r from-sky-50 via-indigo-50 to-blue-50 border border-sky-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Ưu đãi đặc quyền thành viên
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Giảm thêm đến 15% cho mọi tựa sách bán chạy
                      </p>
                    </div>
                    <Link
                      to="/category/sach-kinh-te"
                      onClick={() => setIsCategoryMenuOpen(false)}
                      className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-semibold transition-colors"
                    >
                      Khám phá ngay
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* QUICK LINKS / NAVIGATION BAR */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className="hover:text-sky-600 transition-colors font-medium">
              Trang Chủ
            </Link>
            <Link to="/books" className="hover:text-sky-600 transition-colors font-medium">
              Tất Cả Sách
            </Link>
            <Link
              to="/promotions"
              className="flex items-center gap-1 hover:text-sky-600 transition-colors font-medium"
            >
              <span>Kho Voucher</span>
              <span className="bg-rose-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-bold animate-pulse">
                HOT
              </span>
            </Link>
            <Link to="/authors" className="hover:text-sky-600 transition-colors font-medium">
              Tác Giả
            </Link>
            <Link to="/publishers" className="hover:text-sky-600 transition-colors font-medium">
              Nhà Xuất Bản
            </Link>
            <Link to="/contact" className="hover:text-sky-600 transition-colors font-medium">
              Liên Hệ
            </Link>
            <Link to="/about" className="hover:text-sky-600 transition-colors font-medium">
              Về Chúng Tôi
            </Link>
          </nav>

          {/* QUICK SUPPORT INFO */}
          <div className="hidden lg:flex items-center gap-2 text-slate-500">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Cam kết 100% sách thật</span>
          </div>
        </div>
      </div>
    </header>
  );
}
