import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import couponService from '../services/couponService';
import cartService from '../services/cartService';
import { getAccessToken } from '../services/apiClient';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const prevAuthRef = useRef(isAuthenticated);

  // 1. Quản lý danh sách sản phẩm trong giỏ (chỉ nạp khi đã đăng nhập)
  const [cartItems, setCartItems] = useState(() => {
    try {
      if (!getAccessToken()) {
        localStorage.removeItem('cart_items');
        return [];
      }
      const saved = localStorage.getItem('cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 2. Quản lý mã giảm giá (Coupon)
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      if (!getAccessToken()) {
        localStorage.removeItem('applied_coupon');
        return null;
      }
      const saved = localStorage.getItem('applied_coupon');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // 3. Đơn hàng mới nhất vừa đặt
  const [lastOrder, setLastOrder] = useState(() => {
    try {
      if (!getAccessToken()) {
        localStorage.removeItem('last_order');
        return null;
      }
      const saved = localStorage.getItem('last_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Đồng bộ giỏ hàng với Database khi người dùng đăng nhập / đăng xuất
  useEffect(() => {
    let cancelled = false;
    const hasToken = !!(getAccessToken() || localStorage.getItem('bookstore_access_token'));

    if (isAuthenticated && hasToken) {
      cartService
        .getCart()
        .then((serverItems) => {
          if (!cancelled && Array.isArray(serverItems)) {
            setCartItems(serverItems);
          }
        })
        .catch((err) => {
          console.warn('[CartContext] Lỗi đồng bộ giỏ hàng từ DB:', err?.message);
        });
    } else if (!isAuthenticated || !hasToken) {
      // Khi chưa đăng nhập hoặc đăng xuất: xóa giỏ hàng trên máy
      setCartItems([]);
      setAppliedCoupon(null);
      setLastOrder(null);
      localStorage.removeItem('cart_items');
      localStorage.removeItem('applied_coupon');
      localStorage.removeItem('last_order');
    }

    prevAuthRef.current = isAuthenticated;
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    localStorage.setItem('cart_items', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    if (appliedCoupon) {
      localStorage.setItem('applied_coupon', JSON.stringify(appliedCoupon));
    } else {
      localStorage.removeItem('applied_coupon');
    }
  }, [appliedCoupon]);

  useEffect(() => {
    if (lastOrder) {
      localStorage.setItem('last_order', JSON.stringify(lastOrder));
    }
  }, [lastOrder]);

  // Thêm sách vào giỏ
  const addToCart = (book, quantity = 1) => {
    if (!book) return false;
    const maxStock = book.stockQuantity ?? book.stock_quantity ?? 99;
    if (maxStock <= 0) {
      alert('Sản phẩm này hiện đã hết hàng!');
      return false;
    }

    const safeQty = Math.max(1, Math.min(Number(quantity) || 1, maxStock));
    const bookId = book.id || book.bookId;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === bookId);
      if (existing) {
        const nextQty = Math.min(existing.quantity + safeQty, maxStock);
        return prev.map((item) =>
          item.id === bookId
            ? { ...item, quantity: nextQty, stockQuantity: maxStock }
            : item
        );
      }
      return [
        ...prev,
        {
          id: bookId,
          bookId,
          title: book.title || book.bookTitle || 'Sách',
          slug: book.slug || String(bookId),
          sku: book.sku || 'BOK-GEN',
          salePrice: Number(book.salePrice ?? book.sale_price ?? book.price ?? 0),
          originalPrice: Number(book.originalPrice ?? book.original_price ?? book.salePrice ?? 0),
          stockQuantity: maxStock,
          imageUrl:
            (Array.isArray(book.images) && book.images[0]
              ? typeof book.images[0] === 'string'
                ? book.images[0]
                : book.images[0].imageUrl || book.images[0].image_url
              : '') ||
            book.imageUrl ||
            book.thumbnail_url ||
            book.thumbnailUrl ||
            'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
          quantity: safeQty,
        },
      ];
    });

    if (getAccessToken() || localStorage.getItem('bookstore_access_token')) {
      cartService
        .addItem(bookId, safeQty)
        .then((serverItems) => {
          if (Array.isArray(serverItems) && serverItems.length > 0) {
            setCartItems(serverItems);
          }
        })
        .catch((err) => {
          console.warn('[CartContext] Lỗi thêm sản phẩm vào DB cart:', err?.message);
        });
    }

    return true;
  };

  // Cập nhật số lượng
  const updateQuantity = (bookId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(bookId);
      return;
    }

    let clampedQty = newQty;
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id === bookId) {
          const maxStock = item.stockQuantity ?? 99;
          clampedQty = maxStock > 0 ? Math.min(newQty, maxStock) : newQty;
          return { ...item, quantity: clampedQty };
        }
        return item;
      })
    );

    if (getAccessToken() || localStorage.getItem('bookstore_access_token')) {
      cartService
        .updateItemQuantity(bookId, clampedQty)
        .then((serverItems) => {
          if (Array.isArray(serverItems)) {
            setCartItems(serverItems);
          }
        })
        .catch((err) => {
          console.warn('[CartContext] Lỗi cập nhật số lượng DB cart:', err?.message);
        });
    }
  };

  // Xóa 1 sản phẩm
  const removeFromCart = (bookId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== bookId));
    if (getAccessToken() || localStorage.getItem('bookstore_access_token')) {
      cartService
        .removeItem(bookId)
        .then((serverItems) => {
          if (Array.isArray(serverItems)) {
            setCartItems(serverItems);
          }
        })
        .catch((err) => {
          console.warn('[CartContext] Lỗi xóa sản phẩm khỏi DB cart:', err?.message);
        });
    }
  };

  // Xóa toàn bộ giỏ
  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
    if (getAccessToken() || localStorage.getItem('bookstore_access_token')) {
      cartService.clearCart().catch((err) => {
        console.warn('[CartContext] Lỗi xóa toàn bộ DB cart:', err?.message);
      });
    }
  };

  // Tính tổng số lượng món
  const totalCount = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  }, [cartItems]);

  // Tính tạm tính (subtotal)
  const totalAmount = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.salePrice * item.quantity, 0);
  }, [cartItems]);

  // Tính phí vận chuyển (Miễn phí từ 250.000đ, dưới 250k là 30.000đ)
  const shippingFee = useMemo(() => {
    if (cartItems.length === 0) return 0;
    return totalAmount >= 250000 ? 0 : 30000;
  }, [totalAmount, cartItems]);

  // Tính số tiền được giảm từ coupon
  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;

    // Kiểm tra đơn tối thiểu
    if (totalAmount < appliedCoupon.minOrderValue) {
      return 0;
    }

    if (appliedCoupon.discountType === 'percentage') {
      const calculated = Math.round((totalAmount * appliedCoupon.discountValue) / 100);
      return appliedCoupon.maxDiscountAmount
        ? Math.min(calculated, appliedCoupon.maxDiscountAmount)
        : calculated;
    } else {
      // 'fixed_amount'
      return appliedCoupon.discountValue;
    }
  }, [appliedCoupon, totalAmount]);

  // Tổng thanh toán sau cùng (Grand Total)
  const grandTotal = useMemo(() => {
    return Math.max(0, totalAmount + shippingFee - discountAmount);
  }, [totalAmount, shippingFee, discountAmount]);

  // Áp dụng mã giảm giá
  const applyCoupon = async (code) => {
    if (!code) return { success: false, message: 'Vui lòng nhập mã giảm giá.' };
    const cleanCode = code.trim().toUpperCase();
    try {
      const res = await couponService.validateCoupon(cleanCode, totalAmount);
      if (res.valid && res.coupon) {
        setAppliedCoupon(res.coupon);
        return { success: true, message: `Áp dụng thành công mã ${res.coupon.code}!` };
      } else {
        return { success: false, message: res.message || 'Mã giảm giá không hợp lệ.' };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Mã giảm giá không tồn tại hoặc đã hết hạn.',
      };
    }
  };

  // Hủy áp dụng mã
  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  // Lưu thông tin đơn đặt hàng
  // keepCart: true khi đơn "Mua ngay" (từ chatbot) — chỉ mua đúng các sách đó, không xóa giỏ hàng
  const saveCompletedOrder = (orderData, { keepCart = false } = {}) => {
    setLastOrder(orderData);
    if (!keepCart) clearCart();
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalCount,
        totalAmount,
        shippingFee,
        discountAmount,
        grandTotal,
        appliedCoupon,
        lastOrder,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        saveCompletedOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
