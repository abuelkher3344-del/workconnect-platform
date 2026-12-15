export type AccountType = 'worker' | 'employer';

export type UserRole = 'worker' | 'employer' | 'admin';

export type AccountStatus = 'active' | 'pending' | 'suspended';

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

export type CountryCode = 'IQ' | 'EG' | 'SA' | 'AE' | 'JO' | 'INTL';

export type CurrencyCode = 'IQD' | 'EGP' | 'SAR' | 'AED' | 'JOD' | 'USD';

export type SubscriptionStatus =
  | 'active'
  | 'pending_review'
  | 'expired'
  | 'grace_period'
  | 'rejected';

export interface SectorMeta {
  id: SectorId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface Opportunity {
  id: string;
  refCode: string;
  ownerUserId?: string;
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
  status?: 'active' | 'paused' | 'rejected';
  verified: boolean;
  featured: boolean;
}

export interface ProjectForSale {
  id: string;
  refCode: string;
  ownerUserId?: string;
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
  moderationStatus?: 'active' | 'paused' | 'rejected';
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

export interface UserProfile {
  id: string;
  serialNumber: number;
  serialLabel: string;
  role: UserRole;
  status: AccountStatus;
  fullName: string;
  phone: string;
  governorate: string;
  residenceAddress: string;
  nationalId: string;
  nationalIdMasked: string;
  sectorFocus: SectorId;
  createdAt: string;
}

export interface SubscriptionInfo {
  id: string;
  userId: string;
  planId: string;
  countryCode: CountryCode;
  currency: CurrencyCode;
  amount: number;
  providerCode: string;
  paymentMethodId: string | null;
  paymentReference: string;
  status: SubscriptionStatus;
  startedAt: string | null;
  renewsAt: string | null;
  graceUntil: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoundPaymentMethod {
  id: string;
  countryCode: CountryCode;
  providerCode: string;
  methodLabel: string;
  accountReferenceMasked: string;
  isDefault: boolean;
  createdAt: string;
}

export interface TelegramSendResult {
  delivered: boolean;
  mode: 'telegram_api' | 'dry_run' | 'disabled';
  statusDetail: string;
  formattedMessage: string;
}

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
  durationDays?: number;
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
