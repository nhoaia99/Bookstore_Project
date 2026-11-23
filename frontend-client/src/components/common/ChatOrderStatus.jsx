import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/** Các bước của một đơn hàng bình thường (đơn bị hủy hiển thị riêng) */
const STEPS = [
    { status: 'pending', label: 'Chờ xác nhận' },
    { status: 'confirmed', label: 'Đã xác nhận' },
    { status: 'processing', label: 'Đóng gói' },
    { status: 'shipping', label: 'Đang giao' },
    { status: 'completed', label: 'Đã giao' },
];

const STATUS_BADGE = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
    processing: 'bg-sky-50 text-sky-700 border-sky-200',
    shipping: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAYMENT_LABEL = {
    cod: 'Thanh toán khi nhận hàng',
    vnpay: 'VNPay',
    momo: 'Ví MoMo',
    zalopay: 'ZaloPay',
    manual_bank: 'Chuyển khoản',
};

const formatPrice = (price) => (price != null ? Number(price).toLocaleString('vi-VN') + ' đ' : '—');

/**
 * Thẻ trạng thái một đơn hàng trong khung chat (kết quả tra cứu "đơn của mình tới đâu rồi?").
 */
function OrderStatusCard({ order, isAuthenticated }) {
    const isCancelled = order.status === 'cancelled';
    const stepIndex = STEPS.findIndex((s) => s.status === order.status);
    const statusLabel = isCancelled ? 'Đã hủy' : STEPS[stepIndex]?.label || order.status;

    return (
        <div className="w-full bg-white border border-slate-200 rounded-xl shadow-sm p-3 text-xs space-y-2">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{order.orderCode}</p>
                    {order.createdAt && <p className="text-[11px] text-slate-400">Đặt lúc {order.createdAt}</p>}
                </div>
                <span
                    className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-bold ${
                        STATUS_BADGE[order.status] || 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                >
                    {statusLabel}
                </span>
            </div>

            {/* Thanh tiến trình giao hàng */}
            {!isCancelled && stepIndex >= 0 && (
                <div>
                    <div className="flex items-center gap-1">
                        {STEPS.map((step, i) => (
                            <div
                                key={step.status}
                                className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? 'bg-indigo-500' : 'bg-slate-200'}`}
                            />
                        ))}
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] text-slate-400">
                        <span>{STEPS[0].label}</span>
                        <span>{STEPS[STEPS.length - 1].label}</span>
                    </div>
                </div>
            )}
            {isCancelled && order.cancelledReason && (
                <p className="text-rose-600">Lý do hủy: {order.cancelledReason}</p>
            )}

            <div className="flex items-center gap-2.5">
                {order.thumbnailUrl ? (
                    <img src={order.thumbnailUrl} alt="" className="w-8 h-11 object-cover rounded bg-slate-100 shrink-0" />
                ) : (
                    <div className="w-8 h-11 rounded bg-slate-100 flex items-center justify-center shrink-0">📦</div>
                )}
                <div className="min-w-0 flex-1">
                    <p className="text-slate-700 line-clamp-2">{order.itemsSummary}</p>
                    <p className="text-[11px] text-slate-400">
                        {PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod}
                        {order.paymentStatus === 'paid' ? ' · đã thanh toán' : ''}
                    </p>
                </div>
                <span className="font-black text-rose-600 shrink-0">{formatPrice(order.totalAmount)}</span>
            </div>

            <Link
                to={isAuthenticated ? `/account/orders/${order.orderCode}` : '/tracking'}
                className="inline-block font-bold text-indigo-600 hover:underline"
            >
                Xem chi tiết đơn →
            </Link>
        </div>
    );
}

/** Danh sách thẻ đơn hàng trả về từ tra cứu qua chat */
export default function ChatOrderStatus({ orders = [] }) {
    const { isAuthenticated } = useAuth();
    if (!orders.length) return null;
    return (
        <div className="flex flex-col gap-2 w-full">
            {orders.map((order) => (
                <OrderStatusCard key={order.orderCode} order={order} isAuthenticated={isAuthenticated} />
            ))}
        </div>
    );
}
