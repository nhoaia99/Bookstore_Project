import { Bell, ShoppingBag, XCircle, Truck, CreditCard, AlertTriangle, Star, Mail } from 'lucide-react';

const ICONS = {
  order: { Icon: ShoppingBag, className: 'text-sky-600 bg-sky-50 border-sky-100' },
  order_cancelled: { Icon: XCircle, className: 'text-slate-600 bg-slate-50 border-slate-200' },
  delivery_issue: { Icon: Truck, className: 'text-rose-600 bg-rose-50 border-rose-100' },
  payment: { Icon: CreditCard, className: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
  inventory: { Icon: AlertTriangle, className: 'text-amber-600 bg-amber-50 border-amber-100' },
  review: { Icon: Star, className: 'text-orange-600 bg-orange-50 border-orange-100' },
  contact: { Icon: Mail, className: 'text-violet-600 bg-violet-50 border-violet-100' },
};

export default function NotificationIcon({ type, size = 'sm' }) {
  const { Icon, className } = ICONS[type] || { Icon: Bell, className: 'text-slate-600 bg-white border-slate-100' };
  const box = size === 'lg' ? 'p-2.5' : 'p-2';
  const icon = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div className={`${box} rounded-xl border flex-shrink-0 ${className}`}>
      <Icon className={icon} />
    </div>
  );
}
