import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import locationService from '../../services/locationService';

/** Bỏ dấu, chữ thường, bỏ tiền tố "Thành phố/Tỉnh/TP." để so khớp tên ("TP. Hồ Chí Minh" = "Thành phố Hồ Chí Minh") */
const normalizeName = (s = '') =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/^(thanh pho|tinh|tp\.?)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();

const findByName = (options, name) => {
  if (!name) return null;
  const target = normalizeName(name);
  return options.find((o) => normalizeName(o.name) === target) || null;
};

/**
 * Ô chọn có ô tìm kiếm (danh sách phường/xã của một tỉnh có thể tới hơn 100 mục).
 */
function SearchableSelect({ label, placeholder, options, value, onSelect, disabled, loading, error }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    searchRef.current?.focus();
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = normalizeName(query);
    return q ? options.filter((o) => normalizeName(o.name).includes(q)) : options;
  }, [options, query]);

  const choose = (option) => {
    onSelect(option);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="block font-bold text-slate-700 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen((open) => !open)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 border rounded-xl text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50 ${
          error ? 'border-rose-500' : isOpen ? 'border-sky-500' : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <span className={`truncate ${value ? 'text-slate-800' : 'text-slate-400'}`}>
          {loading ? 'Đang tải...' : value || placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setIsOpen(false);
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (filtered[0]) choose(filtered[0]);
                }
              }}
              placeholder="Gõ để tìm nhanh..."
              aria-label={`Tìm ${label}`}
              className="flex-1 min-w-0 outline-none text-xs bg-transparent"
            />
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-slate-400">Không tìm thấy kết quả phù hợp</li>
            ) : (
              filtered.map((option) => {
                const isSelected = value && normalizeName(option.name) === normalizeName(value);
                return (
                  <li key={option.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={!!isSelected}
                      onClick={() => choose(option)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left cursor-pointer ${
                        isSelected ? 'bg-sky-50 text-sky-700 font-bold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{option.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {error && <p className="text-rose-600 text-[11px] mt-1">{error}</p>}
    </div>
  );
}

/**
 * Chọn địa chỉ theo địa giới hành chính mới (từ 01/07/2025): Tỉnh/Thành phố → Phường/Xã.
 * Giá trị lưu là TÊN (province, ward) như form cũ để không phải đổi backend.
 * Nếu không tải được dữ liệu (mất mạng...) thì tự chuyển sang ô nhập tay.
 *
 * @param province  tên tỉnh/thành đang chọn
 * @param ward      tên phường/xã đang chọn
 * @param onChange  ({ province, ward }) => void
 * @param errors    { province?, ward? }
 */
export default function VietnamAddressSelect({ province, ward, onChange, errors = {} }) {
  const [provinces, setProvinces] = useState([]);
  // Phường/xã kèm mã tỉnh đã tải, để biết đang tải hay đã có dữ liệu của tỉnh đang chọn
  const [wardData, setWardData] = useState({ provinceCode: null, list: [] });
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    locationService
      .getProvinces()
      .then((list) => {
        if (!cancelled) setProvinces(list);
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingProvinces(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedProvince = findByName(provinces, province);
  const provinceCode = selectedProvince?.code;

  useEffect(() => {
    if (!provinceCode) return undefined;
    let cancelled = false;
    locationService
      .getWards(provinceCode)
      .then((list) => {
        if (!cancelled) setWardData({ provinceCode, list });
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });
    return () => {
      cancelled = true;
    };
  }, [provinceCode]);

  const wardsReady = !!provinceCode && wardData.provinceCode === provinceCode;
  const wards = wardsReady ? wardData.list : [];
  const loadingWards = !!provinceCode && !wardsReady;

  // Dự phòng: nhập tay khi không tải được danh mục địa chỉ
  if (fallback) {
    const inputClass = 'w-full px-3 py-2 border rounded-xl outline-none focus:border-sky-500';
    return (
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Tỉnh / Thành phố *</label>
          <input
            type="text"
            value={province}
            onChange={(e) => onChange({ province: e.target.value, ward })}
            className={`${inputClass} ${errors.province ? 'border-rose-500' : 'border-slate-200'}`}
          />
          {errors.province && <p className="text-rose-600 text-[11px] mt-1">{errors.province}</p>}
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Phường / Xã *</label>
          <input
            type="text"
            value={ward}
            onChange={(e) => onChange({ province, ward: e.target.value })}
            className={`${inputClass} ${errors.ward ? 'border-rose-500' : 'border-slate-200'}`}
          />
          {errors.ward && <p className="text-rose-600 text-[11px] mt-1">{errors.ward}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <SearchableSelect
        label="Tỉnh / Thành phố *"
        placeholder="Chọn tỉnh / thành"
        options={provinces}
        value={selectedProvince?.name || province}
        loading={loadingProvinces}
        error={errors.province}
        onSelect={(p) => {
          // Đổi tỉnh thì phải chọn lại phường/xã
          onChange({ province: p.name, ward: p.code === provinceCode ? ward : '' });
        }}
      />
      <SearchableSelect
        label="Phường / Xã *"
        placeholder={provinceCode ? 'Chọn phường / xã' : 'Chọn tỉnh trước'}
        options={wards}
        value={ward}
        loading={loadingWards}
        disabled={!provinceCode}
        error={errors.ward}
        onSelect={(w) => onChange({ province: selectedProvince?.name || province, ward: w.name })}
      />
    </div>
  );
}
