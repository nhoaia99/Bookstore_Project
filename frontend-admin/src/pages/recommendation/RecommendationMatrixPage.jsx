import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  User,
  BookOpen,
  TrendingUp,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Layers,
  ArrowRight,
  Bookmark,
  Users
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function RecommendationMatrixPage() {
  const [recommendUserId, setRecommendUserId] = useState('2');
  const [days, setDays] = useState(30);
  const [recommendData, setRecommendData] = useState(null);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loadingActiveUsers, setLoadingActiveUsers] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Tải danh sách người dùng có tương tác gần đây
  const loadActiveUsers = async () => {
    try {
      setLoadingActiveUsers(true);
      const users = await adminService.getActiveRecommendationUsers();
      setActiveUsers(users || []);
    } catch (err) {
      console.warn('Lỗi tải danh sách người dùng tương tác:', err?.message);
    } finally {
      setLoadingActiveUsers(false);
    }
  };

  const handleComputePreferences = async (userIdToCompute = recommendUserId, daysPeriod = days) => {
    const targetId = String(userIdToCompute).trim();
    if (!targetId) {
      showToast('Vui lòng nhập User ID!', 'error');
      return;
    }

    try {
      setRecommendLoading(true);
      const res = await adminService.getUserRecommendations(Number(targetId), daysPeriod);
      setRecommendData(res);
      showToast(`Đã tính toán xong ma trận sở thích cho User #${targetId}`);
    } catch (err) {
      showToast('Lỗi khi tính toán ma trận gợi ý: ' + err.message, 'error');
    } finally {
      setRecommendLoading(false);
    }
  };

  useEffect(() => {
    loadActiveUsers();
    handleComputePreferences('2', 30);
  }, []);

  // Tính tổng điểm thể loại để hiển thị thanh % tỷ lệ quan tâm
  const maxCategoryScore = recommendData?.preferredCategories?.reduce(
    (max, cat) => Math.max(max, Number(cat.preference_score || 0)),
    1
  ) || 1;

  const maxAuthorScore = recommendData?.preferredAuthors?.reduce(
    (max, a) => Math.max(max, Number(a.preference_score || 0)),
    1
  ) || 1;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast thông báo */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-xs font-bold transition-all animate-bounce ${
            toastMessage.type === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          )}
          <span>{toastMessage.message}</span>
        </div>
      )}

      {/* 1. HEADER TRANG */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Ma Trận Gợi Ý & Hồ Sơ Sở Thích
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide uppercase bg-indigo-100 text-indigo-700 border border-indigo-200">
            Recommendation Engine
          </span>
        </div>
        <p className="text-xs text-slate-500 max-w-3xl leading-relaxed">
          Phân tích hành vi tương tác ngầm (Implicit Feedback) trong 30 ngày từ bảng <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-600 font-mono text-[11px]">user_activity_logs</code> để xây dựng ma trận sở thích riêng biệt và gợi ý sách cá nhân hóa cho từng độc giả.
        </p>
      </div>

      {/* 2. MÔ HÌNH TRỌNG SỐ TƯƠNG TÁC NGẦM (IMPLICIT FEEDBACK WEIGHTS) */}
      <div className="bg-gradient-to-r from-indigo-50/80 via-sky-50/60 to-white p-6 rounded-3xl border border-indigo-100 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
            Mô Hình Trọng Số Tương Tác Ngầm (Implicit Feedback Weights)
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
          Hệ thống không chỉ dựa vào lượt xem mà kết hợp đa điểm tương tác để phản ánh chính xác mức độ quan tâm của người dùng:
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-bold text-center">
          <div className="p-3.5 bg-white rounded-2xl border border-indigo-100 shadow-2xs hover:border-indigo-300 transition-all">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">XEM CHI TIẾT</span>
            <span className="text-indigo-600 font-black text-base">+1 điểm</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">VIEW_BOOK</span>
          </div>
          <div className="p-3.5 bg-white rounded-2xl border border-indigo-100 shadow-2xs hover:border-indigo-300 transition-all">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">TÌM KIẾM TỪ KHÓA</span>
            <span className="text-indigo-600 font-black text-base">+2 điểm</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">SEARCH</span>
          </div>
          <div className="p-3.5 bg-white rounded-2xl border border-indigo-100 shadow-2xs hover:border-indigo-300 transition-all">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">BẤM ĐỌC THỬ</span>
            <span className="text-indigo-600 font-black text-base">+3 điểm</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">PREVIEW_SAMPLE</span>
          </div>
          <div className="p-3.5 bg-white rounded-2xl border border-indigo-100 shadow-2xs hover:border-indigo-300 transition-all">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">THÊM YÊU THÍCH</span>
            <span className="text-indigo-600 font-black text-base">+4 điểm</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">WISHLIST</span>
          </div>
          <div className="p-3.5 bg-white rounded-2xl border border-indigo-100 shadow-2xs hover:border-indigo-300 transition-all">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">THÊM VÀO GIỎ</span>
            <span className="text-indigo-600 font-black text-base">+5 điểm</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">ADD_TO_CART</span>
          </div>
          <div className="p-3.5 bg-white rounded-2xl border border-emerald-100 shadow-2xs hover:border-emerald-300 transition-all bg-emerald-50/20">
            <span className="text-slate-400 block text-[10px] font-extrabold uppercase">ĐẶT MUA HÀNG</span>
            <span className="text-emerald-600 font-black text-base">+10 điểm</span>
            <span className="text-[10px] text-emerald-600/70 block mt-0.5">PURCHASE</span>
          </div>
        </div>
      </div>

      {/* 3. KHUNG TRA CỨU USER & CHỌN NHANH */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <User className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-black text-slate-900 block">
                Tra Cứu Hồ Sơ Sở Thích Khách Hàng
              </span>
              <span className="text-xs text-slate-500">
                Nhập mã User ID hoặc chọn từ danh sách tài khoản đang có tương tác bên dưới
              </span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleComputePreferences();
            }}
            className="flex flex-wrap items-center gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Thời gian:</span>
              <select
                value={days}
                onChange={(e) => {
                  const newDays = Number(e.target.value);
                  setDays(newDays);
                  handleComputePreferences(recommendUserId, newDays);
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer"
              >
                <option value={7}>7 ngày qua</option>
                <option value={30}>30 ngày qua</option>
                <option value={90}>90 ngày qua</option>
              </select>
            </div>

            <div className="relative">
              <input
                type="number"
                value={recommendUserId}
                onChange={(e) => setRecommendUserId(e.target.value)}
                placeholder="Nhập User ID (VD: 2)..."
                className="pl-3.5 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none w-44 focus:border-indigo-500 transition-colors"
              />
              <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">#ID</span>
            </div>

            <button
              type="submit"
              disabled={recommendLoading}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-600/20 flex items-center gap-2"
            >
              {recommendLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tính...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tính Toán Ma Trận</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Danh sách người dùng có tương tác gần đây (Quick-select pills) */}
        {activeUsers.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" /> Chọn nhanh:
            </span>
            {activeUsers.slice(0, 8).map((u) => {
              const uId = u.user_id || u.id;
              const isSelected = String(uId) === String(recommendUserId);
              return (
                <button
                  key={uId}
                  type="button"
                  onClick={() => {
                    setRecommendUserId(String(uId));
                    handleComputePreferences(String(uId), days);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600'
                  }`}
                >
                  <span>User #{uId}</span>
                  <span className="text-[10px] opacity-75 font-normal">
                    ({u.full_name || u.email || 'Khách'})
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                    isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {u.total_events} logs
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. KẾT QUẢ PHÂN TÍCH MA TRẬN SỞ THÍCH */}
      {recommendLoading ? (
        <div className="py-16 bg-white rounded-3xl border border-slate-200 text-center space-y-3">
          <RefreshCw className="w-10 h-10 animate-spin mx-auto text-indigo-600" />
          <p className="font-black text-slate-800 text-sm">
            Đang quét dữ liệu tương tác trong {days} ngày của User #{recommendUserId}...
          </p>
          <p className="text-xs text-slate-400">
            Hệ thống đang tổng hợp điểm theo thể loại và tác giả từ các hành động xem sách, đọc thử, thêm giỏ, đặt hàng.
          </p>
        </div>
      ) : recommendData ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* CỘT 1: THỂ LOẠI YÊU THÍCH */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Top Thể Loại Quan Tâm Nhất</h3>
                  <span className="text-[10px] text-slate-400">Sở thích thể loại từ tương tác ngầm</span>
                </div>
              </div>
              <span className="text-[11px] text-indigo-600 font-black bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                {days} ngày gần nhất
              </span>
            </div>

            <div className="space-y-3">
              {(!recommendData.preferredCategories || recommendData.preferredCategories.length === 0) ? (
                <div className="py-10 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-600">Chưa có dữ liệu tương tác thể loại</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    User #{recommendUserId} chưa thực hiện các thao tác Xem chi tiết (+1đ), Đọc thử (+3đ), Thêm giỏ (+5đ) hoặc Mua hàng (+10đ).
                  </p>
                </div>
              ) : (
                recommendData.preferredCategories.map((cat, idx) => {
                  const score = Number(cat.preference_score || 0);
                  const percent = Math.min(100, Math.round((score / maxCategoryScore) * 100));
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50/80 hover:bg-indigo-50/30 border border-slate-100 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center shadow-xs ${
                              idx === 0
                                ? 'bg-amber-500 text-white ring-2 ring-amber-200'
                                : idx === 1
                                ? 'bg-slate-400 text-white'
                                : idx === 2
                                ? 'bg-amber-700/70 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div>
                            <span className="font-black text-slate-900 text-xs block">
                              {cat.category_name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {cat.interaction_count} lượt tương tác ghi nhận
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-indigo-600 font-black text-base block">
                            +{score} đ
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">Điểm sở thích</span>
                        </div>
                      </div>

                      {/* Thanh phần trăm mức độ quan tâm */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-200/70 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                          <span>Mức độ quan tâm</span>
                          <span className="font-bold text-indigo-600">{percent}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* CỘT 2: TÁC GIẢ YÊU THÍCH */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Top Tác Giả Quan Tâm Nhất</h3>
                  <span className="text-[10px] text-slate-400">Tác giả được đọc thử và mua nhiều nhất</span>
                </div>
              </div>
              <span className="text-[11px] text-emerald-600 font-black bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                {days} ngày gần nhất
              </span>
            </div>

            <div className="space-y-3">
              {(!recommendData.preferredAuthors || recommendData.preferredAuthors.length === 0) ? (
                <div className="py-10 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-600">Chưa có dữ liệu tương tác tác giả</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Hệ thống sẽ tự động liên kết sách tương tác với tác giả tương ứng ngay khi khách hàng thao tác.
                  </p>
                </div>
              ) : (
                recommendData.preferredAuthors.map((author, idx) => {
                  const score = Number(author.preference_score || 0);
                  const percent = Math.min(100, Math.round((score / maxAuthorScore) * 100));
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50/80 hover:bg-emerald-50/30 border border-slate-100 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center shadow-xs ${
                              idx === 0
                                ? 'bg-emerald-600 text-white ring-2 ring-emerald-200'
                                : idx === 1
                                ? 'bg-slate-400 text-white'
                                : idx === 2
                                ? 'bg-teal-700/70 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div>
                            <span className="font-black text-slate-900 text-xs block">
                              {author.author_name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {author.interaction_count} lượt tương tác ghi nhận
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-emerald-600 font-black text-base block">
                            +{score} đ
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">Điểm sở thích</span>
                        </div>
                      </div>

                      {/* Thanh phần trăm mức độ quan tâm */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-200/70 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-emerald-600 h-2 rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                          <span>Mức độ quan tâm</span>
                          <span className="font-bold text-emerald-600">{percent}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

