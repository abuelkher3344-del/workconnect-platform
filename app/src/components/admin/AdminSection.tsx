import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Briefcase,
  CheckCircle2,
  CreditCard,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Send,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../services/apiClient';
import { formatMoney } from '../../services/formatters';
import type { CurrencyCode, TelegramSendResult } from '../../types';
import { Badge } from '../ui/Badge';
import { StatStrip } from '../ui/StatStrip';

interface AdminStats {
  usersTotal: number;
  workersTotal: number;
  employersTotal: number;
  opportunitiesTotal: number;
  projectsTotal: number;
  pendingSubscriptions: number;
  activeSubscriptions: number;
}

interface AdminUserRow {
  id: string;
  serialNumber: number;
  serialLabel: string;
  role: 'worker' | 'employer' | 'admin';
  status: 'active' | 'pending' | 'suspended';
  fullName: string;
  phone: string;
  nationalId: string;
  governorate: string;
  residenceAddress: string;
  sectorFocus: string;
  createdAt: string;
}

interface AdminSubscriptionRow {
  id: string;
  userId: string;
  userSerial: number;
  userName: string;
  userPhone: string;
  userRole: string;
  planId: string;
  countryCode: string;
  currency: CurrencyCode;
  amount: number;
  providerCode: string;
  paymentReference: string;
  status: 'active' | 'pending_review' | 'expired' | 'grace_period' | 'rejected';
  renewsAt: string | null;
  adminNote: string | null;
  createdAt: string;
}

interface AdminOpportunityRow {
  id: string;
  ref_code: string;
  title: string;
  role_band: string;
  governorate: string;
  status: 'active' | 'paused' | 'rejected';
  verified: number;
  owner_serial: number;
  owner_name: string;
}

interface AdminProjectRow {
  id: string;
  ref_code: string;
  title: string;
  asking_price: number;
  currency: CurrencyCode;
  governorate: string;
  moderation_status: 'active' | 'paused' | 'rejected';
  owner_serial: number;
  owner_user_name: string;
}

interface TelegramLogRow {
  id: string;
  event_type: string;
  message_preview: string;
  delivery_status: 'sent' | 'dry_run' | 'failed';
  error_detail: string | null;
  created_at: string;
}

