import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userAddressService } from '../../services/userAddressService';
import { orderService } from '../../services/orderService';

/** Quy tắc phí ship giống backend (OrderServiceImpl): đơn từ 250.000đ được miễn phí, còn lại 30.000đ */
const FREE_SHIP_THRESHOLD = 250000;
const SHIPPING_FEE = 30000;

const formatPrice = (price) => (price != null ? Number(price).toLocaleString('vi-VN') + ' đ' : '—');

const toShippingAddress = (addr) =>
    addr.fullAddress || [addr.streetAddress, addr.ward, addr.district, addr.province].filter(Boolean).join(', ');

/**
 * Phiếu đặt hàng GỌN trong khung chat khi khách gõ "đặt mua ...".
 *
 * - "Đặt nhanh": dùng địa chỉ mặc định + thanh toán khi nhận hàng (COD), không mã giảm giá → tạo đơn ngay.
 *   Chỉ hiện khi khách đã đăng nhập và có địa chỉ đã lưu.
 * - "Thanh toán chi tiết →": mở trang thanh toán ở chế độ "Mua ngay" với đúng các sách này
 *   để đổi địa chỉ, chọn VNPay / MoMo / chuyển khoản, nhập mã giảm giá... (giỏ hàng giữ nguyên).
 *
 * @param draft    { items, status, orderCode, total, shippingAddress }
 * @param onUpdate (patch) => void — lưu trạng thái phiếu vào tin nhắn (tải lại trang vẫn thấy kết quả)
 */
