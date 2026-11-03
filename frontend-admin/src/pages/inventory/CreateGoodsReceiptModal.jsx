import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  PackagePlus,
  Building2,
  CheckCircle2,
  Clock,
  Calculator,
  Search,
  BookOpen
} from 'lucide-react';
import adminService from '../../services/adminService';
import { usePopup } from '../../context/PopupContext';

// Danh sách Nhà cung cấp mẫu đồng bộ từ seed_data.sql (dự phòng khi backend chưa khởi động)
export const DEFAULT_SUPPLIERS = [
  { id: 1, code: 'SUP-TRE', name: 'Công Ty TNHH MTV Nhà Xuất Bản Trẻ', phone: '02839316289', email: 'hopdong@nxbtre.com.vn', contactName: 'Nguyễn Văn A', status: 'active', debtAmount: 28500000 },
  { id: 2, code: 'SUP-FAHASA', name: 'Công Ty Cổ Phần Phát Hành Sách TP.HCM (Fahasa)', phone: '02838225446', email: 'kinhdoanh@fahasa.com.vn', contactName: 'Trần Thị B', status: 'active', debtAmount: 0 },
  { id: 3, code: 'SUP-FIRSTNEWS', name: 'Công Ty Văn Hóa Sáng Tạo Trí Việt (First News)', phone: '02838227979', email: 'banquyen@firstnews.com.vn', contactName: 'Lê Minh C', status: 'active', debtAmount: 15400000 },
  { id: 4, code: 'SUP-KIMDONG', name: 'Nhà Xuất Bản Kim Đồng - Chi Nhánh Miền Nam', phone: '02839390236', email: 'cskh@nxbkimdong.com.vn', contactName: 'Phạm Thanh D', status: 'active', debtAmount: 0 },
  { id: 5, code: 'SUP-NHANAM', name: 'Công Ty Cổ Phần Văn Hóa & Truyền Thông Nhã Nam', phone: '02435146875', email: 'phathanh@nhanam.vn', contactName: 'Hoàng Kim E', status: 'active', debtAmount: 8200000 },
];

