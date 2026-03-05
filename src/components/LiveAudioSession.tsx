import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Loader2, X, Phone, PhoneOff, Sparkles } from 'lucide-react';
import { getAIInstance } from '@/src/services/gemini';
import { cn } from '@/src/lib/utils';
import { Modality } from "@google/genai";

export const LiveAudioSession: React.FC<{ onClose: () => void, customInstruction?: string }> = ({ onClose, customInstruction }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcript, setTranscript] = useState<string[]>([]);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const startSession = async () => {
    setIsConnecting(true);
    const ai = getAIInstance();

    try {
      const sessionPromise = ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: customInstruction || "你现在是一名资深的医疗保险专家。请通过语音与学生进行专业对话，解答疑问或进行实务指导。语气要亲切、专业、富有启发性。如果是中文，请用中文回答。",
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            setupAudioInput();
          },
          onmessage: async (message: any) => {
            if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
              playAudio(message.serverContent.modelTurn.parts[0].inlineData.data);
            }
            if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
              setTranscript(prev => [...prev, `AI: ${message.serverContent.modelTurn.parts[0].text}`]);
            }
            if (message.serverContent?.userContent?.parts?.[0]?.text) {
              setTranscript(prev => [...prev, `你: ${message.serverContent.userContent.parts[0].text}`]);
            }
          },
          onclose: () => {
            stopSession();
          },
          onerror: (err: any) => {
            console.error("Live API Error:", err);
            stopSession();
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (error) {
      console.error("Connection Error:", error);
      setIsConnecting(false);
    }
  };

  const setupAudioInput = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioContext = new AudioContext({ sampleRate: 16000 });
    audioContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmData = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
      }
      
      const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
      sessionRef.current?.sendRealtimeInput({
        media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
      });
    };

    source.connect(processor);
    processor.connect(audioContext.destination);
  };

  const playAudio = (base64Data: string) => {
    const audioData = atob(base64Data);
    const arrayBuffer = new ArrayBuffer(audioData.length);
    const view = new Uint8Array(arrayBuffer);
    for (let i = 0; i < audioData.length; i++) {
      view[i] = audioData.charCodeAt(i);
    }

    const audioContext = audioContextRef.current || new AudioContext({ sampleRate: 24000 });
    audioContext.decodeAudioData(arrayBuffer, (buffer) => {
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start();
    });
  };

  const stopSession = () => {
    sessionRef.current?.close();
    processorRef.current?.disconnect();
    audioContextRef.current?.close();
    setIsActive(false);
    setIsConnecting(false);
  };

  useEffect(() => {
    return () => stopSession();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-6">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[80vh]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Sparkles size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg">AI 语音实务对话</h3>
              <p className="text-xs text-indigo-100">Gemini 2.5 Live API · 低延迟互动</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
          {transcript.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
              <div className={cn(
                "w-24 h-24 rounded-full flex items-center justify-center border-4",
                isActive ? "border-indigo-500 animate-pulse bg-indigo-50" : "border-slate-200 bg-white"
              )}>
                {isActive ? <Mic size={40} className="text-indigo-600" /> : <MicOff size={40} />}
              </div>
              <p className="text-sm font-medium">
                {isConnecting ? "正在建立连接..." : isActive ? "正在倾听，请开始对话" : "点击下方按钮开始通话"}
              </p>
            </div>
          ) : (
            transcript.map((line, i) => (
              <div key={i} className={cn(
                "p-3 rounded-xl text-sm shadow-sm",
                line.startsWith('AI:') ? "bg-white text-slate-800 border border-slate-200 self-start max-w-[80%]" : "bg-indigo-600 text-white self-end ml-auto max-w-[80%]"
              )}>
                {line.replace(/^(AI:|你:)\s*/, '')}
              </div>
            ))
          )}
        </div>

        <div className="p-8 border-t border-slate-100 bg-white flex justify-center">
          {!isActive ? (
            <button
              onClick={startSession}
              disabled={isConnecting}
              className="flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-8 py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 transition-all scale-110"
            >
              {isConnecting ? <Loader2 className="animate-spin" size={24} /> : <Phone size={24} />}
              {isConnecting ? "正在连接..." : "开始语音通话"}
            </button>
          ) : (
            <button
              onClick={stopSession}
              className="flex items-center gap-3 bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-2xl font-bold shadow-lg shadow-red-200 transition-all scale-110"
            >
              <PhoneOff size={24} />
              结束通话
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
