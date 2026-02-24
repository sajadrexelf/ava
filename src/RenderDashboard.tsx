import React, { useState, useEffect } from 'react';
import { Play, Loader2, CheckCircle2, AlertCircle, RefreshCw, Download, Film, Trash2 } from 'lucide-react';
import { RenderJob, Scene, TargetModel, RenderProvider } from './types';
import { getRenderJobs, saveRenderJob, getApiKeys, clearRenderJobs } from './db';
import { renderVideo } from './utils';
import JSZip from 'jszip';

interface RenderDashboardProps {
  scenes: Scene[];
  targetModel: TargetModel;
  provider: RenderProvider;
  avatarImage: string | null;
  onRenderComplete: () => void;
}

export default function RenderDashboard({ scenes, targetModel, provider, avatarImage, onRenderComplete }: RenderDashboardProps) {
  const [jobs, setJobs] = useState<RenderJob[]>([]);
  const [isRenderingAll, setIsRenderingAll] = useState(false);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    const loadedJobs = await getRenderJobs();
    setJobs(loadedJobs);
  };

  const handleClearCache = async () => {
    if (window.confirm('آیا مطمئن هستید که می‌خواهید تمام ویدیوهای رندر شده قبلی را پاک کنید؟')) {
      await clearRenderJobs();
      await loadJobs();
    }
  };

  const handleRenderScene = async (sceneId: number) => {
    const newJob: RenderJob = {
      id: `job_${Date.now()}_${sceneId}`,
      scene_id: sceneId,
      model: targetModel,
      provider: provider,
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
    };
    
    await saveRenderJob(newJob);
    await loadJobs();

    // Start rendering
    await processJob(newJob);
  };

  const processJob = async (job: RenderJob) => {
    try {
      // Update status to rendering
      const renderingJob = { ...job, status: 'rendering' as const };
      await saveRenderJob(renderingJob);
      await loadJobs();

      const scene = scenes.find(s => s.scene_id === job.scene_id);
      if (!scene) throw new Error("صحنه مورد نظر یافت نشد.");
      if (!avatarImage) throw new Error("تصویر آواتار یافت نشد. لطفاً ابتدا تصویر را بارگذاری کنید.");

      const keys = await getApiKeys();
      const apiKey = keys.find(k => k.provider === provider && k.isActive);

      const videoUrl = await renderVideo(renderingJob, scene.scene_text, avatarImage, apiKey, async (progress) => {
        const updatedJob = { ...renderingJob, progress };
        await saveRenderJob(updatedJob);
        setJobs(prev => prev.map(j => j.id === updatedJob.id ? updatedJob : j));
      });

      // Update status to completed
      const completedJob = {
        ...renderingJob,
        status: 'completed' as const,
        progress: 100,
        videoUrl,
        completedAt: Date.now(),
        duration: Date.now() - renderingJob.createdAt,
      };
      await saveRenderJob(completedJob);
      await loadJobs();
      onRenderComplete();

    } catch (error: any) {
      const failedJob = {
        ...job,
        status: 'failed' as const,
        error: error.message || 'خطا در رندر ویدیو',
      };
      await saveRenderJob(failedJob);
      await loadJobs();
    }
  };

  const handleRenderAll = async () => {
    setIsRenderingAll(true);
    
    // Create an array of promises for scenes that need rendering
    const renderPromises = scenes.map(async (scene) => {
      const existingJob = jobs.find(j => j.scene_id === scene.scene_id && j.status === 'completed');
      if (!existingJob) {
        await handleRenderScene(scene.scene_id);
      }
    });

    // Wait for all renders to finish
    await Promise.all(renderPromises);
    
    setIsRenderingAll(false);
  };

  const handleDownloadAll = async () => {
    const completedJobs = jobs.filter(j => j.status === 'completed' && j.videoUrl);
    if (completedJobs.length === 0) return;

    const zip = new JSZip();
    
    for (const job of completedJobs) {
      try {
        const response = await fetch(job.videoUrl!);
        const blob = await response.blob();
        zip.file(`scene_${job.scene_id}_${job.model}.mp4`, blob);
      } catch (error) {
        console.error('Failed to fetch video for zip:', error);
      }
    }

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `avatar_render_${targetModel}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getJobForScene = (sceneId: number) => {
    // Get the most recent job for this scene
    return jobs.filter(j => j.scene_id === sceneId).sort((a, b) => b.createdAt - a.createdAt)[0];
  };

  const overallProgress = jobs.length > 0 
    ? Math.round(jobs.reduce((acc, job) => acc + (job.progress || 0), 0) / scenes.length)
    : 0;

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Film className="w-6 h-6 text-emerald-500" /> داشبورد وضعیت رندر
          </h2>
          <p className="text-zinc-400 text-sm mt-1">مدل: {targetModel} | ارائه‌دهنده: {provider}</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={handleClearCache}
            className="px-4 py-2 bg-red-600/20 hover:bg-red-600/40 text-red-500 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 text-sm"
          >
            <Trash2 className="w-4 h-4" /> پاک کردن حافظه
          </button>

          <button 
            onClick={handleRenderAll}
            disabled={isRenderingAll}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 text-sm"
          >
            {isRenderingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            رندر همه صحنه‌ها
          </button>
          
          <button 
            onClick={handleDownloadAll}
            disabled={jobs.filter(j => j.status === 'completed').length === 0}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" /> دانلود ZIP
          </button>
        </div>
      </div>

      {/* Overall Progress */}
      {jobs.length > 0 && (
        <div className="mb-8 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-zinc-400">پیشرفت کلی پروژه</span>
            <span className="text-emerald-500 font-mono">{overallProgress}%</span>
          </div>
          <div className="w-full bg-zinc-900 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${overallProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Scene List */}
      <div className="space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
        {scenes.map((scene) => {
          const job = getJobForScene(scene.scene_id);
          
          return (
            <div key={scene.scene_id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-emerald-500 font-mono text-sm font-bold">SCENE {scene.scene_id}</span>
                    {job && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold
                        ${job.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' : 
                          job.status === 'rendering' ? 'bg-blue-500/20 text-blue-400 animate-pulse' :
                          job.status === 'failed' ? 'bg-red-500/20 text-red-400' :
                          'bg-zinc-800 text-zinc-400'}`}
                      >
                        {job.status}
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-400 text-sm line-clamp-1">{scene.scene_text}</p>
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  {!job || job.status === 'failed' ? (
                    <button 
                      onClick={() => handleRenderScene(scene.scene_id)}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                    >
                      {job?.status === 'failed' ? <RefreshCw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {job?.status === 'failed' ? 'تلاش مجدد' : 'رندر'}
                    </button>
                  ) : job.status === 'rendering' ? (
                    <div className="flex items-center gap-3 px-3 py-1.5 bg-zinc-900 rounded-lg border border-zinc-800">
                      <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                      <span className="text-sm font-mono text-blue-400">{Math.round(job.progress || 0)}%</span>
                    </div>
                  ) : job.status === 'completed' && job.videoUrl ? (
                    <div className="flex items-center gap-2">
                      <a 
                        href={job.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                      >
                        <Play className="w-4 h-4" /> پیش‌نمایش
                      </a>
                      <a 
                        href={job.videoUrl}
                        download={`scene_${scene.scene_id}.mp4`}
                        className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-500 rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
              
              {job?.status === 'rendering' && (
                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden mt-2">
                  <div 
                    className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${job.progress || 0}%` }}
                  ></div>
                </div>
              )}
              
              {job?.status === 'failed' && (
                <div className="mt-2 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {job.error}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

