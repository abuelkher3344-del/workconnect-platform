import React, { useState } from 'react';
import { GOVERNORATES, SECTORS } from '../../data/locations.seed';
import { sanitizeText, validateOpportunityForm } from '../../services/validation';
import type { CurrencyCode, ListingIntent, Opportunity, SectorId, ShiftType } from '../../types';
import { Modal } from '../ui/Modal';

interface PublishOpportunityModalProps {
  open: boolean;
  onClose: () => void;
  onPublish: (item: Opportunity) => void;
}

export function PublishOpportunityModal({
  open,
  onClose,
  onPublish,
}: PublishOpportunityModalProps) {
  const [intent, setIntent] = useState<ListingIntent>('hiring');
  const [title, setTitle] = useState('');
  const [roleBand, setRoleBand] = useState('');
  const [sector, setSector] = useState<SectorId>('samoon_ovens');
  const [shiftType, setShiftType] = useState<ShiftType>('single_shift');
  const [shiftHours, setShiftHours] = useState('6:00 صباحاً – 2:00 ظهراً');
  const [salaryMin, setSalaryMin] = useState('900000');
  const [salaryMax, setSalaryMax] = useState('1150000');
  const [currency, setCurrency] = useState<CurrencyCode>('IQD');
  const [governorate, setGovernorate] = useState('بغداد');
  const [district, setDistrict] = useState('');
  const [employerOrWorkerName, setEmployerOrWorkerName] = useState('');
  const [summary, setSummary] = useState('');
  const [requirementsRaw, setRequirementsRaw] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = Number(salaryMin) || 0;
    const maxVal = Number(salaryMax) || minVal;

    const validation = validateOpportunityForm({
      title,
      roleBand,
      governorate,
      district,
      employerOrWorkerName,
      shiftHours,
      salaryMin: minVal,
      salaryMax: maxVal,
      summary,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const randomCode = Math.floor(1100 + Math.random() * 8800);
    const requirements = requirementsRaw
      .split('\n')
      .map((line) => sanitizeText(line))
      .filter(Boolean);

    const newItem: Opportunity = {
      id: `opp-${Date.now()}`,
      refCode: `WC-JOB-${randomCode}`,
      title: sanitizeText(title),
      roleBand: sanitizeText(roleBand),
      sector,
      intent,
      shiftType,
      shiftHours: sanitizeText(shiftHours),
      salaryMin: minVal,
      salaryMax: maxVal,
      currency,
      governorate,
      district: sanitizeText(district),
      employerOrWorkerName: sanitizeText(employerOrWorkerName),
      summary: sanitizeText(summary),
      requirements:
        requirements.length > 0 ? requirements : ['التزام بالمواعيد والعمل الجماعي'],
      postedAt: new Date().toISOString(),
      verified: false,
      featured: false,
    };

    onPublish(newItem);
    setTitle('');
    setRoleBand('');
    setDistrict('');
    setEmployerOrWorkerName('');
    setSummary('');
    setRequirementsRaw('');
    setErrors({});
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="نشر فرصة عمل أو طلب توظيف"
      subtitle="سيظهر الإعلان فوراً في لوحة الفرص ويدعم البحث والفلترة المتقدمة"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setIntent('hiring')}
            className={`calm-transition rounded-xl border py-2.5 text-xs font-semibold ${
              intent === 'hiring'
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-subtle bg-elevated text-ink-secondary'
            }`}
          >
            صاحب عمل يطلب عمالاً
          </button>
          <button
            type="button"
            onClick={() => setIntent('seeking_work')}
            className={`calm-transition rounded-xl border py-2.5 text-xs font-semibold ${
              intent === 'seeking_work'
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-subtle bg-elevated text-ink-secondary'
            }`}
          >
            عامل يبحث عن فرصة
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              عنوان الإعلان *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مطلوب خباز صمون حجري لفرن في الكرادة"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              البند / التخصص الوظيفي *
            </label>
            <input
              type="text"
              value={roleBand}
              onChange={(e) => setRoleBand(e.target.value)}
              placeholder="مثال: أسطى فرن (بند التشغيل الصباحي)"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.roleBand && <p className="mt-1 text-xs text-rose-500">{errors.roleBand}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              القطاع *
            </label>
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
              نظام الشفت *
            </label>
            <select
              value={shiftType}
              onChange={(e) => setShiftType(e.target.value as ShiftType)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              <option value="single_shift">شفت واحد</option>
              <option value="double_shift">شفتين</option>
              <option value="flexible">دوام مرن</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              تفاصيل ساعات العمل *
            </label>
            <input
              type="text"
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.shiftHours && <p className="mt-1 text-xs text-rose-500">{errors.shiftHours}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              الحد الأدنى للراتب *
            </label>
            <input
              type="number"
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.salaryMin && <p className="mt-1 text-xs text-rose-500">{errors.salaryMin}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                الحد الأعلى
              </label>
              <input
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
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
                <option value="SAR">SAR</option>
                <option value="AED">AED</option>
                <option value="JOD">JOD</option>
                <option value="EGP">EGP</option>
                <option value="USD">USD</option>
              </select>
            </div>
            {errors.salaryMax && (
              <p className="col-span-3 text-xs text-rose-500">{errors.salaryMax}</p>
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
              الحي / المنطقة *
            </label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="مثال: الكرادة – شارع 62"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.district && <p className="mt-1 text-xs text-rose-500">{errors.district}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              اسم المنشأة أو مقدم الطلب *
            </label>
            <input
              type="text"
              value={employerOrWorkerName}
              onChange={(e) => setEmployerOrWorkerName(e.target.value)}
              placeholder="مثال: أفران النخبة الحديثة"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.employerOrWorkerName && (
              <p className="mt-1 text-xs text-rose-500">{errors.employerOrWorkerName}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              وصف الفرصة أو الخبرة *
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="اذكر تفاصيل العمل، بيئة المكان، المزايا مثل السكن أو الوجبات..."
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
            {errors.summary && <p className="mt-1 text-xs text-rose-500">{errors.summary}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              الشروط (سطر لكل شرط — اختياري)
            </label>
            <textarea
              rows={2}
              value={requirementsRaw}
              onChange={(e) => setRequirementsRaw(e.target.value)}
              placeholder="خبرة لا تقل عن سنتين&#10;الالتزام بالنظافة والسلامة"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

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
            className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            نشر الإعلان الآن
          </button>
        </div>
      </form>
    </Modal>
  );
}
