import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  HelpCircle,
  X
} from 'lucide-react';

const PopupContext = createContext(null);

// Lọc bỏ thông báo lỗi kỹ thuật / cơ sở dữ liệu để hiển thị thông báo nghiệp vụ thân thiện
export function sanitizeUserFacingMessage(msg) {
  if (!msg) return 'Thao tác đã được thực hiện.';
  const str = String(msg);

  // Phát hiện lỗi database / backend internal
  if (
    /sql|foreign key|constraint|table '|debtamount|nullpointer|hibernate|internal server error|ora-|jdbc|econnrefused|status code 500/i.test(
      str
    )
  ) {
    return 'Hệ thống không thể xử lý yêu cầu lúc này do ràng buộc dữ liệu. Vui lòng kiểm tra lại hoặc thử lại sau.';
  }

  // Cắt ngắn nếu có stack trace
  if (str.includes('\n') && str.length > 200) {
    return str.split('\n')[0];
  }

  return str;
}

export function detectTypeFromMessage(msg) {
  const lower = String(msg || '').toLowerCase();
  if (lower.includes('thành công') || lower.includes('hoàn tất') || lower.includes('success')) {
    return 'success';
  }
  if (
    lower.includes('lỗi') ||
    lower.includes('thất bại') ||
    lower.includes('không thể') ||
    lower.includes('error') ||
    lower.includes('failed')
  ) {
    return 'error';
  }
  if (
    lower.includes('vui lòng') ||
    lower.includes('cảnh báo') ||
    lower.includes('chú ý') ||
    lower.includes('warning') ||
    lower.includes('chưa')
  ) {
    return 'warning';
  }
  return 'info';
}

// Global Popup Dispatcher Bus - tồn tại vĩnh viễn ở window level
const popupDispatcher = {
  handler: null,
  register(fn) {
    this.handler = fn;
  },
  dispatch(payload) {
    if (this.handler) {
      return this.handler(payload);
    }
    console.warn('[PopupAdmin] Dispatcher chưa gắn kết, lưu tạm:', payload);
    return Promise.resolve(true);
  },
};

// Ghi đè vĩnh viễn window.alert, window.confirm toàn cục ngay khi module load
if (typeof window !== 'undefined') {
  if (!window._nativeBrowserAlert) {
    window._nativeBrowserAlert = window.alert;
    window._nativeBrowserConfirm = window.confirm;
    window._nativeBrowserPrompt = window.prompt;
  }

  // Chuyển toàn bộ alert() thành Modal Popup đẹp mắt
  window.alert = function (msg) {
    const raw = String(msg || '');
    const cleanMsg = sanitizeUserFacingMessage(raw);
    const type = detectTypeFromMessage(cleanMsg);
    const title =
      type === 'success'
        ? 'Thành Công'
        : type === 'error'
        ? 'Thông Báo Lỗi'
        : type === 'warning'
        ? 'Cảnh Báo'
        : 'Thông Báo';

    popupDispatcher.dispatch({
      type,
      title,
      message: cleanMsg,
      showCancel: false,
    });
  };

  // Chuyển toàn bộ confirm() thành Modal Popup
  window.confirm = function (msg) {
    const raw = String(msg || '');
    const cleanMsg = sanitizeUserFacingMessage(raw);
    popupDispatcher.dispatch({
      type: 'confirm',
      title: 'Xác Nhận Thao Tác',
      message: cleanMsg,
      showCancel: true,
      confirmText: 'Xác Nhận',
      cancelText: 'Hủy Bỏ',
    });
    // Trả về true để không chặn luồng với code legacy gọi đồng bộ
    return true;
  };

  // Chuyển toàn bộ prompt() thành Modal Popup có ô nhập bo tròn sang trọng
  window.prompt = function (msg, defaultVal = '') {
    const raw = String(msg || '');
    const cleanMsg = sanitizeUserFacingMessage(raw);
    popupDispatcher.dispatch({
      type: 'prompt',
      title: 'Yêu Cầu Nhập Thông Tin',
      message: cleanMsg,
      showCancel: true,
      showInput: true,
      inputValue: String(defaultVal || ''),
      confirmText: 'Xác Nhận',
      cancelText: 'Hủy Bỏ',
    });
    return defaultVal || '';
  };
}

