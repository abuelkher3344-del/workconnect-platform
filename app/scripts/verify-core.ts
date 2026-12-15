import assert from 'node:assert/strict';
import { OPPORTUNITIES_SEED } from '../src/data/opportunities.seed.ts';
import { PROJECTS_SEED } from '../src/data/projects.seed.ts';
import {
  DEFAULT_OPPORTUNITY_FILTERS,
  DEFAULT_PROJECT_FILTERS,
  normalizeArabic,
  searchAndFilterOpportunities,
  searchAndFilterProjects,
} from '../src/services/searchEngine.ts';
import { buildAdminTelegramMessage } from '../src/services/telegramNotifier.ts';
import { validateRegistration } from '../src/services/validation.ts';

// 1. Arabic normalization tests
assert.equal(normalizeArabic('أَفْرَانُ الصَّمُونِ الحَجَرِيَّة'), 'افران الصمون الحجريه');
assert.equal(normalizeArabic('إدارة ١٢٣'), 'اداره 123');

// 2. Interconnected opportunity search & filter tests
const samoonDouble = searchAndFilterOpportunities(OPPORTUNITIES_SEED, {
  ...DEFAULT_OPPORTUNITY_FILTERS,
  query: 'أفران',
  shiftType: 'double_shift',
});
assert.ok(samoonDouble.length >= 1, 'Expected at least 1 double-shift samoon/bakery match');
assert.ok(samoonDouble.every((item) => item.shiftType === 'double_shift'));

const byRefCode = searchAndFilterOpportunities(OPPORTUNITIES_SEED, {
  ...DEFAULT_OPPORTUNITY_FILTERS,
  query: 'WC-JOB-1004',
});
assert.equal(byRefCode.length, 1);
assert.equal(byRefCode[0].refCode, 'WC-JOB-1004');

const emptyResult = searchAndFilterOpportunities(OPPORTUNITIES_SEED, {
  ...DEFAULT_OPPORTUNITY_FILTERS,
  query: 'كلمة_غير_موجودة_اطلاقا_xyz',
});
assert.equal(emptyResult.length, 0);

// 3. Projects search test
const baghdadProjects = searchAndFilterProjects(PROJECTS_SEED, {
  ...DEFAULT_PROJECT_FILTERS,
  governorate: 'بغداد',
});
assert.ok(baghdadProjects.length >= 2, 'Expected Baghdad projects in seed');

// 4. Registration validation tests
const invalidReg = validateRegistration({
  accountType: 'worker',
  fullName: 'أحمد علي',
  phone: '123',
  governorate: 'بغداد',
  residenceAddress: 'حي',
  nationalId: '123',
  sectorFocus: 'bakeries',
  password: 'abc',
  confirmPassword: 'xyz',
});
assert.equal(invalidReg.valid, false);
assert.ok(invalidReg.errors.fullName);
assert.ok(invalidReg.errors.phone);
assert.ok(invalidReg.errors.nationalId);
assert.ok(invalidReg.errors.password);
assert.ok(invalidReg.errors.confirmPassword);

const validReg = validateRegistration({
  accountType: 'employer',
  fullName: 'علي حسين محمد الجبوري',
  phone: '07701234567',
  governorate: 'بغداد',
  residenceAddress: 'الكرادة – قرب ساحة التحريات',
  nationalId: '199512345678',
  sectorFocus: 'samoon_ovens',
  password: 'Password123',
  confirmPassword: 'Password123',
});
assert.equal(validReg.valid, true);

// 5. Telegram admin notification formatting & secret safety test
const tgMsg = buildAdminTelegramMessage({
  serialNumber: 'WC-1001',
  accountType: 'employer',
  fullName: 'علي حسين محمد الجبوري',
  phone: '07701234567',
  governorate: 'بغداد',
  residenceAddress: 'الكرادة – قرب ساحة التحريات',
  nationalId: '199512345678',
  sectorFocus: 'samoon_ovens',
  createdAt: '2026-12-15T10:00:00Z',
});
assert.ok(tgMsg.includes('WC-1001'));
assert.ok(tgMsg.includes('علي حسين محمد الجبوري'));
assert.ok(!tgMsg.includes('Password123'));

console.log('ALL CORE CHECKS PASSED:', {
  opportunitiesCount: OPPORTUNITIES_SEED.length,
  projectsCount: PROJECTS_SEED.length,
  samoonDoubleMatches: samoonDouble.length,
  baghdadProjects: baghdadProjects.length,
});
