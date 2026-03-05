import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Gamepad2, 
  ChevronRight, 
  Building2, 
  Hospital, 
  ShieldCheck, 
  UserCog,
  ArrowLeft,
  GraduationCap,
  Info,
  Activity,
  Wand2,
  Mic,
  Sparkles,
  Layout,
  Type,
  Video,
  Image as ImageIcon,
  Loader2,
  Key,
  RefreshCw
} from 'lucide-react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
import { ChatInterface } from './components/ChatInterface';
import { MediaGenerator } from './components/MediaGenerator';
import { LiveAudioSession } from './components/LiveAudioSession';
import { ScenarioStudyView } from './components/ScenarioStudyView';
import { SCENARIOS, EXPERT_INSTRUCTION, Scenario } from './constants';
import { cn } from './lib/utils';

type View = 'DASHBOARD' | 'KNOWLEDGE_HUB' | 'SIMULATOR_SELECTION' | 'SIMULATOR_SESSION' | 'MEDIA_GENERATOR';

const ICON_MAP: Record<string, any> = {
  Building2,
  Hospital,
  ShieldCheck,
  UserCog,
  Activity
};

const STATIC_SCENE_IMAGES: Record<string, string> = {
  'BUREAU': 'https://picsum.photos/seed/bureau/800/800',
  'HOSPITAL': 'https://picsum.photos/seed/hospital/800/800',
  'INSURANCE': 'https://picsum.photos/seed/insurance/800/800',
  'HEALTH_COMMISSION': 'https://picsum.photos/seed/government/800/800',
  'CONSULTANT': 'https://picsum.photos/seed/consultant/800/800'
};