export const DEFAULT_BOOKS = [
  { id: 1, title: 'Đắc Nhân Tâm', sku: 'BOK-1', salePrice: 86000, costPrice: 48000, stockQuantity: 3, thumbnailUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80' },
  { id: 2, title: 'Nhà Giả Kim', sku: 'BOK-2', salePrice: 79000, costPrice: 42000, stockQuantity: 2, thumbnailUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80' },
  { id: 3, title: 'Tuổi Trẻ Đáng Giá Bao Nhiêu', sku: 'BOK-3', salePrice: 90000, costPrice: 50000, stockQuantity: 0, thumbnailUrl: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=400&q=80' },
  { id: 4, title: 'Cây Cam Ngọt Của Tôi', sku: 'BOK-4', salePrice: 108000, costPrice: 62000, stockQuantity: 4, thumbnailUrl: 'https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?auto=format&fit=crop&w=400&q=80' },
  { id: 5, title: 'Tôi Tự Học', sku: 'BOK-5', salePrice: 65000, costPrice: 35000, stockQuantity: 1, thumbnailUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80' },
];

export default function CreateGoodsReceiptModal({ isOpen, onClose, onSuccess, initialBook = null }) {
  const { warning: popupWarning, error: popupError, success: popupSuccess } = usePopup();
  const [suppliers, setSuppliers] = useState(DEFAULT_SUPPLIERS);
  const [allBooks, setAllBooks] = useState(DEFAULT_BOOKS);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [supplierId, setSupplierId] = useState(String(DEFAULT_SUPPLIERS[0]?.id || '1'));
  const [receiptCode, setReceiptCode] = useState('');
  const [status, setStatus] = useState('pending_approval'); // 'pending_approval' | 'completed'
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [discountRate, setDiscountRate] = useState(0);
  const [note, setNote] = useState('');

  // Quick Add Supplier State
  const [isQuickSupplierOpen, setIsQuickSupplierOpen] = useState(false);
  const [quickSupplier, setQuickSupplier] = useState({
    code: '',
    name: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    taxCode: '',
  });
  const [savingQuickSupplier, setSavingQuickSupplier] = useState(false);
  const [quickSupplierError, setQuickSupplierError] = useState('');

  // Items State
  const [items, setItems] = useState([]);
  const [selectedBookToAdd, setSelectedBookToAdd] = useState('');

  // Sinh mã phiếu tự động
  const generateReceiptCode = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const h = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `PNK-${y}${m}${d}-${h}${min}`;
  };

  useEffect(() => {
    if (isOpen) {
      setReceiptCode(generateReceiptCode());
      loadInitialData();
    }
  }, [isOpen]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [supListRes, booksRes] = await Promise.allSettled([
        adminService.getSuppliers(),
        adminService.getBooks({ page: 0, size: 100 }),
      ]);

      let sups = DEFAULT_SUPPLIERS;
      try {
        const stored = localStorage.getItem('bookstore_custom_suppliers');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) sups = parsed;
        }
      } catch {}

      if (supListRes.status === 'fulfilled' && supListRes.value) {
        const fetchedSups = Array.isArray(supListRes.value)
          ? supListRes.value
          : supListRes.value.content || [];
        if (fetchedSups.length > 0) {
          sups = fetchedSups;
        }
      }
      setSuppliers(sups);
      // Đảm bảo supplierId luôn trỏ tới 1 NCC hợp lệ và đang active
      setSupplierId((prev) => {
        const matched = sups.find((s) => String(s.id) === String(prev));
        if (matched && matched.status !== 'inactive') return String(prev);
        const firstActive = sups.find((s) => s.status !== 'inactive');
        return firstActive ? String(firstActive.id) : (sups.length > 0 ? String(sups[0].id) : '');
      });

      let books = DEFAULT_BOOKS;
      if (booksRes.status === 'fulfilled' && booksRes.value) {
        const fetchedBooks = booksRes.value?.content || (Array.isArray(booksRes.value) ? booksRes.value : []);
        if (fetchedBooks.length > 0) {
          books = fetchedBooks;
        }
      }
      setAllBooks(books);

      // Nếu có initialBook được truyền từ ngoài vào (VD từ Dashboard nút Nhập kho)
      if (initialBook) {
        const found = books.find((b) => b.id === initialBook.id) || initialBook;
        const defaultCost = Number(found.costPrice || found.cost_price || Math.round(Number(found.salePrice || found.sale_price || 100000) * 0.6));
        setItems([
          {
            bookId: found.id,
            title: found.title,
            sku: found.sku || `SKU-${found.id}`,
            thumbnail: found.thumbnailUrl || found.thumbnail || found.previewFileUrl || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
            currentStock: Number(found.stockQuantity ?? found.stock_quantity ?? 0),
            quantity: 50,
            importPrice: defaultCost,
            discountRate: 0,
            note: 'Nhập bổ sung khẩn cấp theo cảnh báo tồn kho',
          },
        ]);
      } else if (books.length > 0) {
        // Mặc định chọn cuốn đầu tiên
        const b0 = books[0];
        const defaultCost = Number(b0.costPrice || b0.cost_price || Math.round(Number(b0.salePrice || b0.sale_price || 100000) * 0.6));
        setItems([
          {
            bookId: b0.id,
            title: b0.title,
            sku: b0.sku,
            thumbnail: b0.thumbnailUrl || b0.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
            currentStock: Number(b0.stockQuantity ?? b0.stock_quantity ?? 0),
            quantity: 50,
            importPrice: defaultCost,
            discountRate: 0,
            note: '',
          },
        ]);
      }
    } catch (err) {
      console.warn('Lỗi nạp dữ liệu ban đầu cho phiếu nhập kho:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = (bookId) => {
    if (!bookId) return;
    const found = allBooks.find((b) => String(b.id) === String(bookId));
    if (!found) return;

    // Tránh trùng lặp
    if (items.some((it) => it.bookId === found.id)) {
      popupWarning('Đầu sách này đã có trong danh sách nhập hàng!', 'Thông Báo');
      return;
    }

    const defaultCost = Number(found.costPrice || found.cost_price || Math.round(Number(found.salePrice || found.sale_price || 100000) * 0.6));
    setItems((prev) => [
      ...prev,
      {
        bookId: found.id,
        title: found.title,
        sku: found.sku,
        thumbnail: found.thumbnailUrl || found.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
        currentStock: Number(found.stockQuantity ?? found.stock_quantity ?? 0),
        quantity: 50,
        importPrice: defaultCost,
        discountRate: 0,
        note: '',
      },
    ]);
    setSelectedBookToAdd('');
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Tính toán tài chính
  const subtotal = items.reduce((sum, it) => {
    const qty = Number(it.quantity) || 0;
    const price = Number(it.importPrice) || 0;
    const disc = Number(it.discountRate) || 0;
    const netPrice = price * (1 - disc / 100);
    return sum + qty * netPrice;
  }, 0);

  const discountAmount = subtotal * (Number(discountRate) / 100);
  const totalAmount = subtotal - discountAmount;
  const totalUnits = items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);

  // Thêm nhanh Nhà Cung Cấp ngay trong modal tạo phiếu
  const handleSaveQuickSupplier = async (e) => {
    e.preventDefault();
    setQuickSupplierError('');
    if (!quickSupplier.name.trim() || !quickSupplier.phone.trim()) {
      setQuickSupplierError('Vui lòng điền tên và số điện thoại nhà cung cấp!');
      return;
    }
    setSavingQuickSupplier(true);
    try {
      const generatedCode = quickSupplier.code.trim() || `NCC-${Date.now().toString().slice(-4)}`;
      const payload = {
        code: generatedCode.toUpperCase(),
        name: quickSupplier.name.trim(),
        contactName: quickSupplier.contactName.trim(),
        phone: quickSupplier.phone.trim(),
        email: quickSupplier.email.trim(),
        address: quickSupplier.address.trim(),
        taxCode: quickSupplier.taxCode.trim(),
      };

      let newSup = null;
      try {
        newSup = await adminService.createSupplier(payload);
      } catch (apiErr) {
        console.warn('[CreateGoodsReceiptModal] Lỗi API tạo NCC, tạo NCC tạm thời:', apiErr);
      }

      if (!newSup || !newSup.id) {
        newSup = {
          id: Date.now(),
          ...payload,
          status: 'active',
          debtAmount: 0,
        };
      }

      // Đưa nhà cung cấp mới lên đầu danh sách và chọn luôn
      setSuppliers((prev) => [newSup, ...prev]);
      setSupplierId(String(newSup.id));
      setIsQuickSupplierOpen(false);
      setQuickSupplier({
        code: '',
        name: '',
        contactName: '',
        phone: '',
        email: '',
        address: '',
        taxCode: '',
      });
    } catch (err) {
      setQuickSupplierError(err.message || 'Lỗi lưu nhà cung cấp!');
    } finally {
      setSavingQuickSupplier(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supplierId) {
      popupWarning('Vui lòng chọn Nhà Cung Cấp!', 'Thiếu Thông Tin');
      return;
    }

    const selectedSupplier = suppliers.find((s) => String(s.id) === String(supplierId));
    if (selectedSupplier && selectedSupplier.status === 'inactive') {
      popupWarning(`Nhà cung cấp [${selectedSupplier.name}] hiện đang tạm ngừng hợp tác. Không thể tạo phiếu nhập kho với nhà cung cấp này!`, 'Tạm Ngừng Hợp Tác');
      return;
    }

    if (items.length === 0) {
      popupWarning('Vui lòng thêm ít nhất 1 đầu sách vào phiếu nhập kho!', 'Thiếu Thông Tin');
      return;
    }

    for (const it of items) {
      if (!it.quantity || Number(it.quantity) <= 0) {
        popupWarning(`Số lượng nhập cho sách "${it.title}" phải lớn hơn 0!`, 'Dữ Liệu Không Hợp Lệ');
        return;
      }
      if (Number(it.importPrice) < 0) {
        popupWarning(`Đơn giá nhập cho sách "${it.title}" không được âm!`, 'Dữ Liệu Không Hợp Lệ');
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        supplierId: Number(supplierId),
        receiptCode: receiptCode.trim(),
        status: status,
        paymentStatus: paymentStatus,
        paymentMethod: paymentMethod,
        discountRate: Number(discountRate),
        note: note.trim(),
        items: items.map((it) => ({
          bookId: it.bookId,
          quantity: Number(it.quantity),
          importPrice: Number(it.importPrice),
          discountRate: Number(it.discountRate) || 0,
          note: it.note || '',
        })),
      };

      const res = await adminService.createPurchaseOrder(payload);
      await popupSuccess(
        status === 'completed'
          ? `Tạo Phiếu Nhập Kho [${res.receiptCode || receiptCode}] thành công! Đã tự động cộng ${totalUnits} cuốn sách vào tồn kho và cập nhật giá vốn.`
          : `Tạo Phiếu Nhập Kho [${res.receiptCode || receiptCode}] thành công! Phiếu đã được đưa vào Hàng Đợi Chờ Kiểm Đếm & Phê Duyệt Thực Tế.`,
        'Lập Phiếu Thành Công'
      );

      if (onSuccess) onSuccess(res);
      onClose();
    } catch (err) {
      popupError(
        'Hệ thống không thể tạo phiếu nhập kho lúc này. Vui lòng kiểm tra lại thông tin hoặc thử lại sau.',
        'Lỗi Tạo Phiếu'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 my-auto max-h-[92vh] flex flex-col">
        {/* HEADER */}
        <div className="px-6 py-4 bg-gradient-to-r from-sky-50 via-white to-indigo-50 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-600/30">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                Tạo Phiếu Nhập Kho Chuẩn Doanh Nghiệp (Goods Receipt)
              </h2>
              <p className="text-xs text-slate-500">
                Ghi nhận chứng từ nhập hàng, cập nhật giá vốn (COGS) và tự động ghi sổ biến động kho (Audit Trail)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* THÔNG TIN CHỨNG TỪ & NHÀ CUNG CẤP */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Nhà Cung Cấp / Đối Tác Xuất Bản <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:border-sky-500 cursor-pointer min-w-0"
                >
                  <option value="">-- Chọn Nhà Cung Cấp / Đối Tác --</option>
                  {suppliers.map((s) => {
                    const isInactive = s.status === 'inactive';
                    return (
                      <option
                        key={s.id}
                        value={String(s.id)}
                        disabled={isInactive}
                        className={isInactive ? 'text-slate-400 bg-slate-100 italic' : ''}
                      >
                        [{s.code || `NCC-${s.id}`}] {s.name} {isInactive ? '(ĐÃ NGỪNG HỢP TÁC)' : ''}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => setIsQuickSupplierOpen(true)}
                  className="px-2.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 hover:bg-sky-100 hover:text-sky-700 transition-colors flex items-center justify-center cursor-pointer shadow-xs flex-shrink-0"
                  title="Thêm nhanh nhà cung cấp mới"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Mã Phiếu Nhập Kho <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={receiptCode}
                onChange={(e) => setReceiptCode(e.target.value)}
                placeholder="VD: PNK-202611-001"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-sky-700 outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Quy Trình Nhập Kho *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="pending_approval">⏳ Chờ phê duyệt (Kiểm đếm thực tế trước khi nhập kho)</option>
                <option value="completed">✓ Duyệt thẳng &amp; Tự động cộng tồn kho ngay</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Hình Thức Thanh Toán</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="bank_transfer">Chuyển khoản ngân hàng</option>
                <option value="cash">Tiền mặt tại kho</option>
                <option value="credit_term">Ghi sổ công nợ nhà cung cấp</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Trạng Thái Công Nợ</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="unpaid">Chưa thanh toán (Tăng công nợ NCC)</option>
                <option value="paid">Đã thanh toán đủ</option>
                <option value="partially_paid">Thanh toán một phần</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Chiết Khấu Đơn Hàng (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                value={discountRate}
                onChange={(e) => setDiscountRate(e.target.value)}
                placeholder="VD: 5%"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none"
              />
            </div>
          </div>

          {/* BẢNG CHI TIẾT SÁCH NHẬP KHO */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-sky-600" />
                Danh Sách Mặt Hàng Cần Nhập ({items.length} đầu sách, {totalUnits} cuốn)
              </h3>

              <div className="flex items-center gap-2">
                <select
                  value={selectedBookToAdd}
                  onChange={(e) => setSelectedBookToAdd(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold max-w-xs outline-none cursor-pointer"
                >
                  <option value="">-- Chọn thêm đầu sách khác --</option>
                  {allBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.sku}] {b.title} (Tồn: {b.stockQuantity ?? b.stock_quantity ?? 0})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedBookToAdd}
                  onClick={() => handleAddItem(selectedBookToAdd)}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm</span>
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Sách / SKU</th>
                    <th className="py-2.5 px-3 text-center">Tồn Hiện Tại</th>
                    <th className="py-2.5 px-3 w-28">Số Lượng Nhập</th>
                    <th className="py-2.5 px-3 w-32">Đơn Giá Nhập (VNĐ)</th>
                    <th className="py-2.5 px-3 w-24">Chiết Khấu %</th>
                    <th className="py-2.5 px-3 text-right">Thành Tiền</th>
                    <th className="py-2.5 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => {
                    const lineNetPrice = Number(it.importPrice) * (1 - (Number(it.discountRate) || 0) / 100);
                    const lineTotal = lineNetPrice * Number(it.quantity);
                    return (
                      <tr key={it.bookId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={it.thumbnail}
                              alt={it.title}
                              className="w-8 h-11 object-cover rounded shadow-2xs flex-shrink-0"
                            />
                            <div className="max-w-[220px]">
                              <p className="font-bold text-slate-900 truncate" title={it.title}>
                                {it.title}
                              </p>
                              <span className="font-mono text-[10px] text-slate-400">{it.sku}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-600">
                          {it.currentStock} cuốn
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold text-sky-700 text-center outline-none focus:border-sky-500"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={it.importPrice}
                            onChange={(e) => handleItemChange(idx, 'importPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono font-bold text-slate-800 text-right outline-none focus:border-sky-500"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="any"
                            value={it.discountRate}
                            onChange={(e) => handleItemChange(idx, 'discountRate', e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-600 text-center outline-none focus:border-sky-500"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold font-mono text-slate-900 whitespace-nowrap">
                          {lineTotal.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-slate-300 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Xóa đầu sách này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* TỔNG KẾT TÀI CHÍNH & GHI CHÚ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ghi Chú Chứng Từ Nhập Kho</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập số hóa đơn đỏ, người giao hàng NCC, biên bản bàn giao kiểm đếm thực tế..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-xs"
              />
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 font-mono">
              <div className="flex justify-between text-slate-500">
                <span>Tiền hàng gốc ({totalUnits} cuốn):</span>
                <span>{subtotal.toLocaleString('vi-VN')} đ</span>
              </div>
              {Number(discountRate) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Chiết khấu đơn hàng ({discountRate}%):</span>
                  <span>- {discountAmount.toLocaleString('vi-VN')} đ</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-sm font-black text-slate-900 font-sans">
                <span>TỔNG TIỀN THANH TOÁN NCC:</span>
                <span className="text-rose-600 font-mono text-base">
                  {totalAmount.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>

          {/* FOOTER BUTTONS */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <PackagePlus className="w-4 h-4" />
              <span>{submitting ? 'Đang hạch toán...' : 'Xác Nhận Tạo Phiếu Nhập Kho'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* MODAL CON: THÊM NHANH NHÀ CUNG CẤP */}
      {isQuickSupplierOpen && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 bg-gradient-to-r from-sky-50 to-indigo-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white shadow-xs">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Thêm Nhanh Nhà Cung Cấp Mới</h3>
                  <p className="text-[11px] text-slate-500">Tạo đối tác và tự động chọn vào phiếu nhập đang lập</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickSupplierOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickSupplier} className="p-5 space-y-3.5 text-xs">
              {quickSupplierError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {quickSupplierError}
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Tên Nhà Cung Cấp / Đối Tác <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={quickSupplier.name}
                  onChange={(e) => setQuickSupplier({ ...quickSupplier, name: e.target.value })}
                  placeholder="VD: Công Ty Cổ Phần Phát Hành Sách..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden font-medium text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mã Nhà Cung Cấp</label>
                  <input
                    type="text"
                    value={quickSupplier.code}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, code: e.target.value })}
                    placeholder="Tự sinh nếu để trống"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Số Điện Thoại <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={quickSupplier.phone}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, phone: e.target.value })}
                    placeholder="VD: 0901234567"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Người Liên Hệ / Đại Diện</label>
                  <input
                    type="text"
                    value={quickSupplier.contactName}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, contactName: e.target.value })}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Email Giao Dịch</label>
                  <input
                    type="email"
                    value={quickSupplier.email}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, email: e.target.value })}
                    placeholder="kinhdoanh@ncc.vn"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mã Số Thuế (MST)</label>
                  <input
                    type="text"
                    value={quickSupplier.taxCode}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, taxCode: e.target.value })}
                    placeholder="VD: 0300527317"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Địa Chỉ Trụ Sở</label>
                  <input
                    type="text"
                    value={quickSupplier.address}
                    onChange={(e) => setQuickSupplier({ ...quickSupplier, address: e.target.value })}
                    placeholder="Số nhà, đường, quận/huyện..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsQuickSupplierOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={savingQuickSupplier}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold cursor-pointer flex items-center gap-1.5 shadow-md shadow-sky-600/20"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{savingQuickSupplier ? 'Đang lưu...' : 'Lưu & Chọn NCC Này'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

