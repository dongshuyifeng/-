import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, User, Bot, Loader2, Globe, Brain, Volume2, Mic, MicOff, ExternalLink, Video as VideoIcon, X, Phone } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { getGeminiResponseStream, textToSpeech, transcribeAudio, getAIInstance } from '@/src/services/gemini';

interface Message {
  role: 'user' | 'model';
  content: string;
  groundingUrls?: string[];
}

interface ChatInterfaceProps {
  systemInstruction: string;
  initialMessage?: string;
  placeholder?: string;
  className?: string;
  autoPlayVoice?: boolean;
  onStartVoiceCall?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  systemInstruction,
  initialMessage,
  placeholder = "输入您的问题...",
  className,
  autoPlayVoice = false,
  onStartVoiceCall
}) => {
  const [messages, setMessages] = useState<Message[]>(
    initialMessage ? [{ role: 'model', content: initialMessage }] : []
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle initial message TTS
  useEffect(() => {
    if (autoPlayVoice && initialMessage) {
      handleTTS(initialMessage);
    }
  }, []);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedVideo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async (overrideInput?: string) => {
    const messageToSend = overrideInput || input;
    if (!messageToSend.trim() && !selectedVideo) return;

    setInput('');
    const videoToProcess = selectedVideo;
    setSelectedVideo(null);
    
    setMessages(prev => [...prev, { role: 'user', content: messageToSend || (videoToProcess ? "[视频分析请求]" : "") }]);
    setIsLoading(true);

    try {
      if (videoToProcess) {
        // Video understanding using gemini-3.1-pro-preview
        const ai = getAIInstance();
        let response;
        try {
          response = await ai.models.generateContent({
            model: "gemini-3.1-pro-preview",
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: "video/mp4",
                      data: videoToProcess.split(',')[1]
                    }
                  },
                  { text: messageToSend || "请分析这段视频中的关键信息。" }
                ]
              }
            ]
          });
        } catch (videoError: any) {
          console.warn("Pro Video Analysis failed, trying Flash fallback...", videoError);
          // Fallback to Flash (might have limited video support depending on environment, but better than nothing)
          response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite-preview",
            contents: [
              {
                parts: [
                  {
                    inlineData: {
                      mimeType: "video/mp4",
                      data: videoToProcess.split(',')[1]
                    }
                  },
                  { text: messageToSend || "请分析这段视频中的关键信息。" }
                ]
              }
            ]
          });
        }
        
        const responseText = response.text || "未能分析出视频内容。";
        setMessages(prev => [...prev, { role: 'model', content: responseText }]);
        if (autoPlayVoice) handleTTS(responseText);
      } else {
        const history = messages.map(m => ({
          role: m.role,
          parts: [{ text: m.content }]
        }));

        let fullResponse = '';
        let groundingUrls: string[] = [];
        setMessages(prev => [...prev, { role: 'model', content: '' }]);

        const stream = getGeminiResponseStream(systemInstruction, history, messageToSend, useSearch, useThinking);
        
        for await (const chunk of stream) {
          fullResponse += chunk.text || '';
          
          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (chunks) {
            const urls = chunks.map((c: any) => c.web?.uri).filter(Boolean);
            if (urls.length > 0) {
              groundingUrls = Array.from(new Set([...groundingUrls, ...urls]));
            }
          }

          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1].content = fullResponse;
            newMessages[newMessages.length - 1].groundingUrls = groundingUrls;
            return newMessages;
          });
        }
        
        if (autoPlayVoice && fullResponse) {
          handleTTS(fullResponse);
        }
      }
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [
        ...prev,
        { role: 'model', content: "抱歉，发生了错误，请稍后再试。" }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTTS = async (text: string) => {
    try {
      const base64Audio = await textToSpeech(text);
      if (base64Audio) {
        const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
        audio.play();
      }
    } catch (error) {
      console.error("TTS Error:", error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsLoading(true);
          try {
            const transcription = await transcribeAudio(base64Audio);
            if (transcription) {
              handleSend(transcription);
            }
          } catch (error) {
            console.error("Transcription Error:", error);
          } finally {
            setIsLoading(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Mic Error:", error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className={cn("flex flex-col h-full bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-200", className)}>
      {/* Header with Controls */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setUseSearch(!useSearch)}
            className={cn(
              "flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md transition-all",
              useSearch ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-500"
            )}
            title="使用 Google 搜索增强回答"
          >
            <Globe size={12} />
            联网搜索
          </button>
          <button
            onClick={() => setUseThinking(!useThinking)}
            className={cn(
              "flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md transition-all",
              useThinking ? "bg-purple-100 text-purple-700" : "bg-slate-200 text-slate-500"
            )}
            title="开启深度思考模式"
          >
            <Brain size={12} />
            深度思考
          </button>
        </div>
        <div className="text-[10px] text-slate-400 font-medium">
          {useThinking ? "Gemini 3.1 Pro (Thinking)" : "Gemini 3 Flash"}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={cn(
              "flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300",
              msg.role === 'user' ? "justify-end" : "justify-start"
            )}
          >
            <div className={cn(
              "flex max-w-[85%] gap-3",
              msg.role === 'user' ? "flex-row-reverse" : "flex-row"
            )}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-indigo-600"
              )}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className="flex flex-col gap-1">
                <div className={cn(
                  "p-3 rounded-2xl text-sm shadow-sm relative group",
                  msg.role === 'user' 
                    ? "bg-indigo-600 text-white rounded-tr-none" 
                    : "bg-white border border-slate-200 text-slate-800 rounded-tl-none"
                )}>
                  <div className="markdown-body">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  
                  {msg.role === 'model' && msg.content && (
                    <button
                      onClick={() => handleTTS(msg.content)}
                      className="absolute -right-8 top-0 p-1.5 text-slate-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="朗读回答"
                    >
                      <Volume2 size={14} />
                    </button>
                  )}
                </div>

                {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {msg.groundingUrls.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[10px] text-blue-600 hover:underline bg-blue-50 px-2 py-0.5 rounded border border-blue-100"
                      >
                        <ExternalLink size={10} />
                        来源 {i + 1}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none">
              <Loader2 className="animate-spin text-indigo-600" size={16} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        {selectedVideo && (
          <div className="mb-3 flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 animate-in slide-in-from-bottom-2">
            <div className="w-12 h-12 bg-slate-200 rounded-lg flex items-center justify-center text-slate-500 overflow-hidden">
              <VideoIcon size={20} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase">已选择视频</p>
              <p className="text-[10px] text-slate-400 truncate">准备进行 AI 分析...</p>
            </div>
            <button onClick={() => setSelectedVideo(null)} className="p-1 hover:bg-slate-200 rounded-full text-slate-400">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="relative flex items-center gap-2">
          <button
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onMouseLeave={stopRecording}
            className={cn(
              "p-3 rounded-xl transition-all shadow-sm",
              isRecording ? "bg-red-500 text-white animate-pulse" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            )}
            title="按住说话 (转文字)"
          >
            {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
          
          {onStartVoiceCall && (
            <button
              onClick={onStartVoiceCall}
              className="p-3 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all shadow-sm border border-indigo-100"
              title="开启实时语音通话"
            >
              <Phone size={18} />
            </button>
          )}

          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isRecording ? "正在倾听..." : placeholder}
              className="w-full bg-slate-100 border-none rounded-xl pl-4 pr-10 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              disabled={isLoading}
            />
            <label className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1.5 text-slate-400 hover:text-indigo-600 transition-colors">
              <VideoIcon size={18} />
              <input type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
            </label>
          </div>
          <button
            onClick={() => handleSend()}
            disabled={isLoading || (!input.trim() && !selectedVideo)}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white p-3 rounded-xl transition-colors shadow-sm"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[10px] text-slate-400 mt-2 text-center">
          由 Gemini AI 提供支持 · 支持联网搜索与深度思考
        </p>
      </div>
    </div>
  );
};
