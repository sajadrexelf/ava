export type AvatarIdentity = {
  avatar_id: string;
  origin: string;
  face_shape: string;
  skin_tone: string;
  hair: string;
  gender_expression: string;
  age_range: string;
  facial_proportions: string;
  eye_shape: string;
  camera_framing: string;
  lighting_reference: string;
  identity_lock: boolean;
};

export type PresentationStyle = {
  id: string;
  name: string;
  gesture_intensity: number;
  head_movement_level: number;
  facial_expression_range: number;
  energy_level: number;
};

export type GlobalSettings = {
  voice_type: 'مردانه' | 'زنانه' | 'خنثی';
  speech_speed: 'آرام' | 'متوسط' | 'سریع';
  emotional_tone: 'آرام' | 'مطمئن' | 'متقاعدکننده' | 'پرانرژی';
  emphasis_intensity: 'کم' | 'متوسط' | 'زیاد';
  pause_level: 'کم' | 'متوسط' | 'زیاد';
  eye_contact_intensity: 'کم' | 'متوسط' | 'زیاد';
  gesture_frequency: 'کم' | 'متوسط' | 'زیاد';
  head_movement_level: 'کم' | 'متوسط' | 'زیاد';
  facial_expression_range: 'کم' | 'متوسط' | 'زیاد';
  target_platform: 'TikTok' | 'YouTube Shorts' | 'Instagram Reels' | 'تبلیغات';
};

export type Scene = {
  scene_id: number;
  scene_text: string;
};

export type TargetModel = 'veo-3.1' | 'sora-2';

export type SceneAnimationMetadata = {
  facial_expression: string;
  eye_behavior: string;
  head_movement: string;
  gesture: string;
  breathing: string;
  pause_before: string;
  pause_after: string;
  emotion_intensity: number;
};

export type RenderProvider = 'official' | 'fal.ai' | 'kie.ai' | 'krea.ai';

export type ApiKey = {
  id: string;
  name: string;
  provider: RenderProvider;
  key: string;
  isActive: boolean;
  createdAt: number;
};

export type RenderJobStatus = 'pending' | 'rendering' | 'completed' | 'failed';

export type RenderJob = {
  id: string;
  scene_id: number;
  model: TargetModel;
  provider: RenderProvider;
  status: RenderJobStatus;
  progress?: number;
  videoUrl?: string;
  error?: string;
  duration?: number;
  createdAt: number;
  completedAt?: number;
};

