import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';
import { encryptField, hashLookupValue, hashPassword } from '../security/crypto.js';

export function seedDatabase(db: DatabaseSync): void {
  const userCountRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as {
    count: number;
  };
  const now = new Date().toISOString();

  let employerId = 'usr-seed-employer';
  let workerId = 'usr-seed-worker';

  if (Number(userCountRow.count) === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (
        id, serial_number, role, status, full_name, phone,
        national_id_hash, national_id_encrypted, governorate,
        residence_address_encrypted, sector_focus, password_hash,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'usr-seed-admin',
      1,
      'admin',
      'active',
      env.adminFullName,
      env.adminPhone,
      hashLookupValue('199000000001'),
      encryptField('199000000001'),
      'بغداد',
      encryptField('مقر الإدارة المركزي — الكرادة'),
      'companies',
      hashPassword(env.adminPassword),
      now,
      now
    );

    insertUser.run(
      employerId,
      2,
      'employer',
      'active',
      'كريم جاسم محمد العبودي',
      '07701111111',
      hashLookupValue('198811112222'),
      encryptField('198811112222'),
      'بغداد',
      encryptField('الكرادة – ساحة كهرمانة'),
      'samoon_ovens',
      hashPassword('Employer123'),
      now,
      now
    );

    insertUser.run(
      workerId,
      3,
      'worker',
      'active',
      'حسن كريم علي العامري',
      '07702222222',
      hashLookupValue('199433334444'),
      encryptField('199433334444'),
      'بغداد',
      encryptField('زيونة – شارع الربيعي'),
      'bakeries',
      hashPassword('Worker123'),
      now,
      now
    );

    // Seed an active employer subscription for demo verification
    const renewsAt = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString();
    const graceUntil = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO subscriptions (
        id, user_id, plan_id, country_code, currency, amount, provider_code,
        payment_method_id, payment_reference, status, started_at, renews_at,
        grace_until, verified_by_admin_id, admin_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'sub-seed-employer',
      employerId,
      'employer_pro',
      'IQ',
      'IQD',
      35000,
      'superqi_iq',
      null,
      'SQ-2026-SEED-01',
      'active',
      now,
      renewsAt,
      graceUntil,
      'usr-seed-admin',
      'اشتراك مفعّل مسبقاً لحساب صاحب العمل التجريبي',
      now,
      now
    );
  } else {
    const existingEmployer = db
      .prepare("SELECT id FROM users WHERE role = 'employer' ORDER BY serial_number ASC LIMIT 1")
      .get() as { id: string } | undefined;
    const existingWorker = db
      .prepare("SELECT id FROM users WHERE role = 'worker' ORDER BY serial_number ASC LIMIT 1")
      .get() as { id: string } | undefined;
    if (existingEmployer) employerId = existingEmployer.id;
    if (existingWorker) workerId = existingWorker.id;
  }

  const oppCountRow = db.prepare('SELECT COUNT(*) AS count FROM opportunities').get() as {
    count: number;
  };

  if (Number(oppCountRow.count) === 0) {
    const insertOpp = db.prepare(`
      INSERT INTO opportunities (
        id, ref_code, owner_user_id, title, role_band, sector, intent,
        shift_type, shift_hours, salary_min, salary_max, currency,
        governorate, district, employer_or_worker_name, summary,
        requirements_json, status, verified, featured, posted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)
    `);

    const seedOpps = [
      {
        id: 'opp-1001',
        refCode: 'WC-JOB-1001',
        owner: employerId,
        title: 'مطلوب أسطى فرن صمون حجري ورامي (خباز / شلاع)',
        roleBand: 'خباز وشلاع صمون حجري (بند التشغيل الصباحي)',
        sector: 'samoon_ovens',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '5:00 صباحاً – 1:00 ظهراً (8 ساعات)',
        salaryMin: 950000,
        salaryMax: 1200000,
        currency: 'IQD',
        governorate: 'بغداد',
        district: 'الكرادة – ساحة كهرمانة',
        name: 'أفران النور الحديثة',
        summary:
          'فرن صمون حديث بـ 3 خطوط إنتاج يبحث عن خباز وشلاع متمرس في ضبط الحرارة والرمي لإدارة الوردية الصباحية بثبات.',
        reqs: ['خبرة لا تقل عن 3 سنوات في الصمون الحجري', 'التزام تام بمواعيد الفجر', 'نظافة وسلامة غذائية'],
        verified: 1,
        featured: 1,
        postedAt: '2026-12-15T09:30:00Z',
      },
      {
        id: 'opp-1002',
        refCode: 'WC-JOB-1002',
        owner: employerId,
        title: 'مطلوب عجان ووكيل فرن صمون متكامل (شفتين)',
        roleBand: 'عجان ووكيل تشغيل (بند العجين والتجهيز)',
        sector: 'samoon_ovens',
        intent: 'hiring',
        shiftType: 'double_shift',
        shiftHours: 'صباحي + مسائي (12 ساعة مع استراحة وسكن)',
        salaryMin: 1250000,
        salaryMax: 1450000,
        currency: 'IQD',
        governorate: 'بغداد',
        district: 'المنصور – الداوودي',
        name: 'مجمع أفران البركة',
        summary:
          'عمل متكامل بعجانات أوتوماتيكية حديثة مع الحاجة لعجان ووكيل لإدارة الشفتين وتوفير وجبتي طعام وسكن.',
        reqs: ['إجادة التعامل مع العجانات الصناعية', 'تحمل ضغط العمل في أوقات الذروة', 'الالتزام بالزي الموحد'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-15T07:15:00Z',
      },
      {
        id: 'opp-1003',
        refCode: 'WC-JOB-1003',
        owner: employerId,
        title: 'مطلوب بادو ومساعد خباز لفرن معجنات وصمون',
        roleBand: 'بادو ومساعد إنتاج (بند التشكيل والشنق)',
        sector: 'bakeries',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '6:00 صباحاً – 2:00 ظهراً',
        salaryMin: 750000,
        salaryMax: 900000,
        currency: 'IQD',
        governorate: 'النجف',
        district: 'حي الأمير',
        name: 'مخابز وأفران السنبلة',
        summary:
          'مطلوب بادو سريع ومنظم في تقطيع وشنق العجين وتجهيز الصواني للفرن في بيئة عمل نظيفة ومنظمة.',
        reqs: ['سرعة ودقة في وزن وتقطيع العجين', 'التعاون مع الخباز والعجان', 'التفرغ للدوام الصباحي'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-14T19:00:00Z',
      },
      {
        id: 'opp-1004',
        refCode: 'WC-JOB-1004',
        owner: employerId,
        title: 'شيف مشويات وتتبيل لحوم لمطعم عائلي',
        roleBand: 'شيف مشويات رئيسي (بند المطبخ الساخن)',
        sector: 'restaurants',
        intent: 'hiring',
        shiftType: 'double_shift',
        shiftHours: '11:00 صباحاً – 11:00 ليلاً (شفتين مع استراحة)',
        salaryMin: 1500000,
        salaryMax: 1850000,
        currency: 'IQD',
        governorate: 'أربيل',
        district: 'عينكاوة – الشارع التجاري',
        name: 'مطعم ومشويات دجلة الذهبي',
        summary:
          'نبحث عن شيف مشويات متمكن في الكباب والتكة والشاورما مع إدارة مساعدين وتنسيق طلبات الصالة والتوصيل.',
        reqs: ['خبرة موثقة في مطاعم كبرى', 'مهارة عالية في التتبيل وتقليل الهدر', 'شهادة صحية سارية'],
        verified: 1,
        featured: 1,
        postedAt: '2026-12-14T16:20:00Z',
      },
      {
        id: 'opp-1005',
        refCode: 'WC-JOB-1005',
        owner: employerId,
        title: 'موظف استقبال فندقي وخدمة نزلاء (شفت مسائي)',
        roleBand: 'موظف استقبال أمامي Front Desk (بند الاستقبال)',
        sector: 'hotels',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '3:00 عصراً – 11:00 ليلاً (8 ساعات)',
        salaryMin: 850000,
        salaryMax: 1050000,
        currency: 'IQD',
        governorate: 'البصرة',
        district: 'العشار – الكورنيش',
        name: 'فندق المرسى الدولي',
        summary:
          'فرصة مهنية مستقرة في فندق 4 نجوم لاستقبال النزلاء وإدارة الحجوزات عبر نظام الحاسوب.',
        reqs: ['لباقة عالية ومظهر مهني', 'إلمام ببرامج الحجوزات واللغة الإنجليزية', 'تفرغ للدوام المسائي'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-14T12:00:00Z',
      },
      {
        id: 'opp-1006',
        refCode: 'WC-JOB-1006',
        owner: workerId,
        title: 'خباز معجنات وفطائر شرقية وغربية متاح للعمل',
        roleBand: 'خباز معجنات وكرواسون (بند المخبوزات الفاخرة)',
        sector: 'bakeries',
        intent: 'seeking_work',
        shiftType: 'single_shift',
        shiftHours: 'شفت صباحي أو مسائي (8 ساعات)',
        salaryMin: 950000,
        salaryMax: 1200000,
        currency: 'IQD',
        governorate: 'بغداد',
        district: 'زيونة – شارع الربيعي',
        name: 'حسن كريم علي العامري',
        summary:
          'خباز بخبرة 7 سنوات في الكرواسون، الدنش، المناقيش، والخبز الفرنسي، أبحث عن عمل مستقر في مخبز راقٍ أو فندق.',
        reqs: ['خبرة 7 سنوات موثقة', 'إدارة فرن دوار وكونفكشن', 'جاهزية فورية للمباشرة'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-13T18:40:00Z',
      },
      {
        id: 'opp-1007',
        refCode: 'WC-JOB-1007',
        owner: employerId,
        title: 'محاسب مبيعات وجرد مخزني لشركة توزيع غذائي',
        roleBand: 'محاسب مبيعات ومخازن (بند الإدارة المالية)',
        sector: 'companies',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '8:30 صباحاً – 4:30 عصراً (السبت – الخميس)',
        salaryMin: 1100000,
        salaryMax: 1350000,
        currency: 'IQD',
        governorate: 'بغداد',
        district: 'الجادرية',
        name: 'شركة المدار للتجارة والتجهيز',
        summary:
          'إدارة فواتير المبيعات اليومية، مطابقة الصندوق، وجرد مستودعات المواد الغذائية باستخدام النظام المحاسبي للشركة.',
        reqs: ['شهادة دبلوم أو بكالوريوس محاسبة', 'إتقان Excel وبرامج الفواتير', 'سكن قريب من مركز المدينة'],
        verified: 1,
        featured: 1,
        postedAt: '2026-12-13T14:10:00Z',
      },
      {
        id: 'opp-1008',
        refCode: 'WC-JOB-1008',
        owner: employerId,
        title: 'باريستا وصانع قهوة مختصة ومشروبات باردة',
        roleBand: 'باريستا أول (بند المشروبات والضيافة)',
        sector: 'cafes',
        intent: 'hiring',
        shiftType: 'single_shift',
        shiftHours: '4:00 عصراً – 12:00 منتصف الليل',
        salaryMin: 3800,
        salaryMax: 4600,
        currency: 'SAR',
        governorate: 'الرياض',
        district: 'حي الملقا',
        name: 'مقهى سكون للقهوة المختصة',
        summary:
          'بيئة عمل هادئة ومنظمة تتطلب إتقان الإسبريسو، اللاتيه آرت، ومعايرة المطحنة والحفاظ على جودة التقديم.',
        reqs: ['خبرة سنة على الأقل في القهوة المختصة', 'التعامل الراقي مع الزبائن', 'الدقة في النظافة'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-12T15:00:00Z',
      },
      {
        id: 'opp-1009',
        refCode: 'WC-JOB-1009',
        owner: workerId,
        title: 'شلاع وعجان أفران صمون بخبرة 6 سنوات جاهز للمباشرة',
        roleBand: 'شلاع وعجان صمون (بند التشغيل والورديات)',
        sector: 'samoon_ovens',
        intent: 'seeking_work',
        shiftType: 'double_shift',
        shiftHours: 'مستعد للعمل شفت واحد أو شفتين',
        salaryMin: 1100000,
        salaryMax: 1350000,
        currency: 'IQD',
        governorate: 'كربلاء',
        district: 'حي الحسين',
        name: 'مصطفى جبار السعدي',
        summary:
          'خبرة 6 سنوات كشلاع وعجان في أفران الصمون الحجري والآلي مع القدرة على العمل في بغداد أو كربلاء.',
        reqs: ['سرعة في الشلع وتنظيم الحرارة', 'أمانة وانضباط', 'جاهز للبدء فوراً'],
        verified: 1,
        featured: 0,
        postedAt: '2026-12-12T10:30:00Z',
      },
      {
        id: 'opp-1010',
        refCode: 'WC-JOB-1010',
        owner: employerId,
        title: 'مدير فرع مخبز وحلويات (إشراف شفتين)',
        roleBand: 'وكيل ومدير فرع مخبز (بند الإدارة والتشغيل)',
        sector: 'bakeries',
        intent: 'hiring',
        shiftType: 'double_shift',
        shiftHours: 'إشراف شفتين بالتنسيق مع المالك',
        salaryMin: 1600000,
        salaryMax: 2100000,
        currency: 'IQD',
        governorate: 'نينوى',
        district: 'الموصل – المجموعة الثقافية',
        name: 'مخابز وحلويات الواحة',
        summary:
          'قيادة فريق من 14 عاملاً، متابعة جودة الإنتاج، جدولة المواد الأولية، ومراقبة المبيعات اليومية.',
        reqs: ['خبرة إدارية في المخابز أو المطاعم', 'مهارة قيادة الفريق وضبط التكاليف', 'تفرغ كامل'],
        verified: 1,
        featured: 1,
        postedAt: '2026-12-11T12:00:00Z',
      },
    ];

    for (const o of seedOpps) {
      insertOpp.run(
        o.id,
        o.refCode,
        o.owner,
        o.title,
        o.roleBand,
        o.sector,
        o.intent,
        o.shiftType,
        o.shiftHours,
        o.salaryMin,
        o.salaryMax,
        o.currency,
        o.governorate,
        o.district,
        o.name,
        o.summary,
        JSON.stringify(o.reqs),
        o.verified,
        o.featured,
        o.postedAt,
        now
      );
    }
  }

  const projectCountRow = db.prepare('SELECT COUNT(*) AS count FROM projects_for_sale').get() as {
    count: number;
  };

  if (Number(projectCountRow.count) === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects_for_sale (
        id, ref_code, owner_user_id, title, sector, asking_price, currency,
        monthly_revenue_estimate, governorate, district, area_sqm, staff_capacity,
        shift_operation, owner_name, summary, included_assets_json, listing_status,
        moderation_status, posted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `);

    const seedProjects = [
      {
        id: 'prj-201',
        refCode: 'WC-PRJ-201',
        title: 'فرن صمون حجري وآلي متكامل على شارع رئيسي حيوي',
        sector: 'samoon_ovens',
        askingPrice: 85000000,
        currency: 'IQD',
        rev: '11 – 14 مليون د.ع صافي شهرياً',
        gov: 'بغداد',
        dist: 'الكرادة داخل',
        area: 165,
        staff: 7,
        shift: 'double_shift',
        ownerName: 'مؤسسة الفجر للمشاريع',
        summary:
          'فرن عامل وشغال بكامل طاقته منذ 4 سنوات بقاعدة زبائن ثابتة وعقود تجهيز مطاعم، مع إيجار سنوي مستقر.',
        assets: ['بيتان نار حجري بحالة ممتازة', 'عجانتان 100 كغم', 'مولدة صامتة 45 KVA', 'منظومة كاميرات وكاشير'],
        status: 'negotiable',
        postedAt: '2026-12-15T08:00:00Z',
      },
      {
        id: 'prj-202',
        refCode: 'WC-PRJ-202',
        title: 'مطعم ومشويات مجهز بالكامل مع صالة عوائل وتراسات',
        sector: 'restaurants',
        askingPrice: 145000000,
        currency: 'IQD',
        rev: '18 – 24 مليون د.ع صافي شهرياً',
        gov: 'أربيل',
        dist: 'شارع 100 – قرب إمباير',
        area: 320,
        staff: 14,
        shift: 'double_shift',
        ownerName: 'شركة الضيافة المتحدة',
        summary:
          'مطعم بتصميم حديث ومطبخ ستانلس ستيل بالكامل، يتسع لـ 95 شخصاً مع نظام تهوية مركزي ورخصة سياحية نافذة.',
        assets: ['منقل مشويات إيطالي 4 أمتار', 'غرفة تبريد وتجميد', '30 طاولة وكنب جلدي', 'نظام نقاط بيع وشاشات مطبخ'],
        status: 'available',
        postedAt: '2026-12-14T14:00:00Z',
      },
      {
        id: 'prj-203',
        refCode: 'WC-PRJ-203',
        title: 'مخبز معجنات وحلويات فرنسية بتجهيز أوروبي حديث',
        sector: 'bakeries',
        askingPrice: 92000000,
        currency: 'IQD',
        rev: '9 – 12 مليون د.ع صافي شهرياً',
        gov: 'بغداد',
        dist: 'المنصور – شارع 14 رمضان',
        area: 140,
        staff: 6,
        shift: 'single_shift',
        ownerName: 'حيدر عبد الله الربيعي',
        summary:
          'موقع تجاري ممتاز مع واجهة زجاجية واسعة، مناسب للعلامات التجارية أو التوسع في المعجنات والخبز الصحي.',
        assets: ['فرن كونفكشن إيطالي 10 صواني', 'فرادة عجين كرواسون', 'واجهات عرض مبردة', 'مخزن مواد أولية'],
        status: 'negotiable',
        postedAt: '2026-12-13T17:30:00Z',
      },
      {
        id: 'prj-204',
        refCode: 'WC-PRJ-204',
        title: 'فندق بوتيك 28 غرفة مؤثث بالكامل مع قاعة اجتماعات',
        sector: 'hotels',
        askingPrice: 480000,
        currency: 'USD',
        rev: '18 – 22 ألف دولار شهرياً',
        gov: 'كربلاء',
        dist: 'المركز – قرب المجمعات التجارية',
        area: 950,
        staff: 18,
        shift: 'double_shift',
        ownerName: 'مجموعة المدار الفندقية',
        summary:
          'تضمين أو بيع تجهيزات وتشغيل كامل لفندق بوتيك بتصنيف ممتاز ونسبة إشغال مرتفعة طوال العام.',
        assets: ['28 غرفة وجناحاً مفروشة بالكامل', 'مطبخ فندقي ومطعم إفطار', 'منظومة مصعد ومولدات', 'برنامج إدارة حجوزات'],
        status: 'negotiable',
        postedAt: '2026-12-11T09:00:00Z',
      },
    ];

    for (const p of seedProjects) {
      insertProject.run(
        p.id,
        p.refCode,
        employerId,
        p.title,
        p.sector,
        p.askingPrice,
        p.currency,
        p.rev,
        p.gov,
        p.dist,
        p.area,
        p.staff,
        p.shift,
        p.ownerName,
        p.summary,
        JSON.stringify(p.assets),
        p.status,
        p.postedAt,
        now
      );
    }
  }

  // Ensure crypto import is used cleanly even if counts are non-zero
  void crypto.randomUUID;
}
