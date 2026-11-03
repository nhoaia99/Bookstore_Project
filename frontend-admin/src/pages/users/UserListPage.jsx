import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  ShieldCheck,
  UserCheck,
  UserX,
  Edit3,
  Lock,
  Unlock,
  Plus,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  X,
  Check,
  UserCog,
  Shield,
  Eye,
  Trash2,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';

export default function UserListPage() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'admin' | 'staff' | 'customer'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'banned'

  // Modal phân quyền
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('customer');

  // Modal chỉnh sửa thông tin người dùng (Họ tên, SĐT, Email, Vai trò, Trạng thái - không có password)
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [editUserData, setEditUserData] = useState({
    id: null,
    fullName: '',
    email: '',
    phone: '',
    role: 'customer',
    status: 'active',
  });

  // Modal thêm tài khoản nhân viên mới
  const [isAddStaffModalOpen, setIsAddStaffModalOpen] = useState(false);
  const [newStaffData, setNewStaffData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'staff',
  });

  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getUsers();
      const list = res?.data || (Array.isArray(res) ? res : []);
      setUsers(list.map((u) => ({
        id: u.id,
        fullName: u.fullName || u.email,
        email: u.email,
        phone: u.phone || 'Chưa cập nhật',
        role: (u.role || 'customer').toLowerCase(),
        status: (u.status || 'active').toLowerCase(),
        avatar: u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        ordersCount: u.ordersCount || 0,
        createdAt: u.createdAt || new Date().toISOString(),
      })));
    } catch (err) {
      console.error('Lỗi khi tải danh sách người dùng:', err);
      showToast('Lỗi khi tải người dùng từ máy chủ');
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // 1. LỌC DANH SÁCH NGƯỜI DÙNG
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q));

      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const matchStatus = statusFilter === 'all' || u.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  // 2. KHÓA / MỞ KHÓA TÀI KHOẢN (banned <-> active)
  const handleToggleLockUser = async (user) => {
    if (user.role === 'admin') {
      alert('Không thể khóa tài khoản Quản trị viên cấp cao (Admin)!');
      return;
    }

    const newStatus = user.status === 'active' ? 'banned' : 'active';
    const actionText = newStatus === 'banned' ? 'khóa' : 'mở khóa';

    if (window.confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản của "${user.fullName}" (${user.email})?`)) {
      try {
        await adminService.toggleUserStatus(user.id);
        showToast(`Đã ${actionText} thành công tài khoản [${user.email}]!`);
        await loadUsers();
      } catch (err) {
        showToast('Lỗi: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  // 3. MỞ MODAL PHÂN QUYỀN
  const handleOpenRoleModal = (user) => {
    setEditingUser(user);
    setSelectedRole(user.role);
    setIsRoleModalOpen(true);
  };

  // Lưu phân quyền
  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      await adminService.updateUserRole(editingUser.id, selectedRole);
      showToast(`Đã cập nhật vai trò của "${editingUser.fullName}" thành [${selectedRole.toUpperCase()}]!`);
      setIsRoleModalOpen(false);
      await loadUsers();
    } catch (err) {
      showToast('Lỗi cập nhật vai trò: ' + (err.response?.data?.message || err.message));
    }
  };

  // 4. THÊM TÀI KHOẢN NHÂN VIÊN MỚI
  const handleSaveNewStaff = async (e) => {
    e.preventDefault();
    if (!newStaffData.fullName.trim() || !newStaffData.email.trim()) {
      alert('Vui lòng nhập đầy đủ họ tên và email nhân viên!');
      return;
    }

    try {
      await adminService.createUser({
        fullName: newStaffData.fullName.trim(),
        email: newStaffData.email.trim(),
        phone: newStaffData.phone.trim(),
        role: newStaffData.role,
        password: '123456',
      });
      showToast(`Đã khởi tạo tài khoản nhân viên [${newStaffData.email}] thành công! Mật khẩu mặc định: 123456`);
      setIsAddStaffModalOpen(false);
      await loadUsers();
    } catch (err) {
      alert('Lỗi tạo tài khoản: ' + (err.response?.data?.message || err.message));
    }
  };

  // 5. MỞ MODAL CHỈNH SỬA THÔNG TIN TÀI KHOẢN NGƯỜI DÙNG (Không có mật khẩu)
  const handleOpenEditUser = (user) => {
    setEditingUser(user);
    setEditUserData({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      status: user.status,
    });
    setIsEditUserModalOpen(true);
  };

  // Lưu chỉnh sửa thông tin người dùng
  const handleSaveEditUser = async (e) => {
    e.preventDefault();
    if (!editUserData.fullName.trim() || !editUserData.email.trim()) {
      alert('Họ tên và email không được để trống!');
      return;
    }

    try {
      const editFormData = {
        fullName: editUserData.fullName.trim(),
        email: editUserData.email.trim(),
        phone: editUserData.phone.trim(),
        role: editUserData.role,
        status: editUserData.status,
      };
      await adminService.updateUser(editingUser.id, editFormData);
      showToast(`Đã cập nhật thông tin tài khoản [${editUserData.email}]!`);
      setIsEditUserModalOpen(false);
      await loadUsers();
    } catch (err) {
      showToast('Lỗi: ' + (err.response?.data?.message || err.message));
    }
  };

  // 6. XÓA TÀI KHOẢN NGƯỜNG DÙNG
  const handleDeleteUser = async (userOrId) => {
    const user = typeof userOrId === 'object' ? userOrId : users.find((u) => u.id === userOrId);
    const id = user ? user.id : userOrId;

    if (user?.role === 'admin') {
      alert('Không thể xóa tài khoản Quản trị viên cấp cao (Admin)!');
      return;
    }

    if (user?.ordersCount && user.ordersCount > 0) {
      alert(
        `Không thể xóa tài khoản của "${user.fullName}" (${user.email}) vì khách hàng này đã thực hiện ${user.ordersCount} đơn hàng online!\n\nĐể đảm bảo tính toàn vẹn của lịch sử hóa đơn bán hàng, bạn chỉ có thể chọn tính năng KHÓA tài khoản.`
      );
      return;
    }

    if (window.confirm(`Bạn có chắc chắn muốn xóa tài khoản "${user?.fullName || id}"?`)) {
      try {
        await adminService.deleteUser(id);
        showToast(`Đã xóa tài khoản thành công!`);
        await loadUsers();
      } catch (err) {
        showToast('Lỗi khi xóa tài khoản: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  // Badge vai trò
  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
            <ShieldCheck className="w-3 h-3" /> Quản Trị Viên
          </span>
        );
      case 'staff':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-100 text-sky-800 border border-sky-200">
            <UserCheck className="w-3 h-3" /> Nhân Viên
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
            Khách Hàng
          </span>
        );
    }
  };

  // Thống kê nhanh Sub-KPI
  const totalCount = users.length;
  const adminStaffCount = users.filter((u) => u.role === 'admin' || u.role === 'staff').length;
  const customerCount = users.filter((u) => u.role === 'customer').length;
  const bannedCount = users.filter((u) => u.status === 'banned').length;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & THỐNG KÊ NHANH (SUB-KPI) */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Người Dùng & Phân Quyền
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Danh sách tài khoản và kiểm soát quyền truy cập hệ thống
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddStaffModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Nhân Viên Mới</span>
        </button>
      </div>

      {/* Sub-KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Tài Khoản</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Nhân Viên & Quản Trị</p>
            <p className="text-xl font-black text-indigo-600 mt-0.5">{adminStaffCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Khách Hàng</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{customerCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tài Khoản Bị Khóa</p>
            <p className="text-xl font-black text-rose-600 mt-0.5">{bannedCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <UserX className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. BỘ LỌC TÌM KIẾM, ROLE & STATUS */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Lọc Role */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Mọi vai trò</option>
            <option value="admin">Quản trị viên (admin)</option>
            <option value="staff">Nhân viên (staff)</option>
            <option value="customer">Khách hàng (customer)</option>
          </select>

          {/* Lọc Trạng thái */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="active">Đang hoạt động (active)</option>
            <option value="banned">Đang bị khóa (banned)</option>
          </select>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BẢNG DỮ LIỆU NGƯỜI DÙNG (DATA TABLE) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Họ Và Tên</th>
                <th className="py-3 px-4">Email & SĐT</th>
                <th className="py-3 px-4">Vai Trò</th>
                <th className="py-3 px-4 text-center">Trạng Thái</th>
                <th className="py-3 px-4">Ngày Đăng Ký</th>
                <th className="py-3 px-4 text-center">Khóa / Mở Khóa</th>
                <th className="py-3 px-4 text-right">Phân Quyền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold">Đang tải danh sách người dùng từ database...</p>
                  </td>
                </tr>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Họ và tên & Avatar */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatar}
                          alt={user.fullName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-2xs flex-shrink-0"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';
                          }}
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/users/${user.id}`}
                            className="font-bold text-slate-900 text-sm truncate max-w-xs block hover:text-sky-600 transition-colors"
                          >
                            {user.fullName}
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            {user.ordersCount > 0 ? `Đã mua ${user.ordersCount} đơn hàng` : 'Chưa có đơn hàng'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Email & Phone */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{user.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{user.phone}</span>
                      </div>
                    </td>

                    {/* Vai trò */}
                    <td className="py-3.5 px-4">
                      {getRoleBadge(user.role)}
                    </td>

                    {/* Trạng thái */}
                    <td className="py-3.5 px-4 text-center">
                      {user.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <Check className="w-3 h-3" /> Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 animate-pulse">
                          <Lock className="w-3 h-3" /> Bị khóa
                        </span>
                      )}
                    </td>

                    {/* Ngày đăng ký */}
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                      {user.createdAt}
                    </td>

                    {/* Nút Khóa / Mở Khóa */}
                    <td className="py-3.5 px-4 text-center">
                      {user.role === 'admin' ? (
                        <span className="text-[11px] text-slate-300 font-semibold italic">
                          Không áp dụng
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleLockUser(user)}
                          className={`px-3 py-1 rounded-xl font-bold text-xs transition-colors flex items-center gap-1 mx-auto cursor-pointer ${
                            user.status === 'active'
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {user.status === 'active' ? (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>Khóa</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3 h-3" />
                              <span>Mở Khóa</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>

                    {/* Nút Thao tác: Hồ Sơ, Sửa, Phân Quyền, Xóa */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/users/${user.id}`}
                          className="px-2 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                          title="Xem hồ sơ 360 khách hàng"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>Hồ Sơ</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEditUser(user)}
                          className="px-2 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                          title="Chỉnh sửa thông tin tài khoản"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRoleModal(user)}
                          className="px-2 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                          title="Phân quyền vai trò"
                        >
                          <UserCog className="w-3.5 h-3.5 text-sky-600" />
                          <span>Quyền</span>
                        </button>
                        {user.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-all inline-flex items-center cursor-pointer"
                            title={user.ordersCount > 0 ? "Khách đã có đơn hàng (Chỉ được khóa, không thể xóa)" : "Xóa tài khoản này"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold text-slate-600">Không tìm thấy người dùng nào phù hợp</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL PHÂN QUYỀN VAI TRÒ (ROLE MODAL) */}
      {/* ========================================================= */}
      {isRoleModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Phân Quyền Người Dùng
                  </h3>
                  <p className="text-xs text-slate-400">Thay đổi quyền hạn truy cập trang quản trị</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <img
                  src={editingUser.avatar}
                  alt={editingUser.fullName}
                  className="w-12 h-12 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="font-bold text-slate-900 text-sm">{editingUser.fullName}</p>
                  <p className="text-slate-500 text-[11px]">{editingUser.email}</p>
                  <p className="text-slate-400 text-[10px]">Hiện tại: {getRoleBadge(editingUser.role)}</p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Chọn Cấp Bậc / Vai Trò Mới:
                </label>
                <div className="space-y-2">
                  <label className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    selectedRole === 'customer' ? 'border-sky-500 bg-sky-50/50' : 'border-slate-200'
                  }`}>
                    <div>
                      <p className="font-bold text-slate-800">Khách Hàng (Customer)</p>
                      <p className="text-[11px] text-slate-400">Chỉ có quyền mua sách, xem lịch sử đơn và đánh giá sách trên Client.</p>
                    </div>
                    <input
                      type="radio"
                      name="role"
                      value="customer"
                      checked={selectedRole === 'customer'}
                      onChange={() => setSelectedRole('customer')}
                      className="text-sky-600"
                    />
                  </label>

                  <label className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    selectedRole === 'staff' ? 'border-sky-500 bg-sky-50/50' : 'border-slate-200'
                  }`}>
                    <div>
                      <p className="font-bold text-slate-800">Nhân Viên Vận Hành (Staff)</p>
                      <p className="text-[11px] text-slate-400">Được phép xử lý đơn hàng, quản lý sách, kiểm duyệt bình luận và tạo mã giảm giá.</p>
                    </div>
                    <input
                      type="radio"
                      name="role"
                      value="staff"
                      checked={selectedRole === 'staff'}
                      onChange={() => setSelectedRole('staff')}
                      className="text-sky-600"
                    />
                  </label>

                  <label className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    selectedRole === 'admin' ? 'border-rose-500 bg-rose-50/50' : 'border-slate-200'
                  }`}>
                    <div>
                      <p className="font-bold text-rose-700">Quản Trị Viên Toàn Quyền (Admin)</p>
                      <p className="text-[11px] text-slate-400">Toàn quyền hệ thống, xem báo cáo doanh thu, cài đặt cấu hình và phân quyền.</p>
                    </div>
                    <input
                      type="radio"
                      name="role"
                      value="admin"
                      checked={selectedRole === 'admin'}
                      onChange={() => setSelectedRole('admin')}
                      className="text-rose-600"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Lưu Quyền Hạn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL TẠO TÀI KHOẢN NHÂN VIÊN MỚI */}
      {/* ========================================================= */}
      {isAddStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Thêm Tài Khoản Nhân Viên
                  </h3>
                  <p className="text-xs text-slate-400">Cấp tài khoản truy cập bảng điều khiển quản trị</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAddStaffModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewStaff} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Họ Và Tên Nhân Viên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newStaffData.fullName}
                  onChange={(e) => setNewStaffData({ ...newStaffData, fullName: e.target.value })}
                  placeholder="Vd: Nguyễn Thị Hoa (Kế toán)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Địa Chỉ Email Đăng Nhập <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={newStaffData.email}
                  onChange={(e) => setNewStaffData({ ...newStaffData, email: e.target.value })}
                  placeholder="staff.hoa@bookstore.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Số Điện Thoại Liên Hệ
                </label>
                <input
                  type="tel"
                  value={newStaffData.phone}
                  onChange={(e) => setNewStaffData({ ...newStaffData, phone: e.target.value })}
                  placeholder="0912345678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Vai Trò Cấp Quyền
                </label>
                <select
                  value={newStaffData.role}
                  onChange={(e) => setNewStaffData({ ...newStaffData, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold focus:border-sky-500 focus:outline-hidden"
                >
                  <option value="staff">Nhân Viên Vận Hành (Staff)</option>
                  <option value="admin">Quản Trị Viên Cấp Cao (Admin)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Khởi Tạo Tài Khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. MODAL CHỈNH SỬA THÔNG TIN TÀI KHOẢN (KHÔNG CÓ PASSWORD) */}
      {/* ========================================================= */}
      {isEditUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-indigo-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Cập Nhật Thông Tin Tài Khoản
                  </h3>
                  <p className="text-xs text-slate-500">Chỉnh sửa hồ sơ (Mật khẩu được mã hóa an toàn)</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditUserModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Họ Và Tên Người Dùng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editUserData.fullName}
                  onChange={(e) => setEditUserData({ ...editUserData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Địa Chỉ Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={editUserData.email}
                  onChange={(e) => setEditUserData({ ...editUserData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Số Điện Thoại
                </label>
                <input
                  type="tel"
                  value={editUserData.phone}
                  onChange={(e) => setEditUserData({ ...editUserData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Vai Trò (Role)
                  </label>
                  <select
                    value={editUserData.role}
                    onChange={(e) => setEditUserData({ ...editUserData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="customer">Khách hàng</option>
                    <option value="staff">Nhân viên</option>
                    <option value="admin">Quản trị viên</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Trạng Thái
                  </label>
                  <select
                    value={editUserData.status}
                    onChange={(e) => setEditUserData({ ...editUserData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold focus:border-indigo-500 focus:outline-hidden"
                  >
                    <option value="active">Đang hoạt động</option>
                    <option value="banned">Bị khóa</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
