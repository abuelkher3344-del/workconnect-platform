export type AccountType = 'worker' | 'employer';

export type ListingIntent = 'hiring' | 'seeking_work';

export type ShiftType = 'single_shift' | 'double_shift' | 'flexible';

export type SectorId =
  | 'bakeries'
  | 'samoon_ovens'
  | 'restaurants'
  | 'hotels'
  | 'companies'
  | 'cafes'
  | 'services';

export type SortOption = 'newest' | 'relevance' | 'salary_desc' | 'salary_asc';

export type ProjectSortOption = 'newest' | 'relevance' | 'price_desc' | 'price_asc';

export type CountryCode = 'IQ' | 'SA' | 'AE' | 'JO' | 'EG' | 'INTL';

export type CurrencyCode = 'IQD' | 'SAR' | 'AED' | 'JOD' | 'EGP' | 'USD';

export interface SectorMeta {
  id: SectorId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface Opportunity {
  id: string;
  refCode: string;
  title: string;
  roleBand: string;
  sector: SectorId;
  intent: ListingIntent;
  shiftType: ShiftType;
  shiftHours: string;
  salaryMin: number;
  salaryMax: number;
  currency: CurrencyCode;
  governorate: string;
  district: string;
  employerOrWorkerName: string;
  summary: string;
  requirements: string[];
  postedAt: string;
  verified: boolean;
  featured: boolean;
}

export interface ProjectForSale {
  id: string;
  refCode: string;
  title: string;
  sector: SectorId;
  askingPrice: number;
  currency: CurrencyCode;
  monthlyRevenueEstimate: string;
  governorate: string;
  district: string;
  areaSqm: number;
  staffCapacity: number;
  shiftOperation: ShiftType;
  ownerName: string;
  summary: string;
  includedAssets: string[];
  postedAt: string;
  status: 'available' | 'negotiable';
}

export interface OpportunitySearchFilters {
  query: string;
  intent: ListingIntent | 'all';
  sector: SectorId | 'all';
  shiftType: ShiftType | 'all';
  governorate: string;
  minSalary: number | null;
  maxSalary: number | null;
  sortBy: SortOption;
}

export interface ProjectSearchFilters {
  query: string;
  sector: SectorId | 'all';
  governorate: string;
  maxPrice: number | null;
  sortBy: ProjectSortOption;
}

export interface UserRegistrationInput {
  accountType: AccountType;
  fullName: string;
  phone: string;
  governorate: string;
  residenceAddress: string;
  nationalId: string;
  sectorFocus: SectorId;
  password: string;
  confirmPassword: string;
}

/**
 * Sanitized user record persisted locally or formatted for admin Telegram notification.
 * Password is NEVER included on this type.
 */
export interface RegisteredUserRecord {
  serialNumber: string;
  accountType: AccountType;
  fullName: string;
  phone: string;
  governorate: string;
  residenceAddress: string;
  nationalId: string;
  sectorFocus: SectorId;
  createdAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  providerCode: string;
  category: 'wallet' | 'card' | 'bank_transfer';
  settlementTime: string;
  feesNote: string;
  supported: boolean;
}

export interface SubscriptionPlan {
  id: string;
  targetAccount: AccountType | 'projects';
  title: string;
  subtitle: string;
  badgeText?: string;
  features: string[];
}

export interface CountryPaymentProfile {
  countryCode: CountryCode;
  countryName: string;
  currency: CurrencyCode;
  currencyLabel: string;
  planPrices: Record<string, number>;
  methods: PaymentMethod[];
}