export default function ChatOrderCard({ draft, onUpdate, onOpenCheckout }) {
    const navigate = useNavigate();
    const { isAuthenticated, openAuthModal } = useAuth();
    const [items, setItems] = useState(draft.items || []);
    const [defaultAddress, setDefaultAddress] = useState(null);
    const [addressLoaded, setAddressLoaded] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const isDraft = !draft.status || draft.status === 'draft';

    // Lấy địa chỉ mặc định để "Đặt nhanh"
    useEffect(() => {
        if (!isDraft || !isAuthenticated) return undefined;
        let cancelled = false;
        userAddressService.getAddresses().then((list) => {
            if (cancelled) return;
            setDefaultAddress(list.find((a) => a.isDefault) || list[0] || null);
            setAddressLoaded(true);
        });
        return () => {
            cancelled = true;
        };
    }, [isDraft, isAuthenticated]);

    const subtotal = useMemo(
        () => items.reduce((sum, it) => sum + Number(it.price || 0) * it.quantity, 0),
        [items]
    );
    const shippingFee = subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE;
    const total = subtotal + shippingFee;

    const changeQuantity = (id, delta) => {
        setItems((prev) =>
            prev.map((it) =>
                it.id === id
                    ? { ...it, quantity: Math.max(1, Math.min(it.quantity + delta, it.stock || 20, 20)) }
                    : it
            )
        );
    };

    // Mở trang thanh toán ở chế độ "Mua ngay" (cùng cấu trúc item với giỏ hàng)
    const goToCheckout = () => {
        if (!isAuthenticated) {
            openAuthModal('login');
            return;
        }
        onOpenCheckout?.(); // thu khung chat lại để không che trang thanh toán
        navigate('/checkout', {
            state: {
                buyNowItems: items.map((it) => ({
                    id: it.id,
                    bookId: it.id,
                    title: it.title,
                    slug: it.slug,
                    salePrice: Number(it.price || 0),
                    originalPrice: Number(it.originalPrice ?? it.price ?? 0),
                    imageUrl: it.imageUrl,
                    stockQuantity: it.stock,
                    quantity: it.quantity,
                })),
            },
        });
    };

    const quickOrder = async () => {
        if (!defaultAddress) return;
        setError('');
        setIsSubmitting(true);
        try {
            const shippingAddress = toShippingAddress(defaultAddress);
            const res = await orderService.checkout({
                recipientName: defaultAddress.recipientName,
                recipientPhone: defaultAddress.recipientPhone,
                shippingAddress,
                paymentMethod: 'cod',
                customerNotes: 'Đặt qua trợ lý AI',
                items: items.map((it) => ({ bookId: it.id, quantity: it.quantity })),
            });
            const order = res?.data || res;
            onUpdate({
                items,
                status: 'placed',
                orderCode: order?.order_code || order?.orderCode,
                total: order?.total_amount ?? order?.totalAmount ?? total,
                shippingAddress,
            });
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || 'Đặt hàng chưa thành công, bạn thử lại nhé.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // ---------- Đã đặt hàng ----------
    if (draft.status === 'placed') {
        return (
            <div className="w-full bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1.5">
                <p className="font-bold text-emerald-700 text-sm">✓ Đặt hàng thành công</p>
                <p className="text-slate-600">
                    Mã đơn: <span className="font-bold text-slate-800">{draft.orderCode}</span>
                </p>
                {draft.shippingAddress && <p className="text-slate-600">Giao đến: {draft.shippingAddress}</p>}
                <p className="text-slate-600">
                    Thanh toán khi nhận hàng: <span className="font-bold text-rose-600">{formatPrice(draft.total)}</span>
                </p>
                {draft.orderCode && (
                    <Link
                        to={`/account/orders/${draft.orderCode}`}
                        className="inline-block mt-1 font-bold text-emerald-700 hover:underline"
                    >
                        Xem đơn hàng →
                    </Link>
                )}
            </div>
        );
    }

    // ---------- Đã hủy phiếu ----------
    if (draft.status === 'cancelled') {
        return (
            <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-500">
                Đã hủy phiếu đặt hàng.
            </div>
        );
    }

    const canQuickOrder = isAuthenticated && !!defaultAddress;

    // ---------- Phiếu tóm tắt ----------
    return (
        <div className="w-full bg-white border border-indigo-200 rounded-xl shadow-sm overflow-hidden text-xs">
            <div className="px-3 py-2 bg-indigo-50 border-b border-indigo-100 font-bold text-indigo-700 flex items-center justify-between">
                <span>🧾 Phiếu đặt hàng</span>
                <button
                    type="button"
                    onClick={() => onUpdate({ status: 'cancelled' })}
                    disabled={isSubmitting}
                    aria-label="Hủy phiếu đặt hàng"
                    className="text-indigo-300 hover:text-rose-500 font-bold cursor-pointer disabled:opacity-50"
                >
                    ✕
                </button>
            </div>

            {/* Sách + số lượng */}
            <div className="p-3 space-y-2.5">
                {items.map((it) => (
                    <div key={it.id} className="flex items-center gap-2.5">
                        {it.imageUrl ? (
                            <img src={it.imageUrl} alt={it.title} className="w-9 h-12 object-cover rounded-md bg-slate-100 shrink-0" />
                        ) : (
                            <div className="w-9 h-12 rounded-md bg-slate-100 flex items-center justify-center shrink-0">📖</div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-800 line-clamp-2">{it.title}</p>
                            <p className="text-indigo-600 font-medium mt-0.5">{formatPrice(it.price)}</p>
                        </div>
                        <div className="flex items-center border border-slate-200 rounded-lg shrink-0">
                            <button
                                type="button"
                                onClick={() => changeQuantity(it.id, -1)}
                                disabled={it.quantity <= 1}
                                aria-label="Giảm số lượng"
                                className="w-6 h-6 text-slate-500 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                            >
                                −
                            </button>
                            <span className="w-5 text-center font-bold text-slate-800">{it.quantity}</span>
                            <button
                                type="button"
                                onClick={() => changeQuantity(it.id, 1)}
                                disabled={it.quantity >= Math.min(it.stock || 20, 20)}
                                aria-label="Tăng số lượng"
                                className="w-6 h-6 text-slate-500 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                            >
                                +
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tóm tắt giao hàng & tiền */}
            <div className="px-3 pb-3 space-y-1 text-slate-600">
                {canQuickOrder && (
                    <>
                        <p className="truncate">
                            📍 <span className="font-semibold text-slate-700">{defaultAddress.recipientName}</span> ·{' '}
                            {toShippingAddress(defaultAddress)}
                        </p>
                        <p>💳 Thanh toán khi nhận hàng (COD)</p>
                    </>
                )}
                {isAuthenticated && addressLoaded && !defaultAddress && (
                    <p className="text-amber-600">Bạn chưa có địa chỉ đã lưu, bấm "Thanh toán chi tiết" để nhập địa chỉ nhé.</p>
                )}
                {!isAuthenticated && <p>Bạn đăng nhập để mình đặt hàng giúp nhé.</p>}
                <div className="flex justify-between pt-1.5 border-t border-slate-100">
                    <span>
                        Tổng {shippingFee === 0 ? '(miễn phí ship)' : `(gồm ship ${formatPrice(shippingFee)})`}
                    </span>
                    <span className="font-black text-rose-600 text-sm">{formatPrice(total)}</span>
                </div>
            </div>

            {error && <p className="px-3 pb-2 text-rose-600 font-medium">{error}</p>}

            {/* Hành động */}
            <div className="flex gap-2 px-3 pb-3">
                {!isAuthenticated ? (
                    <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm cursor-pointer"
                    >
                        Đăng nhập để đặt hàng
                    </button>
                ) : (
                    <>
                        {canQuickOrder && (
                            <button
                                type="button"
                                onClick={quickOrder}
                                disabled={isSubmitting}
                                className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm cursor-pointer disabled:opacity-60"
                            >
                                {isSubmitting ? 'Đang đặt...' : 'Đặt nhanh'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={goToCheckout}
                            disabled={isSubmitting}
                            className={`flex-1 px-3 py-2 rounded-lg font-bold cursor-pointer disabled:opacity-60 ${
                                canQuickOrder
                                    ? 'border border-indigo-300 text-indigo-600 hover:bg-indigo-50'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                            }`}
                        >
                            Thanh toán chi tiết →
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