export default function App() {
  const [currentView, setCurrentView] = useState<View>('DASHBOARD');
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [showLiveAudio, setShowLiveAudio] = useState(false);
  const [sceneImage, setSceneImage] = useState<string | null>(null);
  const [isGeneratingScene, setIsGeneratingScene] = useState(false);
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio?.hasSelectedApiKey) {
        const selected = await aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        setHasKey(true); // Fallback for environments without the API
      }
    };
    checkKey();
  }, []);

  const handleOpenKeySelector = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio?.openSelectKey) {
      await aistudio.openSelectKey();
      setHasKey(true); // Assume success as per guidelines
    }
  };

  const [simulatorTab, setSimulatorTab] = useState<'STUDY' | 'CHAT'>('STUDY');
  const [isGeneratingNewCase, setIsGeneratingNewCase] = useState(false);

  const handleGenerateNewCase = async () => {
    if (!selectedScenario) return;
    setIsGeneratingNewCase(true);
    try {
      const { generateNewScenario } = await import('./services/gemini');
      const newCase = await generateNewScenario(selectedScenario.role);
      
      const dynamicScenario: Scenario = {
        ...selectedScenario,
        title: newCase.title || selectedScenario.title,
        description: newCase.description || selectedScenario.description,
        systemInstruction: newCase.systemInstruction || selectedScenario.systemInstruction,
        initialMessage: newCase.initialMessage || selectedScenario.initialMessage,
        caseStudy: {
          background: newCase.background,
          challenge: newCase.challenge,
          keyPoints: newCase.keyPoints,
          expertSolution: newCase.expertSolution
        }
      };
      
      setSelectedScenario(dynamicScenario);
      setSimulatorTab('STUDY');
    } catch (error) {
      console.error("Generate New Case Error:", error);
    } finally {
      setIsGeneratingNewCase(false);
    }
  };

  const handleStartScenario = async (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setCurrentView('SIMULATOR_SESSION');
    setSimulatorTab('STUDY'); // Default to study mode
    // Use static images to avoid API calls and 403 errors
    setSceneImage(STATIC_SCENE_IMAGES[scenario.role] || 'https://picsum.photos/seed/medical/800/800');
    setIsGeneratingScene(false);
  };

  const renderDashboard = () => (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-12 text-center">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold mb-4"
        >
          <GraduationCap size={14} />
          高校医疗保险专业教学辅助平台
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight"
        >
          医保实务模拟器 <span className="text-indigo-600">Pro</span>
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-slate-500 max-w-2xl mx-auto"
        >
          集成 Gemini 3.1 智能引擎，支持联网搜索、深度思考、语音互动及多媒体素材生成，
          全方位赋能医保专业实务教学。
        </motion.p>
      </header>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {/* Knowledge Hub Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="group relative bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100 cursor-pointer overflow-hidden"
          onClick={() => setCurrentView('KNOWLEDGE_HUB')}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <BookOpen size={100} />
          </div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-indigo-200">
              <BookOpen size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">专业知识咨询</h2>
            <p className="text-slate-500 text-sm mb-6">
              支持联网搜索与深度思考模式，解答复杂的医保理论与政策问题。
            </p>
            <div className="flex items-center text-indigo-600 text-sm font-semibold gap-1 group-hover:gap-2 transition-all">
              进入咨询室 <ChevronRight size={16} />
            </div>
          </div>
        </motion.div>

        {/* Simulator Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="group relative bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100 cursor-pointer overflow-hidden"
          onClick={() => setCurrentView('SIMULATOR_SELECTION')}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Gamepad2 size={100} />
          </div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-emerald-200">
              <Gamepad2 size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">实务场景体验</h2>
            <p className="text-slate-500 text-sm mb-6">
              多角色沉浸式对话，模拟真实职场冲突与决策，支持语音输入。
            </p>
            <div className="flex items-center text-emerald-600 text-sm font-semibold gap-1 group-hover:gap-2 transition-all">
              开始模拟体验 <ChevronRight size={16} />
            </div>
          </div>
        </motion.div>

        {/* Media Generator Card */}
        <motion.div
          whileHover={{ y: -5 }}
          className="group relative bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100 cursor-pointer overflow-hidden"
          onClick={() => setCurrentView('MEDIA_GENERATOR')}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Wand2 size={100} />
          </div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-purple-200">
              <Wand2 size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">多媒体素材生成</h2>
            <p className="text-slate-500 text-sm mb-6">
              利用 Veo 3.1 生成教学视频，或使用 Gemini 3.1 生成专业配图。
            </p>
            <div className="flex items-center text-purple-600 text-sm font-semibold gap-1 group-hover:gap-2 transition-all">
              生成教学素材 <ChevronRight size={16} />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Advanced Features Section */}
      <div className="bg-slate-900 rounded-[40px] p-10 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-indigo-500/20 to-transparent pointer-events-none" />
        <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-widest mb-6 border border-indigo-500/30">
              <Sparkles size={12} />
              Gemini 2.5 Live API
            </div>
            <h2 className="text-3xl font-bold mb-4">开启 AI 语音实务对话</h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              体验低延迟的实时语音互动。你可以直接开口向 AI 专家请教，或者在模拟场景中进行口头汇报，
              就像与真实的行业导师面对面交流一样。
            </p>
            <button
              onClick={() => setShowLiveAudio(true)}
              className="group flex items-center gap-3 bg-white text-slate-900 px-8 py-4 rounded-2xl font-bold hover:bg-indigo-50 transition-all shadow-xl shadow-indigo-500/10"
            >
              <Mic className="text-indigo-600 group-hover:scale-110 transition-transform" />
              立即发起通话
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Sparkles, label: "实时语音互动", desc: "低延迟双向对话" },
              { icon: Layout, label: "多尺寸生成", desc: "支持 16:9/9:16" },
              { icon: Type, label: "语音转文字", desc: "精准识别专业术语" },
              { icon: Video, label: "Veo 视频生成", desc: "文字/图片转视频" }
            ].map((item, i) => (
              <div key={i} className="bg-white/5 border border-white/10 p-5 rounded-2xl backdrop-blur-sm">
                <item.icon className="text-indigo-400 mb-3" size={20} />
                <h4 className="text-sm font-bold mb-1">{item.label}</h4>
                <p className="text-[10px] text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <footer className="mt-20 text-center text-slate-400 text-sm flex items-center justify-center gap-4">
        <div className="flex items-center gap-1">
          <Info size={14} />
          符合中国现行医保政策框架
        </div>
        <div className="w-1 h-1 rounded-full bg-slate-300" />
        <div>版本 2.0.0 (AI Enhanced)</div>
      </footer>

      {showLiveAudio && <LiveAudioSession onClose={() => setShowLiveAudio(false)} />}
      
      {hasKey === false && (
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-96 z-50 bg-amber-600 text-white p-5 rounded-3xl shadow-2xl shadow-amber-600/20 border border-amber-500"
        >
          <div className="flex gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <Key size={24} />
            </div>
            <div>
              <h4 className="font-bold mb-1">需要配置付费 API Key</h4>
              <p className="text-xs text-amber-100 mb-4 leading-relaxed">
                为了获得最佳的实务场景画面和视频生成体验，请配置付费版 API Key。
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleOpenKeySelector}
                  className="bg-white text-amber-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-amber-50 transition-colors"
                >
                  立即配置
                </button>
                <button
                  onClick={() => setHasKey(true)}
                  className="bg-transparent border border-white/30 px-4 py-2 rounded-xl text-xs font-bold hover:bg-white/10 transition-colors"
                >
                  稍后再说
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderKnowledgeHub = () => (
    <div className="h-screen flex flex-col bg-slate-50">
      <nav className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentView('DASHBOARD')}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <BookOpen size={16} />
            </div>
            <span className="font-bold text-slate-800">医保专业知识咨询室</span>
          </div>
        </div>
      </nav>
      <div className="flex-1 max-w-4xl mx-auto w-full p-6 overflow-hidden">
        <ChatInterface 
          systemInstruction={EXPERT_INSTRUCTION}
          initialMessage="同学你好！我是你的医保专业指导老师。关于医疗保险的政策、理论或实务，你有什么想了解的吗？本咨询室支持联网搜索与深度思考模式。"
          placeholder="例如：请解释一下什么是‘门诊共济’？"
        />
      </div>
    </div>
  );

  const renderSimulatorSelection = () => (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center gap-4 mb-10">
        <button 
          onClick={() => setCurrentView('DASHBOARD')}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">选择模拟岗位</h1>
          <p className="text-slate-500">点击下方卡片，开启你的职业体验之旅</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {SCENARIOS.map((scenario) => {
          const Icon = ICON_MAP[scenario.icon];
          return (
            <motion.div
              key={scenario.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col h-full group"
              onClick={() => handleStartScenario(scenario)}
            >
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
                scenario.role === 'BUREAU' ? "bg-blue-50 text-blue-600" :
                scenario.role === 'HOSPITAL' ? "bg-rose-50 text-rose-600" :
                scenario.role === 'INSURANCE' ? "bg-amber-50 text-amber-600" :
                scenario.role === 'HEALTH_COMMISSION' ? "bg-indigo-50 text-indigo-600" :
                "bg-emerald-50 text-emerald-600"
              )}>
                <Icon size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{scenario.title}</h3>
              <p className="text-slate-500 text-sm mb-4 flex-1">{scenario.description}</p>
              
              <div className="space-y-2 mb-6">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">培养目标</p>
                <div className="flex flex-wrap gap-1">
                  {scenario.trainingObjectives.map((obj, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      {obj}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-50">
                <span className="text-xs font-medium text-slate-400">
                  {scenario.role === 'BUREAU' ? '政务实务' :
                   scenario.role === 'HOSPITAL' ? '医疗管理' :
                   scenario.role === 'INSURANCE' ? '金融理赔' : 
                   scenario.role === 'HEALTH_COMMISSION' ? '政策研究' : '咨询服务'}
                </span>
                <div className="text-indigo-600 group-hover:translate-x-1 transition-transform">
                  <ChevronRight size={20} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );

  const renderSimulatorSession = () => (
    <div className="h-screen flex flex-col bg-slate-50">
      <nav className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentView('SIMULATOR_SELECTION')}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center text-white",
              selectedScenario?.role === 'BUREAU' ? "bg-blue-600" :
              selectedScenario?.role === 'HOSPITAL' ? "bg-rose-600" :
              selectedScenario?.role === 'INSURANCE' ? "bg-amber-600" :
              "bg-emerald-600"
            )}>
              {selectedScenario && React.createElement(ICON_MAP[selectedScenario.icon], { size: 16 })}
            </div>
            <span className="font-bold text-slate-800">{selectedScenario?.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerateNewCase}
            disabled={isGeneratingNewCase}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-all disabled:opacity-50"
            title="随机生成一个新的实务案例"
          >
            <RefreshCw size={14} className={cn(isGeneratingNewCase && "animate-spin")} />
            {isGeneratingNewCase ? "生成中..." : "换个案例"}
          </button>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setSimulatorTab('STUDY')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                simulatorTab === 'STUDY' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              实务背景
            </button>
            <button
              onClick={() => setSimulatorTab('CHAT')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                simulatorTab === 'CHAT' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              互动实训
            </button>
          </div>
          <div className="w-px h-6 bg-slate-200 mx-1" />
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold border border-emerald-100">
            <ShieldCheck size={12} />
            混合实务模式
          </div>
        </div>
      </nav>
      
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Scene Visualization */}
        <div className="w-full lg:w-1/3 bg-slate-900 border-r border-slate-800 flex flex-col">
          <div className="relative aspect-video lg:aspect-square w-full overflow-hidden bg-slate-800">
            {sceneImage && (
              <motion.img 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                src={sceneImage} 
                className="w-full h-full object-cover opacity-60" 
                alt="Scene" 
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
              <div className={cn(
                "w-16 h-16 rounded-2xl flex items-center justify-center text-white mb-4 shadow-2xl",
                selectedScenario?.role === 'BUREAU' ? "bg-blue-600" :
                selectedScenario?.role === 'HOSPITAL' ? "bg-rose-600" :
                selectedScenario?.role === 'INSURANCE' ? "bg-amber-600" :
                "bg-emerald-600"
              )}>
                {selectedScenario && React.createElement(ICON_MAP[selectedScenario.icon], { size: 32 })}
              </div>
              <h3 className="text-xl font-bold text-white mb-2">{selectedScenario?.title}</h3>
              <p className="text-slate-400 text-xs">{selectedScenario?.description}</p>
            </div>
          </div>
          
          <div className="p-6 flex-1 overflow-y-auto">
            <h4 className="text-indigo-400 text-[10px] font-bold uppercase tracking-widest mb-4">实务培养目标</h4>
            <div className="space-y-4">
              {selectedScenario?.trainingObjectives.map((obj, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 text-[10px] font-bold">
                    {i + 1}
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed">{obj}</p>
                </div>
              ))}
            </div>

            {simulatorTab === 'CHAT' && (
              <div className="mt-8 p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                <p className="text-indigo-300 text-[10px] leading-relaxed italic">
                  提示：在互动模式下，你可以直接向 AI 扮演的角色发问。AI 会根据当前岗位背景与你进行无限次的对话实训。
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-hidden bg-slate-50">
          <AnimatePresence mode="wait">
            {simulatorTab === 'STUDY' ? (
              <motion.div
                key="study"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-full"
              >
                {selectedScenario && (
                  <ScenarioStudyView 
                    scenario={selectedScenario}
                    onComplete={() => setSimulatorTab('CHAT')}
                  />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-full"
              >
                {selectedScenario && (
                  <ChatInterface 
                    systemInstruction={selectedScenario.systemInstruction}
                    initialMessage={selectedScenario.initialMessage}
                    placeholder="在这里输入你的回复或发问..."
                    autoPlayVoice={true}
                    onStartVoiceCall={() => setShowLiveAudio(true)}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {showLiveAudio && selectedScenario && (
        <LiveAudioSession 
          onClose={() => setShowLiveAudio(false)} 
          customInstruction={selectedScenario.systemInstruction}
        />
      )}
    </div>
  );

  const renderMediaGenerator = () => (
    <div className="h-screen flex flex-col bg-slate-50">
      <nav className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentView('DASHBOARD')}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center text-white">
              <Wand2 size={16} />
            </div>
            <span className="font-bold text-slate-800">多媒体素材生成中心</span>
          </div>
        </div>
      </nav>
      <div className="flex-1 overflow-y-auto p-6">
        <MediaGenerator />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen font-sans">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentView}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
          className="min-h-screen"
        >
          {currentView === 'DASHBOARD' && renderDashboard()}
          {currentView === 'KNOWLEDGE_HUB' && renderKnowledgeHub()}
          {currentView === 'SIMULATOR_SELECTION' && renderSimulatorSelection()}
          {currentView === 'SIMULATOR_SESSION' && renderSimulatorSession()}
          {currentView === 'MEDIA_GENERATOR' && renderMediaGenerator()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
