import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Sparkles } from 'lucide-react';
import BookCard from './BookCard';

/** Số sách hiển thị mỗi tab / lưới (một hàng 4 cột, đồng bộ với Flash Sale, Bán chạy, Sách mới) */
const GRID_SIZE = 4;
/** Tab cần ít nhất 2 cuốn mới hiển thị */
const MIN_TAB_BOOKS = 2;

/** Thứ tự & nhãn tab trên trang chủ theo key Backend trả về */
const TAB_ORDER = ['for_you', 'same_author', 'also_bought', 'from_search'];
const TAB_LABELS = {
  for_you: 'Dành cho bạn',
  same_author: 'Cùng tác giả',
  also_bought: 'Khách mua giống bạn',
};

/** Nhãn lý do ngắn gắn trên từng cuốn ở trang chi tiết */
const RELATED_BADGES = {
  also_bought: 'Hay được mua cùng',
  same_author: 'Cùng tác giả',
  same_category: 'Cùng thể loại',
};

const tabLabel = (section) => {
  if (section.key === 'from_search') {
    const match = section.title?.match(/"(.+)"/);
    return match ? `Tìm “${match[1]}”` : 'Theo tìm kiếm';
  }
  return TAB_LABELS[section.key] || section.title;
};

/**
 * TRANG CHỦ: một khung gợi ý có tab, mỗi tab là một hàng lưới 4 cột.
 * Chỉ nhận các khối dùng làm tab (for_you, same_author, also_bought, from_search); khối trống đã bị lọc từ service.
 */
export default function RecommendationTabs({ sections = [] }) {
  // Bỏ tab chỉ có 1 cuốn để lưới không bị trống trải
  const tabs = sections
    .filter((s) => TAB_ORDER.includes(s.key) && s.books.length >= MIN_TAB_BOOKS)
    .sort((a, b) => TAB_ORDER.indexOf(a.key) - TAB_ORDER.indexOf(b.key));
  const [activeIndex, setActiveIndex] = useState(0);

  if (!tabs.length) return null;
  const active = tabs[Math.min(activeIndex, tabs.length - 1)];

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-md shadow-rose-500/20 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">Gợi Ý Dành Cho Bạn</h2>
        </div>

        {tabs.length > 1 && (
          <div role="tablist" className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-1 px-1">
            {tabs.map((tab, index) => {
              const isActive = tab === active;
              return (
                <button
                  key={`${tab.key}-${index}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(index)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tabLabel(tab)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {active.reason && <p className="text-xs text-slate-500 -mt-1">{active.reason}</p>}

      <div role="tabpanel" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {active.books.slice(0, GRID_SIZE).map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  );
}

/**
 * TRANG CHỦ (cuối trang): dải gọn các sách đã xem gần đây — ảnh bìa nhỏ, tên, giá.
 */
export function RecentlyViewedStrip({ books = [] }) {
  if (!books.length) return null;

  return (
    <div className="bg-white rounded-2xl px-5 py-4 border border-slate-200/80 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-slate-400" />
        <h2 className="text-sm font-black text-slate-800">Bạn đã xem gần đây</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-none pb-1">
        {books.slice(0, 10).map((book) => (
          <Link
            key={book.id}
            to={`/books/${book.slug}`}
            className="flex items-center gap-2.5 shrink-0 w-56 p-2 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:bg-sky-50/50 transition-colors group"
          >
            <img
              src={book.images?.[0]}
              alt={book.title}
              className="w-9 h-12 object-cover rounded-md shrink-0"
              loading="lazy"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate group-hover:text-sky-600">{book.title}</p>
              <p className="text-xs font-black text-rose-600 mt-0.5">
                {book.salePrice.toLocaleString('vi-VN')} đ
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * TRANG CHI TIẾT: gộp các khối also_bought / same_author / same_category thành MỘT lưới 4 cuốn.
 * Lấy xen kẽ từng khối để lưới đa dạng, mỗi cuốn có nhãn lý do.
 */
export function RelatedBooksGrid({ sections = [] }) {
  const picked = [];
  const seen = new Set();
  const queues = sections.map((s) => ({ key: s.key, books: [...s.books] }));

  while (picked.length < GRID_SIZE && queues.some((q) => q.books.length)) {
    for (const queue of queues) {
      const book = queue.books.shift();
      if (book && !seen.has(book.id)) {
        seen.add(book.id);
        picked.push({ book, badge: RELATED_BADGES[queue.key] });
        if (picked.length >= GRID_SIZE) break;
      }
    }
  }

  if (!picked.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {picked.map(({ book, badge }) => (
        <div key={book.id} className="space-y-2">
          {badge && (
            <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-100">
              {badge}
            </span>
          )}
          <BookCard book={book} />
        </div>
      ))}
    </div>
  );
}
