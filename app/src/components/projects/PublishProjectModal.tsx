import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { GOVERNORATES, SECTORS } from '../../data/locations.seed';
import { apiRequest } from '../../services/apiClient';
import { sanitizeText, validateProjectForm } from '../../services/validation';
import type { CurrencyCode, ProjectForSale, SectorId, ShiftType } from '../../types';
import { Modal } from '../ui/Modal';

interface PublishProjectModalProps {
  open: boolean;
  onClose: () => void;
  onPublish: (project: ProjectForSale) => void;
}

export function PublishProjectModal({ open, onClose, onPublish }: PublishProjectModalProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState<SectorId>('samoon_ovens');
  const [askingPrice, setAskingPrice] = useState('75000000');
  const [currency, setCurrency] = useState<CurrencyCode>('IQD');
  const [monthlyRevenueEstimate, setMonthlyRevenueEstimate] = useState('');
  const [governorate, setGovernorate] = useState(user?.governorate ?? 'بغداد');
  const [district, setDistrict] = useState('');
  const [areaSqm, setAreaSqm] = useState('150');
  const [staffCapacity, setStaffCapacity] = useState('6');
  const [shiftOperation, setShiftOperation] = useState<ShiftType>('double_shift');
  const [ownerName, setOwnerName] = useState(user?.fullName ?? '');
  const [status, setStatus] = useState<'available' | 'negotiable'>('negotiable');
  const [summary, setSummary] = useState('');
  const [assetsRaw, setAssetsRaw] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(askingPrice) || 0;

    const validation = validateProjectForm({
      title,
      governorate,
      district,
      ownerName: ownerName || user?.fullName || '',
      askingPrice: priceNum,
      monthlyRevenueEstimate,
      summary,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    setServerError('');

    const assets = assetsRaw
      .split('\n')
      .map((line) => sanitizeText(line))
      .filter(Boolean);

    try {
      const res = await apiRequest<{ project: ProjectForSale }>('/projects', {
        method: 'POST',
        body: {
          title: sanitizeText(title),
          sector,
          askingPrice: priceNum,
          currency,
          monthlyRevenueEstimate: sanitizeText(monthlyRevenueEstimate),
          governorate,
          district: sanitizeText(district),
          areaSqm: Math.max(20, Number(areaSqm) || 100),
          staffCapacity: Math.max(1, Number(staffCapacity) || 4),
          shiftOperation,
          ownerName: sanitizeText(ownerName || user?.fullName || ''),
          status,
          summary: sanitizeText(summary),
          includedAssets: assets,
        },
      });

      onPublish(res.project);
      setTitle('');
      setDistrict('');
      setMonthlyRevenueEstimate('');
      setSummary('');
      setAssetsRaw('');
      onClose();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'تعذر إضافة المشروع.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إضافة مشروع معروض للبيع"
      subtitle="متاح حصراً لأصحاب العمل والإدارة — يُحفظ في قاعدة البيانات مع تنبيه فوري للإدارة"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              عنوان المشروع *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: فرن صمون ومخبز متكامل شغال بموقع تجاري"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">القطاع *</label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value as SectorId)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              {SECTORS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              حالة العرض
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'available' | 'negotiable')}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              <option value="negotiable">قابل للتفاوض</option>
              <option value="available">سعر نهائي</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                السعر المطلوب *
              </label>
              <input
                type="number"
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">العملة</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-2 py-2 text-xs text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="IQD">IQD</option>
                <option value="USD">USD</option>
                <option value="SAR">SAR</option>
                <option value="AED">AED</option>
              </select>
            </div>
            {errors.askingPrice && (
              <p className="col-span-3 text-xs text-rose-500">{errors.askingPrice}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              تقدير الصافي الشهري *
            </label>
            <input
              type="text"
              value={monthlyRevenueEstimate}
              onChange={(e) => setMonthlyRevenueEstimate(e.target.value)}
              placeholder="مثال: 8 – 11 مليون د.ع شهرياً"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.monthlyRevenueEstimate && (
              <p className="mt-1 text-xs text-rose-500">{errors.monthlyRevenueEstimate}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">المحافظة *</label>
            <select
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              {GOVERNORATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              المنطقة / الشارع *
            </label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="مثال: المنصور – قرب التقاطع"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.district && <p className="mt-1 text-xs text-rose-500">{errors.district}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                المساحة م²
              </label>
              <input
                type="number"
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-2.5 py-2 text-xs text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                عدد العمال
              </label>
              <input
                type="number"
                value={staffCapacity}
                onChange={(e) => setStaffCapacity(e.target.value)}
                className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-2.5 py-2 text-xs text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                التشغيل
              </label>
              <select
                value={shiftOperation}
                onChange={(e) => setShiftOperation(e.target.value as ShiftType)}
                className="w-full rounded-xl border border-subtle bg-elevated/70 px-2 py-2 text-xs text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="single_shift">شفت</option>
                <option value="double_shift">شفتين</option>
                <option value="flexible">مرن</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              اسم المالك أو المؤسسة *
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              وصف المشروع ومميزاته *
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.summary && <p className="mt-1 text-xs text-rose-500">{errors.summary}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              المعدات والأصول المشمولة (سطر لكل أصل)
            </label>
            <textarea
              rows={2}
              value={assetsRaw}
              onChange={(e) => setAssetsRaw(e.target.value)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {serverError && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
            {serverError}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-subtle pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-subtle bg-elevated px-4 py-2 text-xs font-semibold text-ink-secondary"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? 'جاري النشر...' : 'نشر المشروع'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
