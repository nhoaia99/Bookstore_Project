import React, { useState, useMemo, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  Download,
  Eye,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
  FileCode,
  DollarSign,
  TrendingUp,
  X,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function TransactionManagePage() {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [gatewayFilter, setGatewayFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal xem JSON Payload
  const [viewingPayload, setViewingPayload] = useState(null);
  const [copied, setCopied] = useState(false);

  // Modal xử lý hoàn tiền (Refund Modal)
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('Khách hàng yêu cầu hủy đơn');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadTransactions = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getTransactions();
      const list = res?.data || (Array.isArray(res) ? res : []);
      setTransactions(list.map((t) => ({
        id: t.id,
        transactionCode: t.transactionCode || `TXN-${t.id}`,
        orderCode: t.orderCode || `ORD-${t.orderId || t.id}`,
        gateway: (t.gateway || 'vnpay').toLowerCase(),
        gatewayName: t.gateway === 'vnpay' ? 'VNPay QR / Thẻ ATM' : t.gateway === 'momo' ? 'Ví Điện Tử MoMo' : t.gateway === 'zalopay' ? 'Ví ZaloPay' : 'Chuyển Khoản VietQR',
        amount: Number(t.amount || 0),
        status: (t.status || 'successful').toLowerCase(),
        paidAt: t.paidAt || t.createdAt,
        createdAt: t.createdAt || new Date().toISOString(),
        responsePayload: t.responsePayload || {},
        refundInfo: t.status === 'refunded' ? {
          refundedAmount: Number(t.amount || 0),
          refundReason: 'Đã hoàn tiền theo yêu cầu',
          refundedAt: t.paidAt || t.createdAt,
          refundCode: `REFUND-${t.id}`,
        } : null,
      })));
    } catch (err) {
      console.error('Lỗi khi tải giao dịch:', err);
      showToast('Lỗi khi tải giao dịch từ máy chủ');
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  // 1. LỌC DANH SÁCH
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.transactionCode.toLowerCase().includes(q) ||
        t.orderCode.toLowerCase().includes(q);

      const matchGateway = gatewayFilter === 'all' || t.gateway === gatewayFilter;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;

      return matchSearch && matchGateway && matchStatus;
    });
  }, [transactions, search, gatewayFilter, statusFilter]);

  // 2. TÍNH TOÁN SUB-KPI
  const totalAmount = useMemo(() => {
    return transactions
      .filter((t) => t.status === 'successful')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalSuccessCount = transactions.filter((t) => t.status === 'successful').length;
  const totalFailedCount = transactions.filter((t) => t.status === 'failed').length;
  const totalRefundedCount = transactions.filter((t) => t.status === 'refunded').length;

  // 3. COPY JSON PAYLOAD
  const handleCopyPayload = () => {
    if (!viewingPayload) return;
    navigator.clipboard.writeText(JSON.stringify(viewingPayload.payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 4. MỞ MODAL HOÀN TIỀN
  const handleOpenRefundModal = (txn) => {
    setRefundTarget(txn);
    setRefundAmount(txn.amount.toString());
    setRefundReason('Khách hàng yêu cầu hủy đơn do đổi ý');
  };

  // 5. XÁC NHẬN HOÀN TIỀN
  const handleConfirmRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;

    const parsedAmount = parseInt(refundAmount, 10);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > refundTarget.amount) {
      alert(`Số tiền hoàn không hợp lệ! Tối đa là ${refundTarget.amount.toLocaleString('vi-VN')} đ`);
      return;
    }

    try {
      await adminService.updateTransactionStatus(refundTarget.id, 'refunded');
      showToast(`Đã hoàn tiền ${parsedAmount.toLocaleString('vi-VN')} đ cho giao dịch [${refundTarget.transactionCode}]!`);
      setRefundTarget(null);
      await loadTransactions();
    } catch (err) {
      showToast('Lỗi cập nhật hoàn tiền: ' + (err.response?.data?.message || err.message));
    }
  };

  // 6. XUẤT CSV ĐỐI SOÁT
  const handleExportCSV = () => {
    const headers = [
      'Mã Giao Dịch',
      'Mã Đơn Hàng',
      'Cổng Thanh Toán',
      'Số Tiền (VNĐ)',
      'Trạng Thái',
      'Thời Gian Khớp Lệnh',
      'Thời Gian Tạo',
    ];

    const rows = filteredTransactions.map((t) => [
      t.transactionCode,
      t.orderCode,
      t.gateway,
      t.amount,
      t.status,
      t.paidAt || 'N/A',
      t.createdAt,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DoiSoat_GiaoDich_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất file đối soát CSV thành công!');
  };

  // Tag cổng thanh toán
  const getGatewayBadge = (gateway) => {
    switch (gateway) {
      case 'vnpay':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            VNPay QR
          </span>
        );
      case 'momo':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-pink-50 text-pink-700 border border-pink-200">
            Ví MoMo
          </span>
        );
      case 'zalopay':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-50 text-cyan-700 border border-cyan-200">
            ZaloPay
          </span>
        );
      case 'manual_bank':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            VietQR MBBank
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
            {gateway}
          </span>
        );
    }
  };

  // Badge trạng thái
  const getStatusBadge = (status) => {
    switch (status) {
      case 'successful':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Thành công
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200/60 px-2.5 py-0.5 rounded-full">
            <XCircle className="w-3 h-3 text-rose-600" /> Thất bại / Lỗi
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-2.5 py-0.5 rounded-full">
            <RotateCcw className="w-3 h-3 text-amber-600" /> Đã hoàn tiền
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200/60 px-2.5 py-0.5 rounded-full">
            <Clock className="w-3 h-3 text-sky-600" /> Đang chờ xử lý
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & THỐNG KÊ SUB-KPI */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý & Đối Soát Giao Dịch
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Nhật ký đối soát dòng tiền và lịch sử giao dịch thanh toán
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span>Xuất File Đối Soát (CSV)</span>
        </button>
      </div>

      {/* Sub-KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Tiền Đã Khớp</p>
            <p className="text-xl font-black text-emerald-600 mt-1">
              {totalAmount.toLocaleString('vi-VN')} đ
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Giao Dịch Thành Công</p>
            <p className="text-xl font-black text-slate-900 mt-1">
              {totalSuccessCount}{' '}
              <span className="text-xs font-semibold text-slate-400">giao dịch</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Giao Dịch Thất Bại</p>
            <p className="text-xl font-black text-rose-600 mt-1">
              {totalFailedCount}{' '}
              <span className="text-xs font-semibold text-slate-400">giao dịch</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đã Hoàn Tiền</p>
            <p className="text-xl font-black text-amber-600 mt-1">
              {totalRefundedCount}{' '}
              <span className="text-xs font-semibold text-slate-400">hoàn trả</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <RotateCcw className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. BỘ LỌC TÌM KIẾM, CỔNG & TRẠNG THÁI */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã GD, mã đơn hàng..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Cổng thanh toán */}
          <select
            value={gatewayFilter}
            onChange={(e) => setGatewayFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Mọi cổng thanh toán</option>
            <option value="vnpay">Cổng VNPay</option>
            <option value="momo">Ví MoMo</option>
            <option value="zalopay">Ví ZaloPay</option>
            <option value="manual_bank">Chuyển khoản VietQR</option>
          </select>

          {/* Trạng thái */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="successful">Thành công</option>
            <option value="failed">Thất bại</option>
            <option value="refunded">Đã hoàn tiền</option>
            <option value="pending">Đang chờ</option>
          </select>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BẢNG GIAO DỊCH (DATA TABLE) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Mã Giao Dịch</th>
                <th className="py-3 px-4">Đơn Hàng</th>
                <th className="py-3 px-4">Cổng Thanh Toán</th>
                <th className="py-3 px-4">Số Tiền</th>
                <th className="py-3 px-4">Trạng Thái</th>
                <th className="py-3 px-4">Thời Gian Khớp</th>
                <th className="py-3 px-4 text-center">Payload JSON</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold">Đang tải lịch sử giao dịch từ database...</p>
                  </td>
                </tr>
              ) : filteredTransactions.length > 0 ? (
                filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Mã giao dịch */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t.transactionCode}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">Tạo: {t.createdAt}</span>
                    </td>

                    {/* Mã đơn */}
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-600">
                      {t.orderCode}
                    </td>

                    {/* Cổng thanh toán */}
                    <td className="py-3.5 px-4">
                      {getGatewayBadge(t.gateway)}
                    </td>

                    {/* Số tiền */}
                    <td className="py-3.5 px-4 font-black text-slate-900 text-sm">
                      {t.amount.toLocaleString('vi-VN')} đ
                    </td>

                    {/* Trạng thái */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(t.status)}
                      {t.status === 'refunded' && t.refundInfo && (
                        <p className="text-[10px] text-amber-600 mt-0.5 truncate max-w-xs font-medium">
                          Mã hoàn: {t.refundInfo.refundCode}
                        </p>
                      )}
                    </td>

                    {/* Thời gian khớp */}
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {t.paidAt || <span className="text-slate-300 italic">Chưa khớp</span>}
                    </td>

                    {/* Payload JSON */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setViewingPayload({
                            code: t.transactionCode,
                            payload: t.responsePayload,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[11px] font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                        title="Xem response JSON từ cổng thanh toán"
                      >
                        <FileCode className="w-3.5 h-3.5 text-slate-500" />
                        <span>JSON</span>
                      </button>
                    </td>

                    {/* Nút hành động (Hoàn tiền) */}
                    <td className="py-3.5 px-4 text-right">
                      {t.status === 'successful' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenRefundModal(t)}
                          className="px-3 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] border border-amber-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 text-amber-600" />
                          <span>Hoàn Tiền</span>
                        </button>
                      ) : t.status === 'refunded' ? (
                        <span className="text-[11px] text-slate-400 italic">Đã hoàn trả</span>
                      ) : (
                        <span className="text-[11px] text-slate-300 italic">Không áp dụng</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold text-slate-600">Không tìm thấy giao dịch nào phù hợp</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL XEM CHI TIẾT JSON RESPONSE PAYLOAD */}
      {/* ========================================================= */}
      {viewingPayload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-slate-900 text-slate-100 rounded-3xl shadow-2xl border border-slate-800 overflow-hidden font-sans">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-black text-white">
                  Response Payload: <span className="font-mono text-sky-400">{viewingPayload.code}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingPayload(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Dữ liệu Webhook/IPN phản hồi từ Payment Gateway (JSON Format):</span>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Đã chép!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 max-h-80 overflow-y-auto">
                <pre className="font-mono text-xs text-emerald-400 whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(viewingPayload.payload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-950/60 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingPayload(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL XỬ LÝ HOÀN TIỀN (REFUND MODAL) */}
      {/* ========================================================= */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-600 text-white">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Xử Lý Hoàn Tiền Giao Dịch
                  </h3>
                  <p className="text-xs text-slate-500">Hoàn tiền lại tài khoản khách hàng</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRefund} className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Mã Giao Dịch:</span>
                  <span className="font-mono font-bold text-slate-900">{refundTarget.transactionCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Đơn Hàng Gốc:</span>
                  <span className="font-mono font-bold text-sky-600">{refundTarget.orderCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cổng Thanh Toán:</span>
                  <span className="font-bold text-slate-800 uppercase">{refundTarget.gateway}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="font-bold text-slate-700">Số Tiền Khách Đã Trả:</span>
                  <span className="font-black text-emerald-600 text-sm">
                    {refundTarget.amount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Số Tiền Cần Hoàn (VNĐ) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  max={refundTarget.amount}
                  min={1000}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-black text-slate-900 focus:border-amber-500 focus:outline-hidden"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Có thể hoàn toàn bộ (100%) hoặc hoàn một phần nếu đơn có sách hết hàng.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Lý Do Hoàn Tiền <span className="text-rose-500">*</span>
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold focus:border-amber-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="Khách hàng yêu cầu hủy đơn do đổi ý">Khách hàng yêu cầu hủy đơn do đổi ý</option>
                  <option value="Hết hàng trong kho không thể cung ứng">Hết hàng trong kho không thể cung ứng</option>
                  <option value="Sách bị lỗi in ấn / hư hại khi đóng gói">Sách bị lỗi in ấn / hư hại khi đóng gói</option>
                  <option value="Khách chuyển trùng giao dịch">Khách chuyển trùng giao dịch</option>
                  <option value="Khác (Ghi chú nội bộ)">Khác (Ghi chú nội bộ)</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p>
                  Lưu ý: Thao tác này sẽ gửi lệnh API hoàn tiền sang cổng <strong>{refundTarget.gateway.toUpperCase()}</strong> và cập nhật trạng thái giao dịch thành <strong>Đã hoàn tiền (Refunded)</strong>.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Xác Nhận Hoàn Tiền</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
