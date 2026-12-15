import { SECTOR_LABELS, SHIFT_LABELS } from '../data/locations.seed';
import type {
  Opportunity,
  OpportunitySearchFilters,
  ProjectForSale,
  ProjectSearchFilters,
} from '../types';

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;
const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * Normalizes Arabic & Latin text for instant, forgiving search matching:
 * - Unifies Alef variants (أ/إ/آ/ٱ -> ا), Teh Marbuta (ة -> ه), Alef Maksura (ى -> ي)
 * - Strips diacritics (Tashkeel) and Tatweel
 * - Converts Arabic-Indic digits (٠-٩) to Western digits (0-9)
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';
  let out = text
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');

  out = out.replace(/[٠-٩]/g, (digit) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(digit);
    return idx >= 0 ? String(idx) : digit;
  });

  return out.toLowerCase().replace(/\s+/g, ' ').trim();
}

function tokenizeQuery(query: string): string[] {
  const normalized = normalizeArabic(query);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

export function scoreOpportunity(item: Opportunity, tokens: string[]): number {
  if (tokens.length === 0) return item.featured ? 5 : 0;

  const title = normalizeArabic(item.title);
  const roleBand = normalizeArabic(item.roleBand);
  const refCode = normalizeArabic(item.refCode);
  const sector = normalizeArabic(SECTOR_LABELS[item.sector] ?? '');
  const shift = normalizeArabic(SHIFT_LABELS[item.shiftType] ?? '');
  const location = normalizeArabic(`${item.governorate} ${item.district}`);
  const owner = normalizeArabic(item.employerOrWorkerName);
  const details = normalizeArabic(`${item.summary} ${item.requirements.join(' ')}`);

  let score = 0;

  for (const token of tokens) {
    let matchedToken = false;

    if (refCode.includes(token)) {
      score += 40;
      matchedToken = true;
    }
    if (roleBand.includes(token)) {
      score += 24;
      matchedToken = true;
    }
    if (title.includes(token)) {
      score += 20;
      matchedToken = true;
    }
    if (sector.includes(token) || shift.includes(token)) {
      score += 14;
      matchedToken = true;
    }
    if (location.includes(token)) {
      score += 12;
      matchedToken = true;
    }
    if (owner.includes(token)) {
      score += 10;
      matchedToken = true;
    }
    if (details.includes(token)) {
      score += 6;
      matchedToken = true;
    }

    if (!matchedToken) {
      return -1;
    }
  }

  if (item.verified) score += 2;
  if (item.featured) score += 3;
  return score;
}

export const DEFAULT_OPPORTUNITY_FILTERS: OpportunitySearchFilters = {
  query: '',
  intent: 'all',
  sector: 'all',
  shiftType: 'all',
  governorate: 'all',
  minSalary: null,
  maxSalary: null,
  sortBy: 'newest',
};

export function countActiveOpportunityFilters(filters: OpportunitySearchFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.intent !== 'all') count += 1;
  if (filters.sector !== 'all') count += 1;
  if (filters.shiftType !== 'all') count += 1;
  if (filters.governorate !== 'all') count += 1;
  if (filters.minSalary !== null && filters.minSalary > 0) count += 1;
  if (filters.maxSalary !== null && filters.maxSalary > 0) count += 1;
  return count;
}

export function searchAndFilterOpportunities(
  items: Opportunity[],
  filters: OpportunitySearchFilters
): Opportunity[] {
  const tokens = tokenizeQuery(filters.query);
  const normalizedGov = normalizeArabic(filters.governorate);

  const matched: Array<{ item: Opportunity; score: number }> = [];

  for (const item of items) {
    if (filters.intent !== 'all' && item.intent !== filters.intent) continue;
    if (filters.sector !== 'all' && item.sector !== filters.sector) continue;
    if (filters.shiftType !== 'all' && item.shiftType !== filters.shiftType) continue;
    if (filters.governorate !== 'all' && normalizeArabic(item.governorate) !== normalizedGov) {
      continue;
    }
    if (filters.minSalary !== null && filters.minSalary > 0 && item.salaryMax < filters.minSalary) {
      continue;
    }
    if (filters.maxSalary !== null && filters.maxSalary > 0 && item.salaryMin > filters.maxSalary) {
      continue;
    }

    const score = scoreOpportunity(item, tokens);
    if (score < 0) continue;

    matched.push({ item, score });
  }

  matched.sort((a, b) => {
    switch (filters.sortBy) {
      case 'relevance':
        if (b.score !== a.score) return b.score - a.score;
        return Date.parse(b.item.postedAt) - Date.parse(a.item.postedAt);
      case 'salary_desc':
        return b.item.salaryMax - a.item.salaryMax;
      case 'salary_asc':
        return a.item.salaryMin - b.item.salaryMin;
      case 'newest':
      default:
        return Date.parse(b.item.postedAt) - Date.parse(a.item.postedAt);
    }
  });

  return matched.map((entry) => entry.item);
}

export const DEFAULT_PROJECT_FILTERS: ProjectSearchFilters = {
  query: '',
  sector: 'all',
  governorate: 'all',
  maxPrice: null,
  sortBy: 'newest',
};

export function countActiveProjectFilters(filters: ProjectSearchFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.sector !== 'all') count += 1;
  if (filters.governorate !== 'all') count += 1;
  if (filters.maxPrice !== null && filters.maxPrice > 0) count += 1;
  return count;
}

export function searchAndFilterProjects(
  items: ProjectForSale[],
  filters: ProjectSearchFilters
): ProjectForSale[] {
  const tokens = tokenizeQuery(filters.query);
  const normalizedGov = normalizeArabic(filters.governorate);

  const matched: Array<{ item: ProjectForSale; score: number }> = [];

  for (const item of items) {
    if (filters.sector !== 'all' && item.sector !== filters.sector) continue;
    if (filters.governorate !== 'all' && normalizeArabic(item.governorate) !== normalizedGov) {
      continue;
    }
    if (filters.maxPrice !== null && filters.maxPrice > 0 && item.askingPrice > filters.maxPrice) {
      continue;
    }

    let score = 0;
    let allTokensMatched = true;

    if (tokens.length > 0) {
      const haystack = normalizeArabic(
        `${item.refCode} ${item.title} ${SECTOR_LABELS[item.sector] ?? ''} ${item.governorate} ${item.district} ${item.ownerName} ${item.summary} ${item.includedAssets.join(' ')}`
      );
      const titleNorm = normalizeArabic(item.title);
      const refNorm = normalizeArabic(item.refCode);

      for (const token of tokens) {
        if (!haystack.includes(token)) {
          allTokensMatched = false;
          break;
        }
        if (refNorm.includes(token)) score += 35;
        else if (titleNorm.includes(token)) score += 20;
        else score += 8;
      }
    }

    if (!allTokensMatched) continue;
    matched.push({ item, score });
  }

  matched.sort((a, b) => {
    switch (filters.sortBy) {
      case 'relevance':
        if (b.score !== a.score) return b.score - a.score;
        return Date.parse(b.item.postedAt) - Date.parse(a.item.postedAt);
      case 'price_desc':
        return b.item.askingPrice - a.item.askingPrice;
      case 'price_asc':
        return a.item.askingPrice - b.item.askingPrice;
      case 'newest':
      default:
        return Date.parse(b.item.postedAt) - Date.parse(a.item.postedAt);
    }
  });

  return matched.map((entry) => entry.item);
}
