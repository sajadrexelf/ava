import { PresentationStyle } from './types';

export const PRESENTATION_STYLES: PresentationStyle[] = [
  { id: 'tech_instructor', name: 'مدرس تکنولوژی', gesture_intensity: 0.4, head_movement_level: 0.3, facial_expression_range: 0.5, energy_level: 0.6 },
  { id: 'business_coach', name: 'کوچ کسب‌وکار', gesture_intensity: 0.7, head_movement_level: 0.5, facial_expression_range: 0.6, energy_level: 0.8 },
  { id: 'lifestyle_creator', name: 'تولیدکننده سبک زندگی', gesture_intensity: 0.8, head_movement_level: 0.7, facial_expression_range: 0.9, energy_level: 0.9 },
  { id: 'motivational_speaker', name: 'سخنران انگیزشی', gesture_intensity: 0.9, head_movement_level: 0.8, facial_expression_range: 0.8, energy_level: 1.0 },
  { id: 'news_analyst', name: 'تحلیلگر خبری', gesture_intensity: 0.2, head_movement_level: 0.2, facial_expression_range: 0.3, energy_level: 0.4 },
  { id: 'sales_presenter', name: 'ارائه‌دهنده فروش', gesture_intensity: 0.6, head_movement_level: 0.5, facial_expression_range: 0.7, energy_level: 0.8 },
  { id: 'friendly_host', name: 'میزبان دوستانه', gesture_intensity: 0.5, head_movement_level: 0.6, facial_expression_range: 0.8, energy_level: 0.7 },
];

export const DEFAULT_GLOBAL_SETTINGS = {
  voice_type: 'خنثی' as const,
  speech_speed: 'متوسط' as const,
  emotional_tone: 'مطمئن' as const,
  emphasis_intensity: 'متوسط' as const,
  pause_level: 'متوسط' as const,
  eye_contact_intensity: 'متوسط' as const,
  gesture_frequency: 'متوسط' as const,
  head_movement_level: 'متوسط' as const,
  facial_expression_range: 'متوسط' as const,
  target_platform: 'Instagram Reels' as const,
};
