import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Star,
  X,
  Phone,
  User,
  Home,
  Loader2
} from 'lucide-react';
import userAddressService from '../../services/userAddressService';

export default function AddressBookPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    recipientName: '',
    recipientPhone: '',
    province: '',
    district: '',
    ward: '',
    streetAddress: '',
    isDefault: false,
  });

  const [formError, setFormError] = useState('');

  // Tải danh sách địa chỉ từ DB
  const loadAddresses = async () => {
    try {
      setLoading(true);
      const list = await userAddressService.getAddresses();
      setAddresses(list);
    } catch (err) {
      console.error('Lỗi khi tải địa chỉ:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  // Mở modal thêm mới
  const handleOpenAddModal = () => {
    setEditingAddress(null);
    setFormData({
      recipientName: '',
      recipientPhone: '',
      province: 'TP. Hồ Chí Minh',
      district: '',
      ward: '',
      streetAddress: '',
      isDefault: addresses.length === 0,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const handleOpenEditModal = (addr) => {
    setEditingAddress(addr);
    setFormData({
      recipientName: addr.recipientName || '',
      recipientPhone: addr.recipientPhone || '',
      province: addr.province || '',
      district: addr.district || '',
      ward: addr.ward || '',
      streetAddress: addr.streetAddress || '',
      isDefault: addr.isDefault || false,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  // Đặt làm mặc định
  const handleSetDefault = async (id) => {
    try {
      await userAddressService.setDefaultAddress(id);
      await loadAddresses();
    } catch (err) {
      console.error('Lỗi khi đặt địa chỉ mặc định:', err);
      alert('Không thể đặt làm mặc định: ' + (err.response?.data?.message || err.message));
    }
  };

  // Xóa địa chỉ
  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) return;
    try {
      await userAddressService.deleteAddress(id);
      await loadAddresses();
    } catch (err) {
      console.error('Lỗi khi xóa địa chỉ:', err);
      alert('Không thể xóa địa chỉ: ' + (err.response?.data?.message || err.message));
    }
  };

  // Lưu địa chỉ (Thêm hoặc Sửa)
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (
      !formData.recipientName.trim() ||
      !formData.recipientPhone.trim() ||
      !formData.province.trim() ||
      !formData.district.trim() ||
      !formData.ward.trim() ||
      !formData.streetAddress.trim()
    ) {
      setFormError('Vui lòng điền đầy đủ tất cả các trường thông tin.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingAddress) {
        await userAddressService.updateAddress(editingAddress.id, formData);
      } else {
        await userAddressService.addAddress(formData);
      }
      setIsModalOpen(false);
      await loadAddresses();
    } catch (err) {
      console.error('Lỗi khi lưu địa chỉ:', err);
      setFormError(err.response?.data?.message || 'Có lỗi xảy ra khi lưu địa chỉ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6 font-sans">
      {/* Header & Nút thêm địa chỉ */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            Sổ Địa Chỉ Nhận Hàng
          </h1>
          <p className="text-xs text-slate-500">
            Quản lý địa chỉ giao hàng để đặt sách nhanh chóng hơn
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md shadow-sky-600/20 flex items-center gap-1.5 cursor-pointer hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm địa chỉ mới</span>
        </button>
      </div>

      {/* Danh sách địa chỉ */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
          <span className="text-xs font-semibold">Đang tải danh sách địa chỉ...</span>
        </div>
      ) : addresses.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border-2 border-dashed border-slate-200 p-8 space-y-3">
          <MapPin className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Chưa có địa chỉ giao hàng nào</p>
          <p className="text-xs text-slate-400">Hãy thêm địa chỉ để việc mua hàng và nhận hàng thuận tiện hơn.</p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="mt-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
          >
            Thêm địa chỉ ngay
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-5 rounded-2xl border transition-all ${
                addr.isDefault
                  ? 'border-sky-500 bg-sky-50/30 shadow-sm'
                  : 'border-slate-200/80 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-bold text-slate-900">{addr.recipientName}</h3>
                    <span className="text-xs text-slate-400 font-medium">({addr.recipientPhone})</span>
                    {addr.isDefault && (
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        Mặc định
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="text-slate-400">Địa chỉ:</span> {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 text-xs">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors font-semibold cursor-pointer"
                    >
                      Đặt làm mặc định
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(addr)}
                    className="p-2 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Chỉnh sửa"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {addresses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Xóa địa chỉ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL THÊM / SỬA ĐỊA CHỈ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                {editingAddress ? 'Cập Nhật Địa Chỉ Giao Hàng' : 'Thêm Địa Chỉ Giao Hàng Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <p className="text-xs text-rose-600 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {formError}
              </p>
            )}

            <form onSubmit={handleSaveAddress} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Họ tên người nhận *</label>
                  <input
                    type="text"
                    required
                    value={formData.recipientName}
                    onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    value={formData.recipientPhone}
                    onChange={(e) => setFormData({ ...formData, recipientPhone: e.target.value })}
                    placeholder="Ví dụ: 0901234567"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tỉnh / Thành *</label>
                  <input
                    type="text"
                    required
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    placeholder="TP. Hồ Chí Minh"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Quận / Huyện *</label>
                  <input
                    type="text"
                    required
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    placeholder="Quận 1"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phường / Xã *</label>
                  <input
                    type="text"
                    required
                    value={formData.ward}
                    onChange={(e) => setFormData({ ...formData, ward: e.target.value })}
                    placeholder="Phường Bến Nghé"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Số nhà, tên đường cụ thể *</label>
                <input
                  type="text"
                  required
                  value={formData.streetAddress}
                  onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                  placeholder="Ví dụ: 123 Đường Lê Lợi"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.isDefault}
                    onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                    className="accent-sky-600 rounded"
                  />
                  <span>Đặt làm địa chỉ giao hàng mặc định</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold transition-all shadow-md shadow-sky-600/20 cursor-pointer"
                >
                  Lưu địa chỉ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
