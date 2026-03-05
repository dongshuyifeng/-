import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Video, Wand2, Download, Loader2, Type, Layout, Key, AlertCircle } from 'lucide-react';
import { generateImage, generateVideo } from '@/src/services/gemini';
import { cn } from '@/src/lib/utils';

export const MediaGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<'IMAGE' | 'VIDEO'>('IMAGE');
  const [videoSource, setVideoSource] = useState<'TEXT' | 'IMAGE'>('TEXT');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio?.hasSelectedApiKey) {
        const selected = await aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        setHasKey(true);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeySelector = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio?.openSelectKey) {
      await aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && mode === 'IMAGE') return;
    
    // Check key again before generating
    const aistudio = (window as any).aistudio;
    if (aistudio?.hasSelectedApiKey) {
      const selected = await aistudio.hasSelectedApiKey();
      if (!selected) {
        handleOpenKeySelector();
        return;
      }
    }

    setIsGenerating(true);
    setResultUrl(null);

    try {
      if (mode === 'IMAGE') {
        const url = await generateImage(prompt, aspectRatio, "gemini-3-pro-image-preview");
        setResultUrl(url);
      } else {
        const url = await generateVideo(prompt, selectedImage || undefined, aspectRatio as any);
        setResultUrl(url);
      }
    } catch (error: any) {
      console.error("Generation Error:", error);
      if (error.message?.includes('403') || error.status === 403) {
        setHasKey(false);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-100 max-w-4xl mx-auto">
      {hasKey === false && (
        <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-4 animate-in fade-in slide-in-from-top-4">
          <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 shrink-0">
            <Key size={20} />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-amber-900 mb-1">需要配置付费 API Key</h4>
            <p className="text-xs text-amber-700 mb-3 leading-relaxed">
              生成高质量图片和视频需要使用付费版 Gemini API。请点击下方按钮选择一个已开启计费的项目密钥。
              <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="ml-1 underline font-bold">了解计费详情</a>
            </p>
            <button
              onClick={handleOpenKeySelector}
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2"
            >
              <Key size={14} />
              选择 API Key
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Wand2 className="text-indigo-600" />
          多媒体素材生成
        </h2>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setMode('IMAGE')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              mode === 'IMAGE' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"
            )}
          >
            生成图片
          </button>
          <button
            onClick={() => setMode('VIDEO')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              mode === 'VIDEO' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"
            )}
          >
            生成视频
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          {mode === 'VIDEO' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">生成方式</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setVideoSource('TEXT')}
                  className={cn(
                    "flex-1 py-2 rounded-lg border text-xs font-medium transition-all",
                    videoSource === 'TEXT' ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500"
                  )}
                >
                  文字转视频
                </button>
                <button
                  onClick={() => setVideoSource('IMAGE')}
                  className={cn(
                    "flex-1 py-2 rounded-lg border text-xs font-medium transition-all",
                    videoSource === 'IMAGE' ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-white border-slate-200 text-slate-500"
                  )}
                >
                  图片转视频
                </button>
              </div>
            </div>
          )}

          {mode === 'VIDEO' && videoSource === 'IMAGE' && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">上传起始图片</label>
              <div className="relative group aspect-video bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center overflow-hidden">
                {selectedImage ? (
                  <>
                    <img src={selectedImage} className="w-full h-full object-cover" alt="Selected" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <label className="cursor-pointer bg-white text-slate-900 px-4 py-2 rounded-lg text-xs font-bold">更换图片</label>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6">
                    <ImageIcon className="mx-auto text-slate-300 mb-2" size={32} />
                    <p className="text-xs text-slate-400">点击上传图片作为视频起始帧</p>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
              </div>
            </div>
          )}

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">提示词 (Prompt)</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={mode === 'IMAGE' ? "描述你想要生成的图片内容..." : "描述你想要生成的视频动作..."}
              className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">比例 (Aspect Ratio)</label>
            <div className="grid grid-cols-4 gap-2">
              {(mode === 'IMAGE' ? ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'] : ['16:9', '9:16']).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={cn(
                    "py-2 rounded-lg border text-[10px] font-bold transition-all",
                    aspectRatio === ratio ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-200 text-slate-500 hover:border-indigo-200"
                  )}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || (!prompt.trim() && mode === 'IMAGE')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                生成中 (约需1-2分钟)...
              </>
            ) : (
              <>
                {mode === 'IMAGE' ? <ImageIcon size={20} /> : <Video size={20} />}
                立即生成{mode === 'IMAGE' ? '图片' : '视频'}
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-50 rounded-3xl border border-slate-200 flex flex-col items-center justify-center overflow-hidden relative min-h-[400px]">
          {resultUrl ? (
            <>
              {mode === 'IMAGE' ? (
                <img src={resultUrl} className="w-full h-full object-contain" alt="Result" />
              ) : (
                <video src={resultUrl} controls className="w-full h-full object-contain" />
              )}
              <a
                href={resultUrl}
                download={`generated-${Date.now()}`}
                className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-3 rounded-full shadow-lg text-indigo-600 hover:scale-110 transition-transform"
              >
                <Download size={20} />
              </a>
            </>
          ) : (
            <div className="text-center p-12">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-200 mx-auto mb-4 shadow-sm">
                {mode === 'IMAGE' ? <ImageIcon size={32} /> : <Video size={32} />}
              </div>
              <p className="text-slate-400 text-sm">生成结果将在此显示</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
