import React, { useState, useRef } from 'react';
import { Upload, User, Settings2, Mic, FileText, Film, Download, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, PlayCircle } from 'lucide-react';
import { AvatarIdentity, PresentationStyle, GlobalSettings, Scene, TargetModel, RenderProvider } from './types';
import { PRESENTATION_STYLES, DEFAULT_GLOBAL_SETTINGS } from './constants';
import { splitScriptIntoScenes, generateSceneAnimationMetadata, generateVeoPrompt, generateSoraPrompt } from './utils';
import ApiKeyManager from './ApiKeyManager';
import RenderDashboard from './RenderDashboard';

const MOCK_AVATAR_IDENTITY: AvatarIdentity = {
  avatar_id: "LOCKED_AVATAR_001",
  origin: "user_uploaded_image",
  face_shape: "بیضی",
  skin_tone: "گرم خنثی",
  hair: "قهوه‌ای تیره، صاف، بلند",
  gender_expression: "زنانه",
  age_range: "25-30",
  facial_proportions: "متوازن",
  eye_shape: "بادامی",
  camera_framing: "سینه به بالا",
  lighting_reference: "نور نرم استودیویی از روبه‌رو",
  identity_lock: true
};

export default function App() {
  const [step, setStep] = useState(1);
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [avatarIdentity, setAvatarIdentity] = useState<AvatarIdentity | null>(null);
  const [presentationStyle, setPresentationStyle] = useState<PresentationStyle | null>(null);
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(DEFAULT_GLOBAL_SETTINGS);
  const [script, setScript] = useState('');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [targetModel, setTargetModel] = useState<TargetModel>('veo-3.1');
  const [renderProvider, setRenderProvider] = useState<RenderProvider>('official');
  const [isRenderingMode, setIsRenderingMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarImage(reader.result as string);
        // Simulate identity extraction
        setTimeout(() => {
          setAvatarIdentity(MOCK_AVATAR_IDENTITY);
        }, 1500);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleScriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setScript(e.target.value);
  };

  const handleSplitScenes = () => {
    const newScenes = splitScriptIntoScenes(script);
    setScenes(newScenes);
    setStep(7);
  };

  const handleDownload = (scene: Scene) => {
    if (!avatarIdentity) return;
    const animation = generateSceneAnimationMetadata();
    const content = targetModel === 'veo-3.1' 
      ? generateVeoPrompt(scene, avatarIdentity, animation)
      : generateSoraPrompt(scene, avatarIdentity, animation);
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scene_${scene.scene_id}_prompt.${targetModel === 'veo-3.1' ? 'json' : 'txt'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    if (!avatarIdentity) return;
    const animation = generateSceneAnimationMetadata();
    const allPrompts = scenes.map(scene => {
      const content = targetModel === 'veo-3.1' 
        ? generateVeoPrompt(scene, avatarIdentity, animation)
        : generateSoraPrompt(scene, avatarIdentity, animation);
      return `--- SCENE ${scene.scene_id} ---\n${content}\n`;
    }).join('\n');

    const blob = new Blob([allPrompts], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `all_scenes_prompts_${targetModel}.${targetModel === 'veo-3.1' ? 'json' : 'txt'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const steps = [
    { id: 1, title: 'بارگذاری آواتار', icon: Upload },
    { id: 2, title: 'تحلیل هویت', icon: User },
    { id: 3, title: 'سبک ارائه', icon: Settings2 },
    { id: 4, title: 'تنظیمات صدا', icon: Mic },
    { id: 5, title: 'ورود اسکریپت', icon: FileText },
    { id: 6, title: 'تقسیم صحنه‌ها', icon: Film },
    { id: 7, title: 'مدل هدف', icon: Settings2 },
    { id: 8, title: 'خروجی/رندر', icon: isRenderingMode ? PlayCircle : Download },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-vazirmatn p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent mb-4">
            پرامپت مستر
          </h1>
          <p className="text-zinc-400 text-lg">پلتفرم تولید پرامپت و رندر صحنه آواتار سخنگو</p>
        </header>

        {/* Stepper */}
        <div className="mb-12 overflow-x-auto pb-4 custom-scrollbar">
          <div className="flex items-center justify-between min-w-[800px]">
            {steps.map((s, i) => (
              <div key={s.id} className="flex flex-col items-center relative flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 z-10 bg-zinc-950 transition-colors duration-300
                  ${step === s.id ? 'border-emerald-500 text-emerald-500' : 
                    step > s.id ? 'border-emerald-500 bg-emerald-500 text-zinc-950' : 'border-zinc-800 text-zinc-600'}`}>
                  {step > s.id ? <CheckCircle2 className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
                </div>
                <span className={`mt-3 text-sm font-medium whitespace-nowrap transition-colors duration-300
                  ${step === s.id ? 'text-emerald-500' : step > s.id ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  {s.title}
                </span>
                {i < steps.length - 1 && (
                  <div className={`absolute top-5 -left-1/2 w-full h-[2px] -z-0 transition-colors duration-300
                    ${step > s.id ? 'bg-emerald-500' : 'bg-zinc-800'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 md:p-8 shadow-2xl backdrop-blur-sm min-h-[400px]">
          
          {/* Step 1: Upload Avatar */}
          {step === 1 && (
            <div className="flex flex-col items-center justify-center h-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center max-w-md">
                <h2 className="text-2xl font-bold mb-2">تصویر آواتار را بارگذاری کنید</h2>
                <p className="text-zinc-400 mb-8">تصویر آواتار تنها منبع حقیقت هویتی است. صورت باید کاملاً مشخص باشد.</p>
              </div>
              
              <div 
                className={`w-full max-w-md aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300
                  ${avatarImage ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/50'}`}
                onClick={() => fileInputRef.current?.click()}
              >
                {avatarImage ? (
                  <img src={avatarImage} alt="Avatar Preview" className="w-full h-full object-cover rounded-xl p-2" />
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-zinc-500 mb-4" />
                    <span className="text-zinc-400 font-medium">کلیک کنید یا تصویر را بکشید</span>
                    <span className="text-zinc-600 text-sm mt-2">JPG, PNG (حداکثر ۵ مگابایت)</span>
                  </>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
              />
              
              <button 
                onClick={() => setStep(2)} 
                disabled={!avatarImage}
                className="mt-8 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
              >
                تحلیل تصویر <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Step 2: Analyze Identity */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <User className="text-emerald-500" />
                پروفایل هویت پایدار
              </h2>
              
              {!avatarIdentity ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-6"></div>
                  <p className="text-zinc-400 text-lg">در حال استخراج هویت قفل‌شده...</p>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-start gap-4">
                    <AlertCircle className="text-emerald-500 shrink-0 mt-1" />
                    <div>
                      <h3 className="font-bold text-emerald-400 mb-1">هویت قفل شد</h3>
                      <p className="text-sm text-emerald-500/80">این هویت در تمام صحنه‌ها بدون تغییر استفاده خواهد شد. هیچ بازتولید یا تغییر سبکی مجاز نیست.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(avatarIdentity).map(([key, value]) => (
                      <div key={key} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 flex justify-between items-center">
                        <span className="text-zinc-500 text-sm font-mono">{key}</span>
                        <span className="font-medium text-zinc-200">{String(value)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-4 border-t border-zinc-800">
                    <button 
                      onClick={() => setStep(3)} 
                      className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                    >
                      تأیید و ادامه <ChevronLeft className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Presentation Style */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-2">انتخاب سبک ارائه</h2>
              <p className="text-zinc-400 mb-8">این تنظیمات فقط رفتار را تغییر می‌دهد، نه ظاهر آواتار را.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {PRESENTATION_STYLES.map((style) => (
                  <div 
                    key={style.id}
                    onClick={() => setPresentationStyle(style)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200
                      ${presentationStyle?.id === style.id 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <h3 className="font-bold text-lg mb-4">{style.name}</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-zinc-500">شدت ژست‌ها</span>
                        <span className="text-zinc-300">{style.gesture_intensity * 100}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">حرکت سر</span>
                        <span className="text-zinc-300">{style.head_movement_level * 100}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">انرژی</span>
                        <span className="text-zinc-300">{style.energy_level * 100}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-4 border-t border-zinc-800">
                <button onClick={() => setStep(2)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت</button>
                <button 
                  onClick={() => setStep(4)} 
                  disabled={!presentationStyle}
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                >
                  مرحله بعد <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Global Settings */}
          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-8">تنظیمات جهانی صدا و اجرا</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {Object.entries(globalSettings).map(([key, value]) => (
                  <div key={key} className="space-y-2">
                    <label className="block text-sm font-medium text-zinc-400 capitalize">
                      {key.replace(/_/g, ' ')}
                    </label>
                    <select 
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-zinc-200 focus:outline-none focus:border-emerald-500 transition-colors"
                      value={value}
                      onChange={(e) => setGlobalSettings({...globalSettings, [key]: e.target.value})}
                    >
                      {key === 'voice_type' && ['مردانه', 'زنانه', 'خنثی'].map(o => <option key={o} value={o}>{o}</option>)}
                      {key === 'speech_speed' && ['آرام', 'متوسط', 'سریع'].map(o => <option key={o} value={o}>{o}</option>)}
                      {key === 'emotional_tone' && ['آرام', 'مطمئن', 'متقاعدکننده', 'پرانرژی'].map(o => <option key={o} value={o}>{o}</option>)}
                      {key === 'target_platform' && ['TikTok', 'YouTube Shorts', 'Instagram Reels', 'تبلیغات'].map(o => <option key={o} value={o}>{o}</option>)}
                      {['emphasis_intensity', 'pause_level', 'eye_contact_intensity', 'gesture_frequency', 'head_movement_level', 'facial_expression_range'].includes(key) && 
                        ['کم', 'متوسط', 'زیاد'].map(o => <option key={o} value={o}>{o}</option>)
                      }
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-4 border-t border-zinc-800">
                <button onClick={() => setStep(3)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت</button>
                <button 
                  onClick={() => setStep(5)} 
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                >
                  مرحله بعد <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 5: Script Input */}
          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-2">ورود اسکریپت</h2>
              <p className="text-zinc-400 mb-6">متن کامل گفتار را وارد کنید. سیستم آن را به صحنه‌های ۶ تا ۹ ثانیه‌ای تقسیم می‌کند.</p>
              
              <textarea
                value={script}
                onChange={handleScriptChange}
                placeholder="متن خود را اینجا بنویسید..."
                className="w-full h-64 bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-200 focus:outline-none focus:border-emerald-500 transition-colors resize-none mb-8 custom-scrollbar"
                dir="auto"
              />

              <div className="flex justify-between pt-4 border-t border-zinc-800">
                <button onClick={() => setStep(4)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت</button>
                <button 
                  onClick={() => setStep(6)} 
                  disabled={script.trim().length < 10}
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                >
                  تقسیم صحنه‌ها <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 6: Scene Splitting */}
          {step === 6 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">موتور تقسیم صحنه</h2>
                <button 
                  onClick={handleSplitScenes}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm font-medium transition-colors"
                >
                  تولید مجدد صحنه‌ها
                </button>
              </div>
              
              {scenes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <button 
                    onClick={handleSplitScenes}
                    className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-lg transition-all duration-200 shadow-[0_0_40px_-10px_rgba(16,185,129,0.5)]"
                  >
                    پردازش اسکریپت
                  </button>
                </div>
              ) : (
                <div className="space-y-4 mb-8 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                  {scenes.map((scene) => (
                    <div key={scene.scene_id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-emerald-500 font-mono text-sm">SCENE {scene.scene_id}</span>
                        <span className="text-zinc-500 text-xs">{scene.scene_text.split(' ').length} کلمه</span>
                      </div>
                      <p className="text-zinc-300 leading-relaxed">{scene.scene_text}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between pt-4 border-t border-zinc-800">
                <button onClick={() => setStep(5)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت</button>
                <button 
                  onClick={() => setStep(7)} 
                  disabled={scenes.length === 0}
                  className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                >
                  انتخاب مدل <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 7: Target Model & Provider */}
          {step === 7 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-2">انتخاب مدل هدف و ارائه‌دهنده</h2>
              <p className="text-zinc-400 mb-8">مدل و ارائه‌دهنده را برای رندر یا تولید پرامپت انتخاب کنید.</p>
              
              <ApiKeyManager />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-zinc-300">مدل</h3>
                  <div 
                    onClick={() => setTargetModel('veo-3.1')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${targetModel === 'veo-3.1' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center shrink-0">
                      <span className="text-xl font-bold text-emerald-400">V</span>
                    </div>
                    <div>
                      <h4 className="font-bold">Google Veo 3.1</h4>
                      <p className="text-zinc-500 text-xs">خروجی ساختاریافته JSON</p>
                    </div>
                  </div>

                  <div 
                    onClick={() => setTargetModel('sora-2')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${targetModel === 'sora-2' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center shrink-0">
                      <span className="text-xl font-bold text-emerald-400">S</span>
                    </div>
                    <div>
                      <h4 className="font-bold">Sora 2</h4>
                      <p className="text-zinc-500 text-xs">خروجی متنی توصیفی (TXT)</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-zinc-300">ارائه‌دهنده</h3>
                  <div 
                    onClick={() => setRenderProvider('official')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${renderProvider === 'official' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div>
                      <h4 className="font-bold">Official API</h4>
                      <p className="text-zinc-500 text-xs">مستقیم از سازنده</p>
                    </div>
                  </div>

                  <div 
                    onClick={() => setRenderProvider('fal.ai')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${renderProvider === 'fal.ai' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div>
                      <h4 className="font-bold">fal.ai</h4>
                      <p className="text-zinc-500 text-xs">سرویس واسط سریع</p>
                    </div>
                  </div>
                  
                  <div 
                    onClick={() => setRenderProvider('kie.ai')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${renderProvider === 'kie.ai' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div>
                      <h4 className="font-bold">kie.ai</h4>
                      <p className="text-zinc-500 text-xs">سرویس واسط جایگزین</p>
                    </div>
                  </div>

                  <div 
                    onClick={() => setRenderProvider('krea.ai')}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex items-center gap-4
                      ${renderProvider === 'krea.ai' 
                        ? 'border-emerald-500 bg-emerald-500/10' 
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'}`}
                  >
                    <div>
                      <h4 className="font-bold">krea.ai</h4>
                      <p className="text-zinc-500 text-xs">سرویس تولید ویدیوی خلاقانه</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-zinc-800">
                <button onClick={() => setStep(6)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت</button>
                <div className="flex gap-2">
                  <button 
                    onClick={() => { setIsRenderingMode(false); setStep(8); }} 
                    className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                  >
                    فقط تولید پرامپت
                  </button>
                  <button 
                    onClick={() => { setIsRenderingMode(true); setStep(8); }} 
                    className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2"
                  >
                    ورود به رندر <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 8: Output / Render */}
          {step === 8 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {isRenderingMode ? (
                <>
                  <RenderDashboard 
                    scenes={scenes} 
                    targetModel={targetModel} 
                    provider={renderProvider} 
                    avatarImage={avatarImage}
                    onRenderComplete={() => {}} 
                  />
                  <div className="flex justify-start pt-6 mt-6 border-t border-zinc-800">
                    <button onClick={() => setStep(7)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت به تنظیمات</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">پرامپت‌های نهایی آماده دانلود</h2>
                      <p className="text-zinc-400">فرمت: {targetModel === 'veo-3.1' ? 'JSON' : 'TXT'} | تعداد صحنه‌ها: {scenes.length}</p>
                    </div>
                    <button 
                      onClick={handleDownloadAll}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
                    >
                      <Download className="w-5 h-5" /> دانلود همه صحنه‌ها
                    </button>
                  </div>
                  
                  <div className="space-y-4 mb-8 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                    {scenes.map((scene) => (
                      <div key={scene.scene_id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <span className="text-emerald-500 font-mono text-sm block mb-1">SCENE {scene.scene_id}</span>
                          <p className="text-zinc-300 text-sm line-clamp-2">{scene.scene_text}</p>
                        </div>
                        <button 
                          onClick={() => handleDownload(scene)}
                          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0"
                        >
                          <Download className="w-4 h-4" /> دانلود پرامپت
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-start pt-4 border-t border-zinc-800">
                    <button onClick={() => setStep(7)} className="px-6 py-3 text-zinc-400 hover:text-white transition-colors">بازگشت به تنظیمات</button>
                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}


