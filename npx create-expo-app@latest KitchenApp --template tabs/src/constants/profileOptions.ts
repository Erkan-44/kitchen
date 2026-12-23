import { ActivityLevel, FitnessGoal, Gender } from '../types/types';

export const GENDER_OPTIONS: Array<{ id: Gender; label: string }> = [
  { id: 'female', label: 'Kadın' },
  { id: 'male', label: 'Erkek' },
];

export const ACTIVITY_OPTIONS: Array<{
  id: ActivityLevel;
  label: string;
  description: string;
}> = [
  {
    id: 'sedentary',
    label: 'Hareketsiz',
    description: 'Masa başı iş, çok az veya hiç egzersiz yok',
  },
  {
    id: 'light',
    label: 'Hafif Aktif',
    description: 'Haftada 1–3 gün hafif tempolu yürüyüş veya egzersiz',
  },
  {
    id: 'moderate',
    label: 'Orta Aktif',
    description: 'Haftada 3–5 gün düzenli antrenman veya aktif yaşam',
  },
  {
    id: 'active',
    label: 'Çok Aktif',
    description: 'Haftada 6–7 gün yoğun egzersiz veya fiziksel iş',
  },
  {
    id: 'very_active',
    label: 'Sporcu',
    description: 'Günde çift antrenman veya yüksek tempolu spor',
  },
];

export const GOAL_OPTIONS: Array<{
  id: FitnessGoal;
  label: string;
  subtitle: string;
}> = [
  {
    id: 'lose_weight',
    label: 'Kilo Verme',
    subtitle: 'Yağ yakımı odaklı dengeli kalori açığı (-450 kcal)',
  },
  {
    id: 'maintain',
    label: 'Form Koruma',
    subtitle: 'Mevcut kiloyu ve enerjiyi koruyan denge',
  },
  {
    id: 'gain_muscle',
    label: 'Kas Kazanımı',
    subtitle: 'Yüksek protein ve kontrollü kalori fazlası (+350 kcal)',
  },
];

export const ACTIVITY_LABEL_MAP: Record<ActivityLevel, string> =
  ACTIVITY_OPTIONS.reduce(
    (acc, item) => {
      acc[item.id] = item.label;
      return acc;
    },
    {} as Record<ActivityLevel, string>
  );

export const GOAL_LABEL_MAP: Record<FitnessGoal, string> =
  GOAL_OPTIONS.reduce(
    (acc, item) => {
      acc[item.id] = item.label;
      return acc;
    },
    {} as Record<FitnessGoal, string>
  );
