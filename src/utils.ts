import { GoogleGenAI } from "@google/genai";
import { AvatarIdentity, Scene, SceneAnimationMetadata, TargetModel, RenderProvider, RenderJob, ApiKey } from './types';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export const splitScriptIntoScenes = (script: string): Scene[] => {
  // Simple heuristic: split by sentences, then group to keep word count between 20-28
  const sentences = script.match(/[^.!?]+[.!?]+/g) || [script];
  const scenes: Scene[] = [];
  let currentSceneText = '';
  let sceneId = 1;

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;

    const currentWords = currentSceneText.split(/\s+/).filter(Boolean).length;
    const sentenceWords = trimmedSentence.split(/\s+/).filter(Boolean).length;

    if (currentWords + sentenceWords > 28 && currentWords >= 20) {
      scenes.push({ scene_id: sceneId++, scene_text: currentSceneText.trim() });
      currentSceneText = trimmedSentence;
    } else {
      currentSceneText += (currentSceneText ? ' ' : '') + trimmedSentence;
    }
  }

  if (currentSceneText.trim()) {
    scenes.push({ scene_id: sceneId++, scene_text: currentSceneText.trim() });
  }

  return scenes;
};

export const generateSceneAnimationMetadata = (): SceneAnimationMetadata => {
  return {
    facial_expression: "مطمئن",
    eye_behavior: "پلک زدن طبیعی",
    head_movement: "تکان ملایم سر",
    gesture: "اشاره سبک برای تأکید",
    breathing: "تنفس طبیعی قابل مشاهده",
    pause_before: "0.3s",
    pause_after: "0.5s",
    emotion_intensity: 0.65
  };
};

export const generateVeoPrompt = (scene: Scene, avatarIdentity: AvatarIdentity, animation: SceneAnimationMetadata) => {
  return JSON.stringify({
    model: "veo-3.1",
    aspect_ratio: "9:16",
    avatar_identity: avatarIdentity,
    scene_text: scene.scene_text,
    animation: animation,
    visual_style: {
      realism: "فوق واقع‌گرایانه",
      lighting: "نور نرم استودیویی",
      camera: "کادر ثابت سینه به بالا",
      background: "پس‌زمینه خنثی تمیز"
    }
  }, null, 2);
};

export const generateSoraPrompt = (scene: Scene, avatarIdentity: AvatarIdentity, animation: SceneAnimationMetadata) => {
  return `یک ویدیوی عمودی 9:16 فوق واقع‌گرایانه از آواتار سخنگو ایجاد کن.

هویت آواتار (باید در تمام صحنه‌ها کاملاً یکسان بماند):
${JSON.stringify(avatarIdentity, null, 2)}

متن گفتار:
"${scene.scene_text}"

رفتار و انیمیشن:
- ${animation.eye_behavior}
- ${animation.head_movement}
- ${animation.gesture}
- ${animation.breathing}
- اجرای ${animation.facial_expression}

سبک:
- واقع‌گرایی سینمایی
- نورپردازی استودیویی
- کادر ثابت سینه به بالا

مهم:
آواتار باید در تمام صحنه‌ها از نظر بصری کاملاً یکسان باقی بماند.`;
};

export const renderVideo = async (
  job: RenderJob,
  sceneText: string,
  avatarImageBase64: string,
  apiKey: ApiKey | undefined,
  onProgress: (progress: number) => void
): Promise<string> => {
  
  if (job.provider === 'official') {
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio.openSelectKey();
      }
    }

    const genAIKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    if (!genAIKey) {
      throw new Error("کلید API یافت نشد. لطفاً یک کلید معتبر انتخاب کنید.");
    }

    const ai = new GoogleGenAI({ apiKey: genAIKey });
    
    const matches = avatarImageBase64.match(/^data:(.+);base64,(.+)$/);
    if (!matches) {
      throw new Error("فرمت تصویر آواتار نامعتبر است.");
    }
    const mimeType = matches[1];
    const imageBytes = matches[2];

    const prompt = `A highly realistic vertical video of this person talking and lip-syncing to a speech. Natural facial movements, blinking, and breathing. They are saying: "${sceneText}"`;

    onProgress(10);

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: imageBytes,
        mimeType: mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '9:16'
      }
    });

    let currentProgress = 30;
    onProgress(currentProgress);

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({operation: operation});
      currentProgress = Math.min(currentProgress + 5, 90);
      onProgress(currentProgress);
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
      throw new Error("تولید ویدیو با شکست مواجه شد.");
    }

    onProgress(95);

    const response = await fetch(downloadLink, {
      method: 'GET',
      headers: {
        'x-goog-api-key': genAIKey,
      },
    });

    if (!response.ok) {
      throw new Error("دانلود ویدیوی تولید شده با شکست مواجه شد.");
    }

    const blob = await response.blob();
    const videoUrl = URL.createObjectURL(blob);
    
    onProgress(100);
    return videoUrl;

  } else if (job.provider === 'fal.ai') {
    if (!apiKey || !apiKey.key) {
      throw new Error("کلید API برای fal.ai یافت نشد. لطفاً در مدیریت کلیدها آن را اضافه کنید.");
    }
    
    onProgress(10);
    
    const response = await fetch(`https://queue.fal.run/fal-ai/minimax/video-01`, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${apiKey.key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: `A highly realistic vertical video of this person talking and lip-syncing. Natural facial movements. They are saying: "${sceneText}"`,
        image_url: avatarImageBase64
      })
    });

    if (!response.ok) {
      throw new Error("درخواست به fal.ai با خطا مواجه شد.");
    }

    const data = await response.json();
    const requestId = data.request_id;

    let status = 'IN_QUEUE';
    let videoUrl = '';
    let currentProgress = 20;
    
    while (status === 'IN_QUEUE' || status === 'IN_PROGRESS') {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const statusRes = await fetch(`https://queue.fal.run/fal-ai/minimax/video-01/requests/${requestId}`, {
        headers: {
          'Authorization': `Key ${apiKey.key}`
        }
      });
      const statusData = await statusRes.json();
      status = statusData.status;
      if (status === 'COMPLETED') {
        videoUrl = statusData.video.url;
      } else if (status === 'FAILED') {
        throw new Error("رندر در fal.ai با شکست مواجه شد.");
      }
      currentProgress = Math.min(currentProgress + 10, 90);
      onProgress(currentProgress);
    }

    onProgress(100);
    return videoUrl;
  } else {
    throw new Error(`ارائه‌دهنده ${job.provider} هنوز پیاده‌سازی نشده است.`);
  }
};