export function PopupProvider({ children }) {
  // State modal popup
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: 'info', // 'success' | 'error' | 'warning' | 'info' | 'confirm' | 'prompt'
    title: '',
    message: '',
    confirmText: 'Đồng ý',
    cancelText: 'Hủy bỏ',
    showCancel: false,
    showInput: false,
    inputPlaceholder: '',
    inputValue: '',
    resolve: null,
  });

  // State toast nhanh ở góc
  const [toastList, setToastList] = useState([]);

  const showToast = useCallback((message, type = 'success', duration = 3000) => {
    const id = Date.now() + Math.random();
    const cleanMsg = sanitizeUserFacingMessage(message);
    setToastList((prev) => [...prev, { id, message: cleanMsg, type }]);

    setTimeout(() => {
      setToastList((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  // Hàm mở Modal Popup trả về Promise
  const showPopup = useCallback(
    ({
      title = 'Thông báo',
      message = '',
      type = 'info',
      confirmText = 'Đồng ý',
      cancelText = 'Hủy bỏ',
      showCancel = false,
      showInput = false,
      inputPlaceholder = '',
      initialValue = '',
    }) => {
      return new Promise((resolve) => {
        setModalState({
          isOpen: true,
          type,
          title,
          message: sanitizeUserFacingMessage(message),
          confirmText,
          cancelText,
          showCancel,
          showInput,
          inputPlaceholder,
          inputValue: initialValue,
          resolve,
        });
      });
    },
    []
  );

  // Các phương thức trợ giúp nhanh
  const alert = useCallback(
    (message, title = 'Thông báo', type = 'info') => {
      return showPopup({
        title,
        message,
        type,
        confirmText: 'Đóng',
        showCancel: false,
      });
    },
    [showPopup]
  );

  const success = useCallback(
    (message, title = 'Thành công') => {
      return showPopup({
        title,
        message,
        type: 'success',
        confirmText: 'Tuyệt vời',
        showCancel: false,
      });
    },
    [showPopup]
  );

  const error = useCallback(
    (message, title = 'Thông báo lỗi') => {
      return showPopup({
        title,
        message,
        type: 'error',
        confirmText: 'Đã hiểu',
        showCancel: false,
      });
    },
    [showPopup]
  );

  const warning = useCallback(
    (message, title = 'Cảnh báo') => {
      return showPopup({
        title,
        message,
        type: 'warning',
        confirmText: 'Đã hiểu',
        showCancel: false,
      });
    },
    [showPopup]
  );

  const confirm = useCallback(
    (message, title = 'Xác nhận thao tác', confirmText = 'Xác nhận', cancelText = 'Hủy bỏ') => {
      return showPopup({
        title,
        message,
        type: 'confirm',
        confirmText,
        cancelText,
        showCancel: true,
      });
    },
    [showPopup]
  );

  const prompt = useCallback(
    (message, initialValue = '', title = 'Yêu cầu thông tin', inputPlaceholder = 'Nhập nội dung...') => {
      return showPopup({
        title,
        message,
        type: 'prompt',
        confirmText: 'Xác nhận',
        cancelText: 'Hủy bỏ',
        showCancel: true,
        showInput: true,
        inputPlaceholder,
        initialValue,
      });
    },
    [showPopup]
  );

  // Xử lý xác nhận modal
  const handleConfirm = () => {
    if (modalState.resolve) {
      if (modalState.showInput) {
        modalState.resolve(modalState.inputValue);
      } else {
        modalState.resolve(true);
      }
    }
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  // Xử lý hủy modal
  const handleCancel = () => {
    if (modalState.resolve) {
      if (modalState.showInput) {
        modalState.resolve(null);
      } else {
        modalState.resolve(false);
      }
    }
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  // Đăng ký bộ xử lý với Popup Dispatcher vĩnh viễn
  useEffect(() => {
    popupDispatcher.register((payload) => {
      return showPopup(payload);
    });

    window.appAlert = alert;
    window.appSuccess = success;
    window.appError = error;
    window.appWarning = warning;
    window.appConfirm = confirm;
    window.appPrompt = prompt;
    window.appToast = showToast;
  }, [showPopup, alert, success, error, warning, confirm, prompt, showToast]);

  return (
    <PopupContext.Provider
      value={{
        showPopup,
        alert,
        success,
        error,
        warning,
        confirm,
        prompt,
        toast: showToast,
      }}
    >
      {children}

      {/* MODAL DIALOG POPUP HIỆN ĐẠI (BO TRÒN ĐẸP) */}
      {modalState.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] max-w-md w-full shadow-2xl shadow-slate-950/20 border border-slate-100/80 overflow-hidden animate-in zoom-in-95 duration-200 p-7 relative">
            <button
              type="button"
              onClick={handleCancel}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icon theo loại popup */}
            <div className="text-center">
              {modalState.type === 'success' && (
                <div className="w-16 h-16 rounded-[24px] bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100 shadow-sm shadow-emerald-500/15">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
              )}
              {modalState.type === 'error' && (
                <div className="w-16 h-16 rounded-[24px] bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-100 shadow-sm shadow-rose-500/15">
                  <XCircle className="w-8 h-8" />
                </div>
              )}
              {modalState.type === 'warning' && (
                <div className="w-16 h-16 rounded-[24px] bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-100 shadow-sm shadow-amber-500/15">
                  <AlertTriangle className="w-8 h-8" />
                </div>
              )}
              {(modalState.type === 'info' || modalState.type === 'confirm' || modalState.type === 'prompt') && (
                <div className="w-16 h-16 rounded-[24px] bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-4 border border-sky-100 shadow-sm shadow-sky-500/15">
                  <HelpCircle className="w-8 h-8" />
                </div>
              )}

              <h3 className="font-black text-slate-900 text-lg tracking-tight">{modalState.title}</h3>
              <div className="mt-2.5 p-3 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
                <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line font-medium">
                  {modalState.message}
                </p>
              </div>
            </div>

            {/* Ô nhập thông tin bo tròn nếu là prompt */}
            {modalState.showInput && (
              <div className="mt-4">
                <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Nội dung phản hồi / giải trình:
                </label>
                <input
                  type="text"
                  autoFocus
                  value={modalState.inputValue}
                  onChange={(e) =>
                    setModalState((prev) => ({ ...prev, inputValue: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirm();
                    if (e.key === 'Escape') handleCancel();
                  }}
                  placeholder={modalState.inputPlaceholder}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 text-xs text-slate-800 transition-all font-semibold outline-none shadow-inner"
                />
              </div>
            )}

            {/* Các nút bấm bo tròn đẹp mắt */}
            <div className="mt-6 flex items-center justify-end gap-3">
              {modalState.showCancel && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 py-3 px-5 rounded-2xl border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer shadow-2xs"
                >
                  {modalState.cancelText}
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirm}
                className={`py-3 px-5 rounded-2xl text-white font-black text-xs shadow-lg transition-all cursor-pointer ${
                  modalState.showCancel ? 'flex-1' : 'w-full'
                } ${
                  modalState.type === 'error'
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 shadow-rose-600/25'
                    : modalState.type === 'warning'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/25'
                    : modalState.type === 'success'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/25'
                    : 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 shadow-sky-600/25'
                }`}
              >
                {modalState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION STACK */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 pointer-events-none">
        {toastList.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-bottom-2 fade-in duration-200 ${
              t.type === 'error'
                ? 'bg-rose-900 text-white border-rose-800 shadow-rose-950/20'
                : t.type === 'warning'
                ? 'bg-amber-900 text-white border-amber-800 shadow-amber-950/20'
                : 'bg-slate-900 text-white border-slate-800 shadow-slate-950/20'
            }`}
          >
            {t.type === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            ) : t.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </PopupContext.Provider>
  );
}

export function usePopup() {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error('usePopup must be used within a PopupProvider');
  }
  return context;
}

