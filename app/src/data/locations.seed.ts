import type { SectorId, SectorMeta, ShiftType } from '../types';

export const SECTORS: SectorMeta[] = [
  {
    id: 'bakeries',
    label: 'المخابز والأفران',
    shortLabel: 'المخابز',
    description: 'خبازون، معجنات، كعك، وعاملو تجهيز وتغليف',
  },
  {
    id: 'samoon_ovens',
    label: 'أفران الصمون',
    shortLabel: 'أفران الصمون',
    description: 'أسطى فرن، عجان، رامي صمون، ومشرفو الورديات',
  },
  {
    id: 'restaurants',
    label: 'المطاعم والمشويات',
    shortLabel: 'المطاعم',
    description: 'شيفات، كابتن صالة، تجهيز، توصيل وإدارة مطابخ',
  },
  {
    id: 'hotels',
    label: 'الفنادق والضيافة',
    shortLabel: 'الفنادق',
    description: 'استقبال، تدبير فندقي، ضيافة، وأمن وإشراف',
  },
  {
    id: 'companies',
    label: 'الشركات والمكاتب',
    shortLabel: 'الشركات',
    description: 'محاسبة، مبيعات، سكرتارية، مخازن، ومناديب',
  },
  {
    id: 'cafes',
    label: 'المقاهي والحلويات',
    shortLabel: 'المقاهي',
    description: 'باريستا، حلواني، كاشير وخدمة طاولات',
  },
  {
    id: 'services',
    label: 'الخدمات والصيانة',
    shortLabel: 'الخدمات',
    description: 'فنيو تكييف وكهرباء، سائقون، وتجهيز منشآت',
  },
];

export const SECTOR_LABELS: Record<SectorId, string> = SECTORS.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<SectorId, string>
);

export const SHIFT_LABELS: Record<ShiftType, string> = {
  single_shift: 'شفت واحد',
  double_shift: 'شفتين',
  flexible: 'دوام مرن',
};

export const GOVERNORATES: string[] = [
  'بغداد',
  'البصرة',
  'أربيل',
  'النجف',
  'كربلاء',
  'نينوى',
  'السليمانية',
  'بابل',
  'كركوك',
  'الرياض',
  'جدة',
  'دبي',
  'عمّان',
  'القاهرة',
];
