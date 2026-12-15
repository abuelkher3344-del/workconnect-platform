import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
process.env.NODE_ENV = 'test';
import { buildServerApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { computeEffectiveStatus } from '../src/services/subscriptionService.js';

async function run(): Promise<void> {
  const { app, db } = buildServerApp({ dbPath: ':memory:' });
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}/api`;

  async function api(
    path: string,
    opts?: { method?: string; body?: unknown; token?: string; extraHeaders?: Record<string, string> }
  ): Promise<{ status: number; data: Record<string, unknown>; headers: Headers }> {
    const headers: Record<string, string> = { ...(opts?.extraHeaders ?? {}) };
    if (opts?.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts?.token) headers.Authorization = `Bearer ${opts.token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts?.method ?? 'GET',
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const data = (await res.json()) as Record<string, unknown>;
    return { status: res.status, data, headers: res.headers };
  }

  try {
    // 1. Health, security headers & public feed privacy check
    const health = await api('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');

    const publicOpps = await api('/opportunities');
    assert.equal(publicOpps.status, 200);
    const oppList = publicOpps.data.items as Array<Record<string, unknown>>;
    assert.ok(oppList.length >= 10, 'Seeded opportunities should be returned');
    assert.equal(oppList[0].ownerUserId, undefined, 'Public opportunities must not expose ownerUserId');
    const serializedOpps = JSON.stringify(oppList);
    assert.ok(!serializedOpps.includes('password'), 'Public opportunities must not leak passwords');
    assert.ok(!serializedOpps.includes('198811112222'), 'Public feed must not leak nationalId');

    const publicProjects = await api('/projects');
    assert.equal(publicProjects.status, 200);
    const prjList = publicProjects.data.items as Array<Record<string, unknown>>;
    assert.ok(prjList.length >= 4);
    assert.equal(prjList[0].ownerUserId, undefined, 'Public projects must not expose ownerUserId');

    // 2. Register Worker (#4) & check sequential numbering + Telegram log
    const regWorker = await api('/auth/register', {
      method: 'POST',
      body: {
        role: 'worker',
        fullName: 'حسام عادل كريم الدليمي',
        phone: '07801112233',
        governorate: 'بغداد',
        residenceAddress: 'الدورة – شارع أبو طيارة',
        nationalId: '199755556666',
        sectorFocus: 'samoon_ovens',
        password: 'WorkerPass123',
      },
    });
    assert.equal(regWorker.status, 201);
    const workerUser = regWorker.data.user as Record<string, unknown>;
    const workerToken = String(regWorker.data.token);
    assert.equal(workerUser.serialNumber, 4);
    assert.equal(workerUser.serialLabel, 'المستخدم #4');
    assert.equal(regWorker.data.totalUsers, 4);

    // Check Telegram log recorded formatted message without password
    const tgLogs = db.prepare('SELECT * FROM telegram_logs').all() as Array<Record<string, unknown>>;
    assert.ok(tgLogs.length >= 1);
    const latestTg = String(tgLogs[tgLogs.length - 1].message_preview);
    assert.ok(latestTg.includes('المستخدم #4'));
    assert.ok(latestTg.includes('حسام عادل كريم الدليمي'));
    assert.ok(!latestTg.includes('WorkerPass123'));

    // 3. Duplicate phone & national ID must return 409
    const dupPhone = await api('/auth/register', {
      method: 'POST',
      body: {
        role: 'worker',
        fullName: 'شخص اخر تجريبي كامل',
        phone: '07801112233',
        governorate: 'بغداد',
        residenceAddress: 'الكرادة – حي الوحدة',
        nationalId: '199988887777',
        sectorFocus: 'bakeries',
        password: 'AnotherPass123',
      },
    });
    assert.equal(dupPhone.status, 409);

    const dupNationalId = await api('/auth/register', {
      method: 'POST',
      body: {
        role: 'employer',
        fullName: 'صاحب عمل مكرر الهوية',
        phone: '07809998877',
        governorate: 'بغداد',
        residenceAddress: 'المنصور – شارع الأميرات',
        nationalId: '199755556666',
        sectorFocus: 'bakeries',
        password: 'AnotherPass123',
      },
    });
    assert.equal(dupNationalId.status, 409);

    // 4. Register Employer (#5)
    const regEmployer = await api('/auth/register', {
      method: 'POST',
      body: {
        role: 'employer',
        fullName: 'طارق فاضل حسن السامرائي',
        phone: '07712223344',
        governorate: 'بغداد',
        residenceAddress: 'الأعظمية – شارع الضباط',
        nationalId: '198544445555',
        sectorFocus: 'samoon_ovens',
        password: 'EmployerPass123',
      },
    });
    assert.equal(regEmployer.status, 201);
    const empUser = regEmployer.data.user as Record<string, unknown>;
    const empToken = String(regEmployer.data.token);
    assert.equal(empUser.serialNumber, 5);

    // 5. Role boundaries: Worker cannot create Projects or access Admin
    const workerProjAttempt = await api('/projects', {
      method: 'POST',
      token: workerToken,
      body: {
        title: 'مشروع غير مسموح للعامل',
        sector: 'bakeries',
        askingPrice: 50000000,
        currency: 'IQD',
        monthlyRevenueEstimate: '5 مليون',
        governorate: 'بغداد',
        district: 'الكرادة',
        summary: 'محاولة اختبار صلاحيات العامل في قسم المشاريع.',
      },
    });
    assert.equal(workerProjAttempt.status, 403);

    const workerAdminAttempt = await api('/admin/users', { token: workerToken });
    assert.equal(workerAdminAttempt.status, 403);

    const empAdminAttempt = await api('/admin/users', { token: empToken });
    assert.equal(empAdminAttempt.status, 403);

    // 6. Employer creates job -> Worker applies -> Duplicate apply fails -> Employer reviews
    const newJob = await api('/opportunities', {
      method: 'POST',
      token: empToken,
      body: {
        title: 'مطلوب شلاع وخباز صمون حجري لفرن الأعظمية',
        roleBand: 'شلاع وخباز (بند الوردية الصباحية)',
        sector: 'samoon_ovens',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '5:00 ص – 1:00 م',
        salaryMin: 950000,
        salaryMax: 1150000,
        currency: 'IQD',
        governorate: 'بغداد',
        district: 'الأعظمية',
        employerOrWorkerName: 'أفران الأعظمية الحديثة',
        summary: 'فرن صمون حجري حديث يحتاج شلاع متمرس لوردية الصباح.',
      },
    });
    assert.equal(newJob.status, 201);
    const createdOppId = String((newJob.data.item as Record<string, unknown>).id);

    const applyRes = await api(`/opportunities/${createdOppId}/apply`, {
      method: 'POST',
      token: workerToken,
      body: { note: 'خبرة 6 سنوات وجاهز فوراً' },
    });
    assert.equal(applyRes.status, 201);

    const dupApply = await api(`/opportunities/${createdOppId}/apply`, {
      method: 'POST',
      token: workerToken,
      body: { note: 'تكرار' },
    });
    assert.equal(dupApply.status, 409);

    const receivedApps = await api('/applications/received', { token: empToken });
    assert.equal(receivedApps.status, 200);
    const recItems = receivedApps.data.items as Array<Record<string, unknown>>;
    assert.equal(recItems.length, 1);
    // Employer receives phone/name/governorate but NEVER worker's nationalId
    assert.equal(recItems[0].workerNationalId, undefined);
    assert.equal(recItems[0].workerName, 'حسام عادل كريم الدليمي');

    // 7. Employer links SuperQi payment method & submits subscription (MUST stay pending_review)
    const bindMethod = await api('/payments/methods', {
      method: 'POST',
      token: empToken,
      body: {
        countryCode: 'IQ',
        providerCode: 'superqi_iq',
        accountReference: '07712223344',
      },
    });
    assert.equal(bindMethod.status, 201);
    const boundMethodId = String((bindMethod.data.method as Record<string, unknown>).id);

    const subReq = await api('/subscriptions/request', {
      method: 'POST',
      token: empToken,
      body: {
        countryCode: 'IQ',
        planId: 'employer_pro',
        providerCode: 'superqi_iq',
        paymentMethodId: boundMethodId,
        paymentReference: 'SQ-998877',
        status: 'active', // Forged client status MUST be ignored by server!
      },
    });
    assert.equal(subReq.status, 201);
    const subObj = subReq.data.subscription as Record<string, unknown>;
    assert.equal(subObj.status, 'pending_review');
    assert.equal(subObj.amount, 35000);

    // Duplicate payment reference must be rejected (409)
    const dupSubRef = await api('/subscriptions/request', {
      method: 'POST',
      token: empToken,
      body: {
        countryCode: 'IQ',
        planId: 'projects_enterprise',
        providerCode: 'superqi_iq',
        paymentReference: 'SQ-998877',
      },
    });
    assert.equal(dupSubRef.status, 409);

    // Invalid webhook signature must be rejected (401)
    const badWebhook = await api('/payments/webhook/superqi_iq', {
      method: 'POST',
      body: { subscriptionId: subObj.id, eventStatus: 'paid' },
      extraHeaders: { 'x-payment-signature': 'deadbeef' },
    });
    assert.equal(badWebhook.status, 401);

    // Valid raw-body HMAC webhook activates another pending subscription
    const secondSub = await api('/subscriptions/request', {
      method: 'POST',
      token: workerToken,
      body: {
        countryCode: 'IQ',
        planId: 'worker_plus',
        providerCode: 'zaincash_iq',
        paymentReference: 'ZC-774411',
      },
    });
    assert.equal(secondSub.status, 201);
    const secondSubId = String((secondSub.data.subscription as Record<string, unknown>).id);
    const webhookPayload = JSON.stringify({ subscriptionId: secondSubId, eventStatus: 'paid' });
    const validSig = crypto
      .createHmac('sha256', env.paymentWebhookSecret)
      .update(webhookPayload)
      .digest('hex');
    const goodWebhook = await fetch(`${baseUrl}/payments/webhook/zaincash_iq`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': validSig,
      },
      body: webhookPayload,
    });
    assert.equal(goodWebhook.status, 200);
    const goodWebhookJson = (await goodWebhook.json()) as { subscription: Record<string, unknown> };
    assert.equal(goodWebhookJson.subscription.status, 'active');

    // 8. Admin logs in, reviews users (sees decrypted nationalId), activates subscription, and suspends user
    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { phone: env.adminPhone, password: env.adminPassword },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = String(adminLogin.data.token);

    const adminUsers = await api('/admin/users', { token: adminToken });
    assert.equal(adminUsers.status, 200);
    const adminUserList = adminUsers.data.users as Array<Record<string, unknown>>;
    const workerAdminView = adminUserList.find((u) => u.serialNumber === 4);
    assert.equal(workerAdminView?.nationalId, '199755556666');

    const activateSub = await api(`/admin/subscriptions/${String(subObj.id)}/review`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'active', adminNote: 'تم التحقق من حوالة سوبر كي' },
    });
    assert.equal(activateSub.status, 200);
    const activated = activateSub.data.subscription as Record<string, unknown>;
    assert.equal(activated.status, 'active');
    assert.ok(activated.renewsAt, 'Activated subscription must have renewsAt date');

    // Suspend worker -> subsequent request must return 403
    const suspendWorker = await api(`/admin/users/${String(workerUser.id)}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'suspended' },
    });
    assert.equal(suspendWorker.status, 200);

    const suspendedMe = await api('/auth/me', { token: workerToken });
    assert.equal(suspendedMe.status, 403);

    // 9. Subscription grace-period & expiration calculation unit assertions
    const now = Date.now();
    assert.equal(
      computeEffectiveStatus(
        {
          status: 'active',
          renews_at: new Date(now - 1000 * 60 * 60).toISOString(),
          grace_until: new Date(now + 1000 * 60 * 60 * 24).toISOString(),
        },
        now
      ),
      'grace_period'
    );
    assert.equal(
      computeEffectiveStatus(
        {
          status: 'active',
          renews_at: new Date(now - 1000 * 60 * 60 * 96).toISOString(),
          grace_until: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
        },
        now
      ),
      'expired'
    );

    console.log('ALL PHASE 2 E2E API TESTS PASSED SUCCESSFULLY');
  } finally {
    server.close();
    db.close();
  }
}

run().catch((err) => {
  console.error('API verification failed:', err);
  process.exit(1);
});
