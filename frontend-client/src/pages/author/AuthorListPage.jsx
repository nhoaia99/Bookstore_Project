import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Globe,
  BookOpen,
  Award,
  ArrowRight,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import authorService from '../../services/authorService';
import bookService from '../../services/bookService';

export default function AuthorListPage() {
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [searchName, setSearchName] = useState('');
  const [selectedLetter, setSelectedLetter] = useState('ALL');
  const [selectedNationality, setSelectedNationality] = useState('ALL');

  useEffect(() => {
    authorService.getAuthors().then((res) => {
      const list = res?.data || (Array.isArray(res) ? res : []);
      setAuthors(
        list.map((a) => {
          const avatarUrl =
            a.avatarUrl ||
            a.avatar_url ||
            a.avatar ||
            'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80';
          const biography = a.biography || a.bio || 'Tác giả nổi tiếng với nhiều tác phẩm giá trị.';
          return {
            id: a.id,
            name: a.name,
            slug: a.slug,
            avatar: avatarUrl,
            avatarUrl,
            nationality: a.nationality || 'Việt Nam',
            role: a.role || 'Tác giả',
            bio: biography,
            biography,
            birthYear: a.birthYear || a.birth_year || null,
            deathYear: a.deathYear || a.death_year || null,
            award: a.award || null,
            booksCount: a.booksCount ?? a.books_count ?? 0,
          };
        })
      );
    }).catch((err) => {
      console.warn('Lỗi tải tác giả:', err);
      setAuthors([]);
    });

    bookService.getBooks({ size: 100 }).then((res) => {
      const bList = res?.content || res?.data?.content || [];
      setBooks(bList);
    }).catch(() => setBooks([]));
  }, []);

  // Bảng chữ cái A - Z
  const ALPHABETS = ['ALL', 'A', 'B', 'C', 'D', 'G', 'H', 'J', 'K', 'M', 'N', 'P', 'Q', 'T', 'V'];

  // Danh sách quốc tịch duy nhất
  const nationalities = useMemo(() => {
    const list = new Set(authors.map((a) => a.nationality).filter(Boolean));
    return ['ALL', ...Array.from(list)];
  }, [authors]);

  // Lọc tác giả
  const filteredAuthors = useMemo(() => {
    return authors.filter((author) => {
      // Lọc theo tên tìm kiếm
      if (searchName.trim()) {
        const q = searchName.toLowerCase().trim();
        if (!author.name.toLowerCase().includes(q)) return false;
      }

      // Lọc theo chữ cái đầu
      if (selectedLetter !== 'ALL') {
        const lastName = author.name.split(' ').pop(); // Tên hoặc chữ cái đầu họ
        const firstLetter = author.name.charAt(0).toUpperCase();
        const lastLetter = lastName.charAt(0).toUpperCase();
        if (firstLetter !== selectedLetter && lastLetter !== selectedLetter) return false;
      }

      // Lọc theo quốc tịch
      if (selectedNationality !== 'ALL') {
        if (author.nationality !== selectedNationality) return false;
      }

      return true;
    });
  }, [authors, searchName, selectedLetter, selectedNationality]);

  // Đếm số lượng sách của từng tác giả từ DB
  const getBookCount = (authorId) => {
    const matchedAuthor = authors.find((x) => x.id === authorId);
    const counted = books.filter((b) => {
      if (b.authors && Array.isArray(b.authors)) {
        return b.authors.some((a) => a.id === authorId || a.name === matchedAuthor?.name);
      }
      return b.authorId === authorId;
    }).length;
    return counted || matchedAuthor?.booksCount || 0;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">Tác giả</span>
      </nav>

      {/* 2. HERO BANNER TÁC GIẢ */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-sky-300 text-xs font-bold border border-white/10">
            <Users className="w-3.5 h-3.5" /> Danh Bạ Tác Giả BookStore
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Khám Phá Những Cây Bút Xuất Sắc Nhất Mọi Thời Đại
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Nơi hội tụ những nhà văn, học giả, triết gia và chuyên gia hàng đầu thế giới và Việt Nam. Tìm kiếm tác phẩm yêu thích theo tên tác giả bạn mến mộ.
          </p>
        </div>
      </div>

      {/* 3. THANH CÔNG CỤ TÌM KIẾM & BỘ LỌC */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm space-y-4">
        {/* Hàng 1: Tìm kiếm & Lọc quốc gia */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Tìm kiếm theo tên tác giả (Nguyễn Nhật Ánh, Dale Carnegie...)"
              className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Quốc tịch:</span>
            <select
              value={selectedNationality}
              onChange={(e) => setSelectedNationality(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
            >
              {nationalities.map((nat) => (
                <option key={nat} value={nat}>
                  {nat === 'ALL' ? 'Tất cả quốc gia' : nat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hàng 2: Lọc theo bảng chữ cái A - Z */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs border-t border-slate-100 pt-3">
          <span className="text-[11px] text-slate-400 mr-1 font-semibold">Ký tự:</span>
          {ALPHABETS.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`w-8 h-8 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center flex-shrink-0 ${
                selectedLetter === letter
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-sky-600'
              }`}
            >
              {letter}
            </button>
          ))}

          {(selectedLetter !== 'ALL' || selectedNationality !== 'ALL' || searchName) && (
            <button
              type="button"
              onClick={() => {
                setSelectedLetter('ALL');
                setSelectedNationality('ALL');
                setSearchName('');
              }}
              className="ml-auto text-rose-600 text-xs font-bold hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap pl-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* 4. LƯỚI DANH SÁCH TÁC GIẢ */}
      {filteredAuthors.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAuthors.map((author) => {
            const count = getBookCount(author.id);
            return (
              <div
                key={author.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-sky-300 transition-all p-6 flex flex-col justify-between text-center group"
              >
                <div className="space-y-3">
                  {/* Avatar tác giả */}
                  <div className="relative mx-auto w-24 h-24">
                    <img
                      src={author.avatar}
                      alt={author.name}
                      className="w-full h-full rounded-full object-cover shadow-md border-2 border-slate-100 group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-[10px]">
                      <Globe className="w-3.5 h-3.5 text-sky-600" />
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900 group-hover:text-sky-600 transition-colors">
                      {author.name}
                    </h3>
                    <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span>{author.nationality}</span>
                      {author.birthYear && (
                        <>
                          <span>•</span>
                          <span>
                            {author.birthYear}
                            {author.deathYear ? ` - ${author.deathYear}` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {author.award && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200/80">
                      <Award className="w-3 h-3 text-amber-500" /> {author.award}
                    </span>
                  )}

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {author.bio}
                  </p>
                </div>

                {/* Footer thẻ tác giả */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1 font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    {count} tác phẩm
                  </span>

                  <Link
                    to={`/authors/${author.slug}`}
                    className="font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  >
                    <span>Xem sách</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">
            Không tìm thấy tác giả nào theo bộ lọc
          </h3>
          <p className="text-xs text-slate-400">
            Vui lòng thử tìm kiếm với từ khóa khác hoặc bấm xóa bộ lọc.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLetter('ALL');
              setSelectedNationality('ALL');
              setSearchName('');
            }}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Xem tất cả tác giả
          </button>
        </div>
      )}
    </div>
  );
}
