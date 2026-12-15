import type { Opportunity, ProjectForSale, RegisteredUserRecord } from '../types';

const KEYS = {
  OPPORTUNITIES: 'workconnect_custom_opportunities_v1',
  PROJECTS: 'workconnect_custom_projects_v1',
  REGISTRATIONS: 'workconnect_registered_accounts_v1',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private mode storage restrictions
  }
}

export function loadCustomOpportunities(): Opportunity[] {
  return safeReadJson<Opportunity[]>(KEYS.OPPORTUNITIES, []);
}

export function saveCustomOpportunities(items: Opportunity[]): void {
  safeWriteJson(KEYS.OPPORTUNITIES, items);
}

export function loadCustomProjects(): ProjectForSale[] {
  return safeReadJson<ProjectForSale[]>(KEYS.PROJECTS, []);
}

export function saveCustomProjects(items: ProjectForSale[]): void {
  safeWriteJson(KEYS.PROJECTS, items);
}

export function loadRegisteredAccounts(): RegisteredUserRecord[] {
  return safeReadJson<RegisteredUserRecord[]>(KEYS.REGISTRATIONS, []);
}

export function saveRegisteredAccounts(records: RegisteredUserRecord[]): void {
  safeWriteJson(KEYS.REGISTRATIONS, records);
}
