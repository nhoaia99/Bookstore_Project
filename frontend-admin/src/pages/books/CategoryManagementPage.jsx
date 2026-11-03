import React, { useState, useEffect } from 'react';
import {
  FolderTree,
  Folder,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  Plus,
  Edit3,
  Trash2,
  BookOpen,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Layers,
  Sparkles,
  X,
  Check,
  Search,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function CategoryManagementPage() {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const [categories, setCategories] = useState([]);
  const [expandedParents, setExpandedParents] = useState({});
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategoryTree = async () => {
    setIsLoading(true);
    try {
      const [data, booksRes] = await Promise.all([
        adminService.getCategoryTree(),
        adminService.getBooks({ size: 200 }).catch(() => null),
      ]);
      const rawCategories = Array.isArray(data) ? data : [];
      const booksList = booksRes?.content || booksRes?.data?.content || (Array.isArray(booksRes?.data) ? booksRes.data : Array.isArray(booksRes) ? booksRes : []);

      // Đếm số sách theo categoryId
      const countMap = {};
      booksList.forEach((b) => {
        const catIds = b.categoryIds || (b.categories ? b.categories.map((c) => c.id) : []) || (b.category_id ? [b.category_id] : []);
        catIds.forEach((id) => {
          countMap[id] = (countMap[id] || 0) + 1;
        });
      });

      const normalizeNode = (item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        description: item.description || '',
        displayOrder: item.display_order ?? item.displayOrder ?? 1,
        isActive: item.is_active !== undefined ? item.is_active : (item.isActive !== undefined ? item.isActive : true),
        booksCount: countMap[item.id] || item.books_count || item.booksCount || 0,
        children: (item.children || []).map((c) => normalizeNode(c)),
      });

      const list = rawCategories.map(normalizeNode);
      setCategories(list);
      const expandedMap = {};
      list.forEach((item) => {
        expandedMap[item.id] = true;
      });
      setExpandedParents(expandedMap);
    } catch (error) {
      console.error('Lỗi khi tải cây danh mục:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategoryTree();
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add_parent'); // 'add_parent' | 'add_child' | 'edit'
  const [targetParent, setTargetParent] = useState(null);
  const [editingItem, setEditingItem] = useState(null); // parent or child

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    displayOrder: 1,
    isActive: true,
    parentId: null,
  });

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Toggle thu gọn/mở rộng nhánh
  const handleToggleExpand = (parentId) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  // Tự sinh slug từ tên
  const handleNameChange = (name) => {
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setFormData((prev) => ({ ...prev, name, slug }));
  };

  // Mở modal thêm danh mục cha (Root)
  const handleOpenAddParent = () => {
    setModalMode('add_parent');
    setTargetParent(null);
    setEditingItem(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      displayOrder: categories.length + 1,
      isActive: true,
      parentId: null,
    });
    setIsModalOpen(true);
  };

  // Mở modal thêm nhanh danh mục con từ danh mục cha
  const handleOpenAddChild = (parent) => {
    setModalMode('add_child');
    setTargetParent(parent);
    setEditingItem(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      displayOrder: (parent.children?.length || 0) + 1,
      isActive: true,
      parentId: parent.id,
    });
    // Tự động mở rộng cha nếu đang đóng
    setExpandedParents((prev) => ({ ...prev, [parent.id]: true }));
    setIsModalOpen(true);
  };

  // Mở modal sửa danh mục
  const handleOpenEdit = (item, parent = null) => {
    setModalMode('edit');
    setEditingItem(item);
    setTargetParent(parent);
    setFormData({
      name: item.name,
      slug: item.slug,
      description: item.description || '',
      displayOrder: item.displayOrder,
      isActive: item.isActive !== false,
      parentId: parent ? parent.id : null,
    });
    setIsModalOpen(true);
  };

  // Submit Modal
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Vui lòng nhập tên danh mục!');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      slug: formData.slug.trim(),
      description: formData.description.trim(),
      displayOrder: parseInt(formData.displayOrder, 10) || 1,
      isActive: formData.isActive,
      parentId:
        modalMode === 'add_parent'
          ? null
          : modalMode === 'add_child'
          ? targetParent?.id || null
          : targetParent
          ? targetParent.id
          : formData.parentId ?? null,
    };

    try {
      if (modalMode === 'add_parent') {
        await adminService.createCategory(payload);
        showToast(`Đã thêm danh mục cha mới: "${payload.name}"!`);
      } else if (modalMode === 'add_child') {
        await adminService.createCategory(payload);
        showToast(`Đã thêm danh mục con "${payload.name}" vào "${targetParent.name}"!`);
      } else if (modalMode === 'edit') {
        await adminService.updateCategory(editingItem.id, payload);
        showToast(`Đã cập nhật danh mục: "${payload.name}"!`);
      }
      setIsModalOpen(false);
      await fetchCategoryTree();
    } catch (err) {
      alert('Lỗi khi lưu danh mục: ' + (err.response?.data?.message || err.message));
    }
  };

  // Toggle kích hoạt trực tiếp
  const handleToggleActive = async (item, parent = null) => {
    try {
      await adminService.toggleCategoryStatus(item.id);
      showToast(`Đã thay đổi hiển thị danh mục [${item.name}]!`);
      await fetchCategoryTree();
    } catch (err) {
      alert('Lỗi khi thay đổi trạng thái danh mục: ' + (err.response?.data?.message || err.message));
    }
  };

  // Xóa danh mục (Ràng buộc CSDL: chỉ xóa khi loại sản phẩm chưa có sản phẩm nào)
  const handleDelete = async (item, parent = null) => {
    if (parent) {
      // 1. Kiểm tra danh mục con có sách không
      if (item.booksCount && item.booksCount > 0) {
        alert(
          `Không thể xóa loại sản phẩm "${item.name}" vì đang có ${item.booksCount} cuốn sách thuộc danh mục này!\n\nVui lòng chuyển sách sang danh mục khác trước khi thực hiện xóa.`
        );
        return;
      }

      if (window.confirm(`Bạn có chắc muốn xóa danh mục con "${item.name}"?`)) {
        try {
          await adminService.deleteCategory(item.id);
          showToast(`Đã xóa danh mục con "${item.name}"!`);
          await fetchCategoryTree();
        } catch (err) {
          alert('Lỗi khi xóa danh mục: ' + (err.response?.data?.message || err.message));
        }
      }
    } else {
      // 2. Kiểm tra danh mục cha: có sách trong các danh mục con hoặc còn danh mục con không
      const totalBooks = (item.children || []).reduce((sum, c) => sum + (c.booksCount || 0), 0);
      if (totalBooks > 0) {
        alert(
          `Không thể xóa danh mục "${item.name}" vì đang có ${totalBooks} cuốn sách thuộc các danh mục con trực thuộc!\n\nVui lòng di chuyển hoặc xóa các cuốn sách trước.`
        );
        return;
      }

      if (item.children && item.children.length > 0) {
        alert(
          `Không thể xóa danh mục cha "${item.name}" vì vẫn còn ${item.children.length} danh mục con trực thuộc!\n\nVui lòng xóa các danh mục con trước.`
        );
        return;
      }

      if (window.confirm(`Bạn có chắc muốn xóa danh mục "${item.name}"?`)) {
        try {
          await adminService.deleteCategory(item.id);
          showToast(`Đã xóa danh mục "${item.name}"!`);
          await fetchCategoryTree();
        } catch (err) {
          alert('Lỗi khi xóa danh mục: ' + (err.response?.data?.message || err.message));
        }
      }
    }
  };

  // Đổi thứ tự displayOrder nhanh (tăng/giảm)
  const handleShiftOrder = async (item, delta, parent = null) => {
    const newOrder = Math.max(1, item.displayOrder + delta);
    try {
      await adminService.updateCategory(item.id, {
        name: item.name,
        slug: item.slug,
        description: item.description || '',
        displayOrder: newOrder,
        isActive: item.isActive,
        parentId: parent ? parent.id : null,
      });
      await fetchCategoryTree();
    } catch (err) {
      console.warn('Lỗi cập nhật thứ tự hiển thị danh mục:', err);
    }
  };

  // Tính tổng số lượng
  const totalParents = categories.length;
  const totalChildren = categories.reduce((sum, p) => sum + (p.children?.length || 0), 0);
  const totalBooks = categories.reduce(
    (sum, p) =>
      sum +
      (p.booksCount || 0) +
      (p.children ? p.children.reduce((s, c) => s + (c.booksCount || 0), 0) : 0),
    0
  );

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
      {/* 1. HEADER & THỐNG KÊ NHANH */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Danh Mục Sách
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Quản lý danh mục và cấu trúc phân loại sách
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddParent}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Thêm Danh Mục Gốc</span>
        </button>
      </div>

      {/* Sub-KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Danh Mục Gốc</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalParents} nhóm</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <FolderTree className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Danh Mục Con</p>
            <p className="text-xl font-black text-indigo-600 mt-0.5">{totalChildren} thể loại</p>
          </div>
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sách Đang Liên Kết</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{totalBooks} cuốn</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. CÂY DANH MỤC PHÂN CẤP (FOLDER TREE VIEW) */}
      {/* ========================================================= */}
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200">
          <Loader2 className="w-8 h-8 text-sky-600 animate-spin mb-2" />
          <p className="text-slate-500 text-sm">Đang tải danh mục từ máy chủ...</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 text-center p-6">
          <Folder className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-700">Chưa có danh mục nào</h3>
          <p className="text-xs text-slate-500 mt-1">Bấm "Thêm Danh Mục Gốc" ở trên để tạo danh mục đầu tiên.</p>
        </div>
      ) : (
        <div className="space-y-4">
        {categories.map((parent) => {
          const isExpanded = expandedParents[parent.id] !== false;
          const childCount = parent.children?.length || 0;

          return (
            <div
              key={parent.id}
              className={`rounded-2xl border transition-all overflow-hidden bg-white ${
                parent.isActive ? 'border-slate-200/90 shadow-2xs' : 'border-slate-200/50 opacity-70 bg-slate-50/50'
              }`}
            >
              {/* Header Danh Mục Cha */}
              <div className="p-4 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  {/* Nút đóng/mở nhánh */}
                  <button
                    type="button"
                    onClick={() => handleToggleExpand(parent.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-500 transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-sky-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  <div className="p-2.5 rounded-xl bg-sky-100 text-sky-600 flex-shrink-0">
                    <Folder className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900">{parent.name}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
                        {childCount} danh mục con
                      </span>
                      {!parent.isActive && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Đã ẩn
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Slug: /{parent.slug} • Thứ tự hiển thị: #{parent.displayOrder}
                    </p>
                    {parent.description && (
                      <p className="text-xs text-slate-500 mt-1 max-w-xl">{parent.description}</p>
                    )}
                  </div>
                </div>

                {/* Các nút hành động trên danh mục cha */}
                <div className="flex items-center gap-2">
                  {/* Nút thêm nhanh danh mục con */}
                  <button
                    type="button"
                    onClick={() => handleOpenAddChild(parent)}
                    className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Thêm Danh Mục Con</span>
                  </button>

                  {/* Nút tăng/giảm thứ tự */}
                  <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                    <button
                      type="button"
                      onClick={() => handleShiftOrder(parent, -1)}
                      className="p-1.5 hover:bg-slate-100 text-slate-500 transition-colors"
                      title="Tăng ưu tiên"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-xs font-bold font-mono text-slate-700">
                      #{parent.displayOrder}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleShiftOrder(parent, 1)}
                      className="p-1.5 hover:bg-slate-100 text-slate-500 transition-colors"
                      title="Giảm ưu tiên"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Toggle Bật/Tắt hiển thị */}
                  <button
                    type="button"
                    onClick={() => handleToggleActive(parent)}
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      parent.isActive
                        ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                        : 'border-slate-300 text-slate-400 hover:bg-slate-100'
                    }`}
                    title={parent.isActive ? 'Đang hiển thị - Bấm để ẩn' : 'Đang ẩn - Bấm để hiện'}
                  >
                    {parent.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  {/* Sửa */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(parent)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                    title="Chỉnh sửa danh mục cha"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  {/* Xóa (Chỉ dành cho Admin) */}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(parent)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                      title="Xóa danh mục cha này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Danh sách các danh mục con (Cây thư mục lùi vào trong) */}
              {isExpanded && (
                <div className="divide-y divide-slate-100 bg-white">
                  {childCount > 0 ? (
                    parent.children.map((child) => (
                      <div
                        key={child.id}
                        className={`p-3.5 pl-14 sm:pl-16 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors relative ${
                          child.isActive ? '' : 'opacity-60 bg-slate-50/40'
                        }`}
                      >
                        {/* Đường kẻ chỉ dẫn cây thư mục */}
                        <div className="absolute left-8 top-0 bottom-0 w-px bg-slate-200" />
                        <div className="absolute left-8 top-1/2 w-4 h-px bg-slate-200" />

                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800">{child.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">/{child.slug}</span>
                              {!child.isActive && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-600">
                                  Ẩn
                                </span>
                              )}
                            </div>
                            {child.description && (
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-md">
                                {child.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Thao tác trên con */}
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {child.booksCount || 0} sách
                          </span>

                          {/* Thứ tự */}
                          <div className="flex items-center border border-slate-200 rounded-md overflow-hidden bg-white text-[11px]">
                            <button
                              type="button"
                              onClick={() => handleShiftOrder(child, -1, parent)}
                              className="px-1 py-0.5 hover:bg-slate-100 text-slate-500"
                              title="Tăng thứ tự"
                            >
                              ▲
                            </button>
                            <span className="px-1.5 font-bold font-mono text-slate-700">
                              #{child.displayOrder}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleShiftOrder(child, 1, parent)}
                              className="px-1 py-0.5 hover:bg-slate-100 text-slate-500"
                              title="Giảm thứ tự"
                            >
                              ▼
                            </button>
                          </div>

                          {/* Toggle Hiển thị */}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(child, parent)}
                            className={`p-1 rounded-md text-xs cursor-pointer ${
                              child.isActive ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-100'
                            }`}
                            title={child.isActive ? 'Đang hiện - Bấm để ẩn' : 'Đang ẩn - Bấm để hiện'}
                          >
                            {child.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>

                          {/* Sửa con */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(child, parent)}
                            className="p-1 rounded-md text-slate-400 hover:text-indigo-600 cursor-pointer"
                            title="Sửa danh mục con"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Xóa con (Chỉ dành cho Admin) */}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDelete(child, parent)}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Xóa danh mục con"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 pl-14 text-xs text-slate-400 italic">
                      Chưa có danh mục con nào. Hãy bấm "+ Thêm Danh Mục Con" ở trên.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* ========================================================= */}
      {/* 3. MODAL THÊM / SỬA DANH MỤC */}
      {/* ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {modalMode === 'add_parent'
                      ? 'Thêm Danh Mục Gốc'
                      : modalMode === 'add_child'
                      ? `Thêm Danh Mục Con Vào "${targetParent?.name}"`
                      : `Chỉnh Sửa Danh Mục: ${editingItem?.name}`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {targetParent ? `Trực thuộc: ${targetParent.name}` : 'Danh mục gốc'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {/* Tên danh mục */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Tên Danh Mục <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Vd: Tiểu Thuyết Trinh Thám"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              {/* Đường dẫn Slug */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Đường Dẫn URL (Slug)
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="tieu-thuyet-trinh-tham"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              {/* Thứ tự hiển thị */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Thứ Tự Hiển Thị (display_order)
                </label>
                <input
                  type="number"
                  value={formData.displayOrder}
                  onChange={(e) => setFormData({ ...formData, displayOrder: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              {/* Mô tả */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mô Tả Danh Mục
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả tóm tắt nội dung các cuốn sách thuộc nhóm thể loại này..."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              {/* Toggle Kích hoạt */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>Hiển thị trên website (is_active)</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-colors cursor-pointer shadow-xs"
                  >
                    {modalMode === 'edit' ? 'Lưu Thay Đổi' : 'Thêm Danh Mục'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