export function AdminSection({ onListingsUpdated }: { onListingsUpdated: () => void }) {
  const [tab, setTab] = useState<'users' | 'subscriptions' | 'listings' | 'telegram'>('users');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscriptionRow[]>([]);
  const [opps, setOpps] = useState<AdminOpportunityRow[]>([]);
  const [projects, setProjects] = useState<AdminProjectRow[]>([]);
  const [logs, setLogs] = useState<TelegramLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, usrRes, subRes, lstRes, tgRes] = await Promise.all([
        apiRequest<{ stats: AdminStats }>('/admin/overview'),
        apiRequest<{ users: AdminUserRow[] }>('/admin/users'),
        apiRequest<{ subscriptions: AdminSubscriptionRow[] }>('/admin/subscriptions'),
        apiRequest<{ opportunities: AdminOpportunityRow[]; projects: AdminProjectRow[] }>(
          '/admin/listings'
        ),
        apiRequest<{ logs: TelegramLogRow[] }>('/admin/telegram-logs'),
      ]);
      setStats(ovRes.stats);
      setUsers(usrRes.users);
      setSubscriptions(subRes.subscriptions);
      setOpps(lstRes.opportunities);
      setProjects(lstRes.projects);
      setLogs(tgRes.logs);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'تعذر تحميل بيانات الإدارة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUserStatus = async (userId: string, status: 'active' | 'suspended') => {
    await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: { status },
    });
    setActionMsg(status === 'active' ? 'تم تفعيل الحساب.' : 'تم إيقاف الحساب بنجاح.');
    await loadAll();
  };

  const handleReviewSubscription = async (
    subId: string,
    status: 'active' | 'grace_period' | 'rejected'
  ) => {
    const adminNote =
      status === 'active'
        ? 'تم التحقق والاعتماد من الإدارة لمدة 30 يوماً'
        : status === 'grace_period'
          ? 'تم منح فترة سماح 3 أيام'
          : 'لم يتم تأكيد مرجع الدفع';

    await apiRequest(`/admin/subscriptions/${subId}/review`, {
      method: 'PATCH',
      body: { status, adminNote },
    });
    setActionMsg('تم تحديث حالة الاشتراك.');
    await loadAll();
  };

  const handleModerateOpp = async (
    id: string,
    payload: { status?: 'active' | 'paused'; verified?: boolean }
  ) => {
    await apiRequest(`/admin/opportunities/${id}/moderate`, {
      method: 'PATCH',
      body: payload,
    });
    await loadAll();
    onListingsUpdated();
  };

  const handleModerateProject = async (id: string, moderationStatus: 'active' | 'paused') => {
    await apiRequest(`/admin/projects/${id}/moderate`, {
      method: 'PATCH',
      body: { moderationStatus },
    });
    await loadAll();
    onListingsUpdated();
  };

  const handleTelegramTest = async () => {
    const res = await apiRequest<{ telegramNotification: TelegramSendResult }>(
      '/admin/telegram-test',
      { method: 'POST' }
    );
    setActionMsg(res.telegramNotification.statusDetail);
    await loadAll();
  };

  const statItems = [
    {
      label: 'إجمالي المستخدمين',
      value: stats?.usersTotal ?? 0,
      hint: `${stats?.workersTotal ?? 0} عامل • ${stats?.employersTotal ?? 0} صاحب عمل`,
      icon: <Users className="h-5 w-5" />,
    },
    {
      label: 'طلبات اشتراك للمراجعة',
      value: stats?.pendingSubscriptions ?? 0,
      hint: `${stats?.activeSubscriptions ?? 0} اشتراك نشط حالياً`,
      icon: <CreditCard className="h-5 w-5" />,
    },
    {
      label: 'الفرص والوظائف',
      value: stats?.opportunitiesTotal ?? 0,
      hint: 'شامل النشط والموقوف',
      icon: <Briefcase className="h-5 w-5" />,
    },
    {
      label: 'المشاريع المعروضة',
      value: stats?.projectsTotal ?? 0,
      hint: 'منشآت وأفران ومطاعم',
      icon: <Shield className="h-5 w-5" />,
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            صلاحيات الإدارة العليا (Admin RBAC)
          </span>
          <h1 className="mt-2 text-xl font-bold text-ink-primary sm:text-2xl">
            لوحة التحكم ومراجعة الحسابات والاشتراكات
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            اعتماد أو إيقاف الحسابات، التحقق من مدفوعات الاشتراكات، ومراجعة سجل إشعارات تليجرام.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-subtle bg-elevated px-4 py-2 text-xs font-semibold text-ink-primary hover:border-strong"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث البيانات</span>
        </button>
      </div>

      <StatStrip items={statItems} />

      {actionMsg && (
        <div className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-2.5 text-xs font-medium text-accent">
          {actionMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'users', label: `المستخدمون (${users.length})` },
            { id: 'subscriptions', label: `الاشتراكات (${subscriptions.length})` },
            { id: 'listings', label: `الإعلانات والمشاريع (${opps.length + projects.length})` },
            { id: 'telegram', label: `سجل تليجرام (${logs.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`calm-transition rounded-xl border px-4 py-2 text-xs font-semibold ${
              tab === t.id
                ? 'border-accent bg-accent text-white'
                : 'border-subtle bg-surface text-ink-secondary hover:border-strong'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Users */}
      {tab === 'users' && (
        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-center"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num-tabular font-bold text-accent">{u.serialLabel}</span>
                  <span className="text-sm font-bold text-ink-primary">{u.fullName}</span>
                  <Badge tone={u.role === 'admin' ? 'warm' : u.role === 'employer' ? 'accent' : 'neutral'}>
                    {u.role === 'admin' ? 'إدارة' : u.role === 'employer' ? 'صاحب عمل' : 'عامل'}
                  </Badge>
                  <Badge tone={u.status === 'active' ? 'success' : 'warm'}>
                    {u.status === 'active' ? 'نشط' : u.status === 'suspended' ? 'موقوف' : 'قيد المراجعة'}
                  </Badge>
                </div>
                <p className="text-ink-secondary">
                  هاتف: <span className="num-tabular font-semibold">{u.phone}</span> • الهوية:{' '}
                  <span className="num-tabular font-semibold">{u.nationalId}</span> • السكن:{' '}
                  {u.governorate} — {u.residenceAddress}
                </p>
              </div>

              {u.role !== 'admin' && (
                <div className="flex shrink-0 items-center gap-2">
                  {u.status !== 'active' ? (
                    <button
                      type="button"
                      onClick={() => void handleUserStatus(u.id, 'active')}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>تفعيل</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleUserStatus(u.id, 'suspended')}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>إيقاف الحساب</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Subscriptions */}
      {tab === 'subscriptions' && (
        <div className="space-y-3">
          {subscriptions.length === 0 ? (
            <p className="rounded-2xl border border-subtle bg-surface p-6 text-center text-xs text-ink-muted">
              لا توجد طلبات اشتراك مسجلة حتى الآن.
            </p>
          ) : (
            subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-subtle bg-surface p-4 shadow-card sm:flex-row sm:items-center"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-ink-primary">
                      {sub.userName} (المستخدم #{sub.userSerial})
                    </span>
                    <Badge
                      tone={
                        sub.status === 'active'
                          ? 'success'
                          : sub.status === 'pending_review'
                            ? 'accent'
                            : 'warm'
                      }
                    >
                      {sub.status}
                    </Badge>
                  </div>
                  <p className="text-ink-secondary">
                    الباقة: <strong>{sub.planId}</strong> • المبلغ:{' '}
                    <span className="num-tabular font-bold">
                      {formatMoney(sub.amount, sub.currency)}
                    </span>{' '}
                    • الوسيلة: {sub.providerCode} • المرجع:{' '}
                    <span className="num-tabular font-semibold">{sub.paymentReference}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleReviewSubscription(sub.id, 'active')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>تفعيل 30 يوم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewSubscription(sub.id, 'grace_period')}
                    className="rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs font-semibold text-ink-primary"
                  >
                    فترة سماح
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewSubscription(sub.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Listings */}
      {tab === 'listings' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5 rounded-2xl border border-subtle bg-surface p-4 shadow-card">
            <h3 className="text-sm font-bold text-ink-primary">الفرص والوظائف ({opps.length})</h3>
            {opps.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-subtle bg-elevated/50 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-primary">{o.title}</p>
                  <p className="text-[11px] text-ink-muted">
                    {o.ref_code} • المستخدم #{o.owner_serial} •{' '}
                    {o.status === 'active' ? 'نشط' : 'موقوف'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleModerateOpp(o.id, { verified: !o.verified })}
                    className={`rounded-lg border p-1.5 ${
                      o.verified
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-subtle bg-surface text-ink-muted'
                    }`}
                    title="توثيق الإعلان"
                  >
                    <BadgeCheck className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleModerateOpp(o.id, {
                        status: o.status === 'active' ? 'paused' : 'active',
                      })
                    }
                    className="rounded-lg border border-subtle bg-surface p-1.5 text-ink-secondary hover:text-accent"
                    title={o.status === 'active' ? 'إيقاف' : 'تفعيل'}
                  >
                    {o.status === 'active' ? (
                      <PauseCircle className="h-4 w-4" />
                    ) : (
                      <PlayCircle className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 rounded-2xl border border-subtle bg-surface p-4 shadow-card">
            <h3 className="text-sm font-bold text-ink-primary">
              المشاريع المعروضة ({projects.length})
            </h3>
            {projects.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-subtle bg-elevated/50 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-primary">{p.title}</p>
                  <p className="text-[11px] text-ink-muted">
                    {p.ref_code} • {formatMoney(p.asking_price, p.currency)} •{' '}
                    {p.moderation_status === 'active' ? 'نشط' : 'موقوف'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleModerateProject(
                      p.id,
                      p.moderation_status === 'active' ? 'paused' : 'active'
                    )
                  }
                  className="rounded-lg border border-subtle bg-surface p-1.5 text-ink-secondary hover:text-accent"
                  title={p.moderation_status === 'active' ? 'إيقاف' : 'تفعيل'}
                >
                  {p.moderation_status === 'active' ? (
                    <PauseCircle className="h-4 w-4" />
                  ) : (
                    <PlayCircle className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Telegram Logs */}
      {tab === 'telegram' && (
        <div className="space-y-3 rounded-2xl border border-subtle bg-surface p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink-primary">سجل إشعارات بوت تليجرام الإدارة</h3>
              <p className="text-xs text-ink-muted">
                يعرض حالة الإرسال الفعلية (`sent` / `dry_run` / `failed`) دون كشف التوكن.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleTelegramTest()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <Send className="h-3.5 w-3.5" />
              <span>إرسال رسالة اختبار</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {logs.length === 0 ? (
              <p className="text-xs text-ink-muted">لا توجد سجلات إشعارات بعد.</p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-subtle bg-elevated/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink-primary">{log.event_type}</span>
                    <Badge
                      tone={
                        log.delivery_status === 'sent'
                          ? 'success'
                          : log.delivery_status === 'dry_run'
                            ? 'accent'
                            : 'warm'
                      }
                    >
                      {log.delivery_status}
                    </Badge>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-[11px] leading-5 text-ink-secondary">
                    {log.message_preview}
                  </pre>
                  {log.error_detail && (
                    <p className="mt-1 text-[11px] text-ink-muted">{log.error_detail}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
