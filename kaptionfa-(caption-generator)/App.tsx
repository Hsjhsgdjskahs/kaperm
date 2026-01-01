import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Wand2, Image as ImageIcon, Video as VideoIcon, MessageSquare, Mic, Download, History, Trash2, Menu, RefreshCw, Settings, FileText, Briefcase, Mail, Lightbulb, Clapperboard, MonitorPlay, WifiOff, Maximize, Minimize, Palette, Volume2, Key, Search, Copy, Check, Info, Loader2, Languages, Command, Bookmark, Share2, Sun, Moon, Sliders, Play, RotateCcw, Crop, Type, Upload, Grid, LayoutTemplate, PenTool, Eye, EyeOff, Save, MoreHorizontal, ArrowUp, QrCode, Music, Scissors, Film, Layers, Brush, Speaker, Radio, User, Shield, Zap, Keyboard, BarChart2, Activity, Film as FilmIcon, Edit3, Camera, Frame, Users, FileJson, ThumbsUp, ThumbsDown, LogOut, Globe } from 'lucide-react';
import { Tone, Platform, TextLength, ImageStyle, ChatPersona, MediaData, GeneratedCaption, AspectRatio, ImageSize, ChatMessage, HistoryItem, EmojiDensity, CallToAction, ToolType, AppTheme, UserSettings, SavedPrompt, TargetLanguage, ImageFilter, VideoAnalysis, AudioType, DirectorProject, StoryboardFrame } from './types';
import { fileToBase64, extractFramesFromVideo, playSound, triggerHaptic, parseMarkdown, downloadText, readFileAsText, applyImageFilters, generateQRCodeURL, playAudioBuffer, generateEDL, extractColors } from './utils';
import { generateCaption, generateImage, editImage, generateVideo, sendChatMessage, generateToolContent, enhancePrompt, analyzeVideoForEditing, generateAudio, transcribeAudio } from './services/geminiService';
import UploadArea from './components/UploadArea';
import ResultCard from './components/ResultCard';

type Tab = 'caption' | 'image' | 'video' | 'audio' | 'chat' | 'tools';

// --- Visualizer Component ---
const AudioVisualizer = ({ isPlaying }: { isPlaying: boolean }) => {
    return (
        <div className="flex items-center justify-center gap-1 h-12 w-full max-w-xs mx-auto bg-slate-900/50 rounded-xl px-4 overflow-hidden backdrop-blur-sm border border-white/5">
            {[...Array(12)].map((_, i) => (
                <div key={i} className={`w-1.5 bg-gradient-to-t from-indigo-500 to-cyan-400 rounded-full transition-all duration-100 ${isPlaying ? 'animate-[bounce_1s_infinite]' : 'h-1.5'}`} style={{ height: isPlaying ? `${Math.random() * 80 + 20}%` : '20%', animationDelay: `${i * 0.05}s` }}></div>
            ))}
        </div>
    );
};

// --- Helper Components ---

const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error' | 'info', onClose: () => void }) => {
    useEffect(() => { const timer = setTimeout(onClose, 5000); return () => clearTimeout(timer); }, []);
    return (
        <div className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 px-6 py-4 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] z-[100] flex items-center gap-3 animate-fade-in-up border backdrop-blur-2xl max-w-md w-full justify-between ${type === 'error' ? 'bg-red-950/90 border-red-500/50 text-red-100' : type === 'success' ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-100' : 'bg-slate-900/90 border-indigo-500/50 text-indigo-100'}`}>
            <div className="flex items-center gap-3">
                {type === 'success' && <Check size={18} className="shrink-0"/>}
                {type === 'error' && <X size={18} className="shrink-0"/>}
                {type === 'info' && <Info size={18} className="shrink-0"/>}
                <span className="text-sm font-medium break-words text-right" dir="auto">{message}</span>
            </div>
            <button onClick={onClose}><X size={14} className="opacity-50 hover:opacity-100"/></button>
        </div>
    );
};

const ShortcutsModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
    if(!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-900/90 border border-white/10 rounded-3xl p-8 w-full max-w-sm animate-scale-in shadow-2xl" onClick={e=>e.stopPropagation()}>
                <h3 className="font-bold text-xl mb-6 flex items-center gap-2 text-white"><Keyboard size={24} className="text-indigo-400"/> میانبرهای صفحه کلید</h3>
                <div className="space-y-4 text-sm text-slate-300">
                    <div className="flex justify-between border-b border-white/5 pb-2"><span>باز کردن فرمان‌ها</span><kbd className="bg-slate-800 border border-white/10 px-2 py-1 rounded-lg font-mono text-xs">Ctrl + K</kbd></div>
                    <div className="flex justify-between border-b border-white/5 pb-2"><span>بستن پنجره‌ها</span><kbd className="bg-slate-800 border border-white/10 px-2 py-1 rounded-lg font-mono text-xs">Esc</kbd></div>
                </div>
            </div>
        </div>
    );
}

const SettingsModal = ({ isOpen, onClose, settings, setSettings }: { isOpen: boolean, onClose: () => void, settings: UserSettings, setSettings: React.Dispatch<React.SetStateAction<UserSettings>> }) => {
    if(!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-slate-900 border border-white/10 rounded-3xl w-full max-w-md animate-scale-in shadow-2xl overflow-hidden flex flex-col max-h-[85vh]" onClick={e=>e.stopPropagation()}>
                <div className="p-5 border-b border-white/10 flex justify-between items-center bg-slate-950">
                    <h3 className="font-bold text-lg flex items-center gap-2"><Settings size={20} className="text-indigo-400"/> تنظیمات</h3>
                    <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-white"/></button>
                </div>
                <div className="p-6 overflow-y-auto space-y-6 custom-scrollbar">
                     <div>
                         <label className="text-xs font-bold text-slate-400 mb-3 block">ظاهر برنامه</label>
                         <div className="grid grid-cols-5 gap-2">
                             {Object.values(AppTheme).map(t => (
                                 <button key={t} onClick={()=>setSettings({...settings, theme: t})} className={`h-8 rounded-full border-2 transition-transform hover:scale-110 ${settings.theme === t ? 'border-white scale-110' : 'border-transparent'}`} style={{backgroundColor: `var(--color-${t})`, background: t==='indigo' ? '#4f46e5' : t==='rose' ? '#e11d48' : t==='emerald' ? '#059669' : t==='amber' ? '#d97706' : t==='violet' ? '#7c3aed' : t==='slate' ? '#475569' : t==='sky' ? '#0284c7' : t==='lime' ? '#65a30d' : '#c026d3'}}></button>
                             ))}
                         </div>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-400 mb-3 block">زبان هدف خروجی</label>
                         <select value={settings.targetLanguage} onChange={e=>setSettings({...settings, targetLanguage: e.target.value as any})} className="w-full bg-slate-800 border border-white/10 rounded-xl p-3 text-sm outline-none focus:border-indigo-500">
                             {Object.values(TargetLanguage).map(l => <option key={l} value={l}>{l}</option>)}
                         </select>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-400 mb-3 block flex items-center gap-2"><Globe size={14}/> آدرس پروکسی (Base URL)</label>
                         <input type="text" value={settings.baseUrl || ''} onChange={e=>setSettings({...settings, baseUrl: e.target.value})} placeholder="https://generativelanguage.googleapis.com (پیش‌فرض)" className="w-full bg-slate-800 border border-white/10 rounded-xl p-3 text-sm outline-none focus:border-indigo-500 font-mono text-left" dir="ltr"/>
                         <p className="text-[10px] text-slate-500 mt-1">برای استفاده بدون VPN، آدرس پروکسی معتبر وارد کنید.</p>
                     </div>
                     <div>
                         <label className="text-xs font-bold text-slate-400 mb-3 block flex items-center gap-2"><Key size={14}/> کلید API جمنای (اختیاری)</label>
                         <input type="password" value={settings.apiKey || ''} onChange={e=>setSettings({...settings, apiKey: e.target.value})} placeholder="کلید را اینجا وارد کنید" className="w-full bg-slate-800 border border-white/10 rounded-xl p-3 text-sm outline-none focus:border-indigo-500 font-mono"/>
                     </div>
                </div>
            </div>
        </div>
    )
}

const PromptLibraryModal = ({ isOpen, onClose, onLoadPrompt, savedPrompts }: { isOpen: boolean, onClose: () => void, onLoadPrompt: (p: SavedPrompt) => void, savedPrompts: SavedPrompt[] }) => {
    if(!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
             <div className="bg-slate-900/90 border border-white/10 rounded-3xl p-6 w-full max-w-2xl animate-scale-in shadow-2xl h-[70vh] flex flex-col" onClick={e=>e.stopPropagation()}>
                <h3 className="font-bold text-xl mb-4 flex items-center gap-2"><Bookmark className="text-pink-400"/> کتابخانه پرامپت‌ها</h3>
                <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3 p-1">
                    {savedPrompts.length === 0 ? <div className="col-span-2 text-center text-slate-500 py-10">خالی!</div> : savedPrompts.map(p => (
                        <div key={p.id} onClick={()=>{onLoadPrompt(p); onClose();}} className="bg-slate-800/50 p-4 rounded-xl border border-white/5 cursor-pointer hover:bg-slate-700/50 transition">{p.title}</div>
                    ))}
                </div>
             </div>
        </div>
    )
}

const CommandPalette = ({ isOpen, onClose, onAction }: { isOpen: boolean, onClose: () => void, onAction: (t: Tab) => void }) => {
    if(!isOpen) return null;
    const commands = [{ id: 'caption', label: 'تولید کپشن', icon: Sparkles }, { id: 'image', label: 'ساخت تصویر', icon: ImageIcon }, { id: 'video', label: 'ساخت ویدیو', icon: VideoIcon }, { id: 'audio', label: 'استودیو صدا', icon: Music }, { id: 'chat', label: 'چت هوشمند', icon: MessageSquare }, { id: 'tools', label: 'ابزارها', icon: Briefcase }];
    return (
        <div className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20" onClick={onClose}>
            <div className="w-full max-w-xl bg-slate-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-scale-in" onClick={e=>e.stopPropagation()}>
                <div className="p-4 border-b border-white/5 flex items-center gap-3"><Search className="text-slate-500"/><input autoFocus placeholder="جستجو..." className="bg-transparent text-white w-full outline-none" /></div>
                <div className="p-2">{commands.map(cmd => (<button key={cmd.id} onClick={()=>{onAction(cmd.id as Tab); onClose();}} className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-indigo-600/20 text-slate-400"><cmd.icon size={18} /><span>{cmd.label}</span></button>))}</div>
            </div>
        </div>
    )
};

// --- Main App ---

const App: React.FC = () => {
  const [settings, setSettings] = useState<UserSettings>({ 
      theme: AppTheme.INDIGO, 
      soundEnabled: true, 
      hapticEnabled: true, 
      fontSize: 'base', 
      ttsSpeed: 1, 
      creativity: 1, 
      zenMode: false, 
      targetLanguage: TargetLanguage.PERSIAN, 
      customBg: undefined, 
      safetyFilter: 'block_some', 
      batterySaver: false,
      apiKey: "AIzaSyAksxhgQe6Ts7W_W2G37bngIoJqm-bd4MM", 
      baseUrl: ""
  });
  const [activeTab, setActiveTab] = useState<Tab>('caption');
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isPromptLibOpen, setIsPromptLibOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'|'info'} | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showConfetti, setShowConfetti] = useState(false);
  const btnClass = "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-indigo-500/40 active:translate-y-0 active:scale-95";

  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  
  const [media, setMedia] = useState<MediaData | null>(null);
  const [capTone, setCapTone] = useState<Tone>(Tone.INSTAGRAM);
  const [capPlatform, setCapPlatform] = useState<Platform>(Platform.INSTAGRAM);
  const [capLength, setCapLength] = useState<TextLength>(TextLength.MEDIUM);
  const [capDensity, setCapDensity] = useState<EmojiDensity>(EmojiDensity.STANDARD);
  const [capCTA, setCapCTA] = useState<CallToAction>(CallToAction.NONE);
  const [extractText, setExtractText] = useState(false);
  const [capPrompt, setCapPrompt] = useState('');
  const [captionResult, setCaptionResult] = useState<GeneratedCaption | null>(null);

  const [imgMode, setImgMode] = useState<'generate' | 'edit'>('generate');
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgNegPrompt, setImgNegPrompt] = useState('');
  const [imgStyle, setImgStyle] = useState<ImageStyle>(ImageStyle.NONE);
  const [imgBase, setImgBase] = useState<string | null>(null);
  const [genImgUrl, setGenImgUrl] = useState<string | null>(null);
  const [imgAspect, setImgAspect] = useState<AspectRatio>(AspectRatio.SQUARE);
  const [imgSize, setImgSize] = useState<ImageSize>(ImageSize.R_1K);
  const [showCanvas, setShowCanvas] = useState(false);
  const [imgFilters, setImgFilters] = useState<ImageFilter>({ brightness: 100, contrast: 100, grayscale: 0, sepia: 0, blur: 0, rotation: 0, scaleX: 1, scaleY: 1, hue: 0, saturate: 100 });
  const [extractedColors, setExtractedColors] = useState<string[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vidMode, setVidMode] = useState<'generate' | 'director'>('generate');
  const [vidPrompt, setVidPrompt] = useState('');
  const [vidBase, setVidBase] = useState<string | null>(null);
  const [vidAspect, setVidAspect] = useState<'16:9' | '9:16'>('16:9');
  const [vidRes, setVidRes] = useState<'720p' | '1080p'>('720p');
  const [genVidUrl, setGenVidUrl] = useState<string | null>(null);
  const [videoFrames, setVideoFrames] = useState<string[]>([]);
  const [directorProject, setDirectorProject] = useState<DirectorProject>({ analysis: null, narrationAudio: null, musicAudio: null, thumbnailUrl: null });
  const [directorTab, setDirectorTab] = useState<'dashboard' | 'storyboard' | 'script'>('dashboard');

  const [audioPrompt, setAudioPrompt] = useState('');
  const [audioType, setAudioType] = useState<AudioType>(AudioType.SPEECH);
  const [audioVoice, setAudioVoice] = useState('Kore');
  const [genAudioBuffer, setGenAudioBuffer] = useState<ArrayBuffer | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatPersona, setChatPersona] = useState<ChatPersona>(ChatPersona.ASSISTANT);
  const [chatFile, setChatFile] = useState<{name: string, data: string, type: string} | null>(null);

  const [toolType, setToolType] = useState<ToolType>(ToolType.BIO);
  const [toolInput, setToolInput] = useState('');
  const [toolResult, setToolResult] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [isListening, setIsListening] = useState(false);

  const startListening = (setter: (s:string)=>void) => {
      if (!('webkitSpeechRecognition' in window)) return showToast("مرورگر شما پشتیبانی نمی‌کند", "error");
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.lang = "fa-IR";
      recognition.start();
      setIsListening(true);
      recognition.onresult = (event: any) => { setter(event.results[0][0].transcript); setIsListening(false); };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
  };
  const toggleFullscreen = () => { if (!document.fullscreenElement) { document.documentElement.requestFullscreen().catch((err) => {}); } else { if (document.exitFullscreen) document.exitFullscreen(); } };
  const themeColors: Record<string, string> = { indigo: '#4f46e5', rose: '#e11d48', emerald: '#059669', amber: '#d97706', violet: '#7c3aed', slate: '#475569', sky: '#0284c7', lime: '#65a30d', fuchsia: '#c026d3' };
  const themeStyle = { backgroundColor: themeColors[settings.theme] || themeColors.indigo };

  useEffect(() => {
    try {
        const savedHist = localStorage.getItem('kaptionfa_history');
        const savedSet = localStorage.getItem('kaptionfa_settings');
        const savedPromptsLocal = localStorage.getItem('kaptionfa_prompts');
        const savedProj = sessionStorage.getItem('kaptionfa_director');
        if (savedHist) setHistoryItems(JSON.parse(savedHist));
        if (savedSet) {
            const parsed = JSON.parse(savedSet);
            if(!parsed.apiKey) parsed.apiKey = "AIzaSyAksxhgQe6Ts7W_W2G37bngIoJqm-bd4MM";
            setSettings(parsed);
        }
        if (savedPromptsLocal) setSavedPrompts(JSON.parse(savedPromptsLocal));
        if (savedProj) setDirectorProject(JSON.parse(savedProj));
    } catch(e) {
        console.error("Error loading local storage", e);
    }

    const handleKey = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.key === 'k') { e.preventDefault(); setIsCmdOpen(prev => !prev); }
        if (e.key === 'Escape') { setIsCmdOpen(false); setSettingsOpen(false); setIsPromptLibOpen(false); setShowCanvas(false); setIsShortcutsOpen(false); }
        if (e.key === '?') { setIsShortcutsOpen(true); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => { localStorage.setItem('kaptionfa_settings', JSON.stringify(settings)); localStorage.setItem('kaptionfa_prompts', JSON.stringify(savedPrompts)); }, [settings, savedPrompts]);
  useEffect(() => { if(showCanvas && canvasRef.current && (genImgUrl || imgBase)) { const img = new Image(); img.src = genImgUrl || `data:image/jpeg;base64,${imgBase}`; img.crossOrigin = "anonymous"; img.onload = () => { applyImageFilters(canvasRef.current!, img, imgFilters); if(!extractedColors.length) extractColors(img.src).then(setExtractedColors); }; } }, [showCanvas, imgFilters, genImgUrl, imgBase]);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'info') => { setToast({msg, type}); if(type === 'success') { playSound('success', settings.soundEnabled); setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3000); } if(type === 'error') playSound('error', settings.soundEnabled); };
  
  const addToHistory = (type: HistoryItem['type'], content: string, thumb?: string) => { 
      const newItem: HistoryItem = { id: Date.now().toString(), type, content, thumbnail: thumb, timestamp: Date.now() }; 
      let updated = [newItem, ...historyItems].slice(0, 50); 
      setHistoryItems(updated); 
      
      try {
          localStorage.setItem('kaptionfa_history', JSON.stringify(updated)); 
      } catch (e) {
          console.warn("Storage quota exceeded, trying to trim history...");
          try {
             // Aggressively trim to last 10 items if quota is full
             updated = updated.slice(0, 10);
             localStorage.setItem('kaptionfa_history', JSON.stringify(updated));
             setHistoryItems(updated);
          } catch(e2) {
             console.error("Could not save history even after trimming", e2);
             showToast("حافظه مرورگر پر شده است. تاریخچه ذخیره نشد.", "error");
          }
      }
  };
  
  const savePrompt = (text: string, category: SavedPrompt['category']) => { if(!text) return; const newPrompt: SavedPrompt = { id: Date.now().toString(), title: text.slice(0, 20) + '...', text, category, timestamp: Date.now() }; setSavedPrompts([newPrompt, ...savedPrompts]); showToast("پرامپت ذخیره شد", "success"); }
  const handleMagicEnhance = async (setInput: (s: string) => void, input: string) => { if(!input) return showToast("ابتدا متنی بنویسید", "error"); setIsProcessing(true); triggerHaptic(settings.hapticEnabled); try { const enhanced = await enhancePrompt(input, settings.apiKey, settings.baseUrl); setInput(enhanced); showToast("پرامپت جادویی شد! ✨", "success"); } catch(e: any) { showToast(e.message || "خطا در ارتباط", "error"); } setIsProcessing(false); };
  
  const handleCopy = (text: string) => {
    if(!text) return;
    navigator.clipboard.writeText(text);
    showToast("کپی شد", "success");
  };

  const handleCaption = async () => {
      if(!media) return;
      setIsProcessing(true); setLoadingMsg("در حال تحلیل و نوشتن...");
      try {
          let mime = media.mimeType || 'image/jpeg';
          if (media.type === 'video') mime = 'image/jpeg';
          else if (media.type === 'audio') mime = 'audio/mp3';

          const res = await generateCaption(
              media.base64Parts!, 
              mime,
              capTone, capPlatform, capLength, capDensity, capCTA, extractText, settings.targetLanguage, capPrompt, settings.apiKey, settings.creativity, settings.baseUrl
          );
          setCaptionResult(res);
          addToHistory('caption', res.caption_fa, media.previewUrl);
          showToast("کپشن آماده شد", "success");
      } catch(e: any) { console.error(e); showToast(e.message || "خطا در تولید", "error"); }
      setIsProcessing(false);
  };

  const handleImage = async () => { setIsProcessing(true); setLoadingMsg("در حال نقاشی..."); try { let b64 = ''; if(imgMode === 'generate') { b64 = await generateImage(imgPrompt, imgStyle, imgNegPrompt, imgAspect, imgSize, settings.apiKey, settings.baseUrl); } else { if(!imgBase) throw new Error("تصویر پایه را آپلود کنید"); b64 = await editImage(imgBase, imgPrompt, settings.apiKey, settings.baseUrl); } const url = `data:image/png;base64,${b64}`; setGenImgUrl(url); addToHistory('image', url, url); showToast("تصویر ساخته شد", "success"); } catch(e: any) { showToast(e.message || "خطا در ساخت تصویر", "error"); } setIsProcessing(false); };
  
  const handleGenerateCover = async (prompt: string, style: ImageStyle = ImageStyle.CINEMATIC, aspectRatio: AspectRatio = AspectRatio.LANDSCAPE_16_9): Promise<string> => {
      try {
          const b64 = await generateImage(prompt, style, "", aspectRatio, ImageSize.R_1K, settings.apiKey, settings.baseUrl);
          const url = `data:image/png;base64,${b64}`;
          addToHistory('image', url, url);
          return url;
      } catch(e: any) { throw e; }
  }

  const handleDirectorAnalysis = async () => { if (videoFrames.length === 0) return showToast("ابتدا ویدیو آپلود کنید", "error"); setIsProcessing(true); setLoadingMsg("کارگردان در حال آنالیز صحنه‌ها..."); try { const analysis = await analyzeVideoForEditing(videoFrames, vidPrompt, settings.apiKey, settings.baseUrl); setDirectorProject(prev => ({ ...prev, analysis })); showToast("آنالیز انجام شد!", "success"); } catch(e: any) { showToast(e.message || "خطا در آنالیز", "error"); } setIsProcessing(false); };
  
  const handleGenerateStoryboardImage = async (frame: StoryboardFrame) => { setIsProcessing(true); setLoadingMsg("رسم استوری‌برد..."); try { const b64 = await generateImage(frame.prompt, ImageStyle.SKETCH, "", AspectRatio.LANDSCAPE_16_9, ImageSize.R_1K, settings.apiKey, settings.baseUrl); const newUrl = `data:image/png;base64,${b64}`; setDirectorProject(prev => { if (!prev.analysis?.storyboard) return prev; const newBoard = prev.analysis.storyboard.map(f => f.id === frame.id ? { ...f, imageUrl: newUrl } : f); return { ...prev, analysis: { ...prev.analysis, storyboard: newBoard } }; }); showToast("فریم طراحی شد", "success"); } catch(e: any) { showToast(e.message || "خطا", "error"); } setIsProcessing(false); };
  
  const handleDirectorMusic = async () => {
    if(!directorProject.analysis?.music_mood) return;
    setIsProcessing(true);
    setLoadingMsg("آهنگ‌سازی هوشمند...");
    try {
        const prompt = `Generate a ${directorProject.analysis.music_mood} background music track or ambience.`;
        const buffer = await generateAudio(
            prompt,
            AudioType.SOUND_EFFECT, 
            'Kore', 
            settings.apiKey,
            settings.baseUrl
        );
        setDirectorProject(prev => ({...prev, musicAudio: buffer}));
        showToast("موسیقی پس‌زمینه تولید شد", "success");
    } catch(e: any) {
        showToast("خطا در تولید موسیقی", "error");
    }
    setIsProcessing(false);
  };

  const handleVideo = async () => { if (vidMode === 'director') { handleDirectorAnalysis(); return; } setIsProcessing(true); setLoadingMsg("تولید ویدیو با Veo..."); try { const win = window as any; if (win.aistudio && !settings.apiKey) { const hasKey = await win.aistudio.hasSelectedApiKey(); if (!hasKey) await win.aistudio.openSelectKey(); } const url = await generateVideo(vidPrompt, vidAspect, vidRes, vidBase || undefined, settings.apiKey, settings.baseUrl); setGenVidUrl(url); addToHistory('video', url); showToast("ویدیو آماده شد!", "success"); } catch(e: any) { showToast(e.message || "خطا در ساخت ویدیو", "error"); } setIsProcessing(false); };
  
  const handleAudio = async () => { if(audioType === AudioType.TRANSCRIPTION) { if(!media || media.type !== 'audio') return showToast("فایل صوتی آپلود کنید", "error"); setIsProcessing(true); setLoadingMsg("در حال تبدیل صدا به متن..."); try { const txt = await transcribeAudio(media.base64Parts![0], media.mimeType!, settings.apiKey, settings.baseUrl); setTranscribedText(txt); addToHistory('audio', txt.slice(0, 50) + "..."); showToast("انجام شد", "success"); } catch(e: any) { showToast(e.message || "خطا", "error"); } setIsProcessing(false); return; } if(!audioPrompt) return; setIsProcessing(true); setLoadingMsg("تولید صدا..."); try { const buffer = await generateAudio(audioPrompt, audioType, audioVoice, settings.apiKey, settings.baseUrl); setGenAudioBuffer(buffer); addToHistory('audio', audioPrompt); showToast("صدا تولید شد", "success"); } catch(e: any) { showToast(e.message || "خطا در تولید صدا", "error"); } setIsProcessing(false); };
  
  const handleChat = async () => { if(!chatInput.trim() && !chatFile) return; const msg = { role: 'user', text: chatInput, timestamp: Date.now() } as ChatMessage; setChatHistory(prev => [...prev, msg]); setChatInput(''); setChatFile(null); setIsProcessing(true); try { const historyForApi = chatHistory.map(m => ({ role: m.role, parts: [{ text: m.text }] })); const sys = `You are a ${chatPersona}. Language: ${settings.targetLanguage}.`; const files = chatFile ? [{mimeType: chatFile.type, data: chatFile.data}] : []; const text = await sendChatMessage(historyForApi, msg.text, sys, files, settings.apiKey, settings.creativity, settings.baseUrl); setChatHistory(prev => [...prev, { role: 'model', text, timestamp: Date.now() }]); } catch(e: any) { showToast(e.message || "خطا در ارتباط", "error"); } setIsProcessing(false); };

  const handleTool = async () => {
      if(!toolInput) return;
      setIsProcessing(true); setLoadingMsg("اجرای ابزار...");
      try {
          const res = await generateToolContent(toolType, toolInput, settings.targetLanguage, settings.apiKey, settings.baseUrl);
          setToolResult(res);
          addToHistory('tool', res.slice(0, 30)+"...");
      } catch(e: any) { showToast("خطا", "error"); }
      setIsProcessing(false);
  }

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden flex flex-row text-${settings.fontSize} relative`} style={{ backgroundImage: settings.customBg ? `url(${settings.customBg})` : undefined, backgroundSize: 'cover' }}>
      {!settings.customBg && !settings.zenMode && ( <> <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] mix-blend-screen animate-pulse pointer-events-none"></div> <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[100px] mix-blend-screen animate-pulse delay-1000 pointer-events-none"></div> <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-fuchsia-600/10 rounded-full blur-[130px] mix-blend-screen pointer-events-none"></div> </> )}
      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <CommandPalette isOpen={isCmdOpen} onClose={() => setIsCmdOpen(false)} onAction={setActiveTab} />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      <SettingsModal isOpen={isSettingsOpen} onClose={()=>setSettingsOpen(false)} settings={settings} setSettings={setSettings} />
      <PromptLibraryModal isOpen={isPromptLibOpen} onClose={()=>setIsPromptLibOpen(false)} savedPrompts={savedPrompts} onLoadPrompt={(p)=>{ if(p.category==='image') setImgPrompt(p.text); else if(p.category==='video') setVidPrompt(p.text); else if(p.category==='audio') setAudioPrompt(p.text); else setCapPrompt(p.text); }} />
      {showConfetti && <div className="fixed inset-0 pointer-events-none z-[100] flex justify-center items-start pt-20"><div className="text-6xl animate-bounce">🎉✨🎬</div></div>}

      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-slate-900/40 backdrop-blur-xl border-r border-white/5 transition-all duration-300 flex flex-col z-40 hidden md:flex`}>
          <div className="p-6 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20"><Sparkles size={24} className="text-white"/></div>
              {isSidebarOpen && <h1 className="font-black text-xl tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">KaptionFa</h1>}
          </div>
          <div className="flex-1 px-3 space-y-2 overflow-y-auto custom-scrollbar">
              {[{ id: 'caption', icon: Sparkles, label: 'کپشن هوشمند' }, { id: 'image', icon: ImageIcon, label: 'استودیو تصویر' }, { id: 'video', icon: VideoIcon, label: 'استودیو ویدیو' }, { id: 'audio', icon: Music, label: 'استودیو صدا' }, { id: 'chat', icon: MessageSquare, label: 'چت هوشمند' }, { id: 'tools', icon: Briefcase, label: 'جعبه ابزار' }].map((item) => (
                  <button key={item.id} onClick={() => { setActiveTab(item.id as Tab); playSound('click', settings.soundEnabled); }} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${activeTab === item.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 hover:scale-[1.02]' : 'text-slate-400 hover:bg-white/5 hover:text-white hover:translate-x-1'}`}>
                      <item.icon size={20} className={activeTab === item.id ? 'animate-pulse' : ''}/> {isSidebarOpen && <span className="font-bold text-sm">{item.label}</span>}
                  </button>
              ))}
          </div>
          <div className="p-4 border-t border-white/5 space-y-2">
               <button onClick={()=>setSidebarOpen(!isSidebarOpen)} className="p-2 w-full flex justify-center text-slate-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors hover:scale-105 active:scale-95"><Menu size={20}/></button>
               <button onClick={()=>setSettingsOpen(true)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-slate-400 hover:bg-white/5 hover:text-white hover:translate-x-1 ${!isSidebarOpen && 'justify-center'}`}><Settings size={20}/> {isSidebarOpen && <span>تنظیمات</span>}</button>
          </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
          <div className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-slate-900/30 backdrop-blur-md z-30">
               <div className="flex items-center gap-4 md:hidden"><div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center"><Sparkles size={16}/></div></div>
               <div className="flex-1 max-w-xl mx-auto hidden md:block"><div className="relative group" onClick={()=>setIsCmdOpen(true)}><Search className="absolute right-3 top-2.5 text-slate-500 group-hover:text-indigo-400 transition" size={18}/><input type="text" readOnly placeholder="جستجو یا اجرای دستور (Ctrl+K)..." className="w-full bg-slate-800/50 border border-white/5 rounded-xl py-2 pr-10 pl-4 text-sm text-slate-300 focus:outline-none cursor-pointer hover:bg-slate-800/80 transition-colors"/></div></div>
               <div className="flex items-center gap-3"> {!isOnline && <span className="text-xs text-red-400 font-bold flex items-center gap-1 bg-red-900/20 px-2 py-1 rounded-lg border border-red-500/20"><WifiOff size={14}/> آفلاین</span>} <button onClick={toggleFullscreen} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all hover:scale-110 active:scale-95"><Maximize size={20}/></button> <button onClick={()=>setIsPromptLibOpen(true)} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all hover:scale-110 active:scale-95"><Bookmark size={20}/></button> </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
             <div className={`max-w-5xl mx-auto pb-20 ${settings.zenMode ? 'mt-10' : ''}`}>
                 {activeTab === 'caption' && (
                     <div className="animate-fade-in-up space-y-8">
                         {!media ? (
                            <UploadArea onFileSelect={async (f) => { setIsProcessing(true); try { const b64 = await fileToBase64(f); let type: any = 'image'; let parts = [b64]; if(f.type.startsWith('video')) { type='video'; parts = await extractFramesFromVideo(f); } if(f.type.startsWith('audio')) { type='audio'; } setMedia({file: f, previewUrl: URL.createObjectURL(f), type, base64Parts: parts, mimeType: f.type}); } catch(e) { showToast("خطا در فایل", "error"); } setIsProcessing(false); }} isLoading={isProcessing} />
                         ) : (
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                 <div className="space-y-4">
                                     <div className="bg-slate-800/50 border border-white/10 rounded-3xl p-4 relative group backdrop-blur-sm shadow-xl aspect-square flex items-center justify-center">
                                        <button onClick={() => { setMedia(null); setCaptionResult(null); }} className="absolute top-4 right-4 bg-red-500/80 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 hover:bg-red-600 hover:scale-110 hover:rotate-12 active:scale-95"><Trash2 size={18}/></button>
                                        {media.type === 'video' ? <video src={media.previewUrl} controls className="max-h-full rounded-2xl shadow-2xl"/> : media.type === 'audio' ? <div className="text-center"><Mic className="text-indigo-400 mx-auto mb-2 animate-bounce" size={40}/><span className="font-mono text-sm">Audio File</span></div> : <img src={media.previewUrl} className="max-h-full rounded-2xl object-contain shadow-2xl"/>}
                                     </div>
                                     <div className="bg-slate-800/50 rounded-2xl p-4 border border-white/5">
                                         <label className="text-xs text-slate-400 mb-2 block font-bold">پرامپت دستی (اختیاری)</label>
                                         <div className="relative">
                                             <input type="text" value={capPrompt} onChange={e=>setCapPrompt(e.target.value)} placeholder="مثلاً: درباره قیمت چیزی نگو..." className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none pr-10 pl-10"/>
                                             <button onClick={()=>startListening(setCapPrompt)} className={`absolute left-2 top-2.5 p-1 rounded-lg transition-transform hover:scale-110 active:scale-95 ${isListening ? 'text-red-500 animate-pulse' : 'text-slate-500 hover:text-indigo-400'}`}><Mic size={16}/></button>
                                             <button onClick={()=>handleMagicEnhance(setCapPrompt, capPrompt)} className="absolute right-2 top-2.5 text-indigo-400 hover:text-white transition-transform hover:scale-110 active:scale-95"><Wand2 size={16}/></button>
                                         </div>
                                     </div>
                                 </div>
                                 <div className="bg-white/5 backdrop-blur-xl p-6 rounded-3xl border border-white/10 space-y-6">
                                     <h3 className="font-bold text-lg flex items-center gap-2"><Sliders size={20}/> تنظیمات کپشن</h3>
                                     <div className="grid grid-cols-2 gap-4">
                                          {[{ val: capPlatform, set: setCapPlatform, opts: Platform, l: 'پلتفرم' }, { val: capTone, set: setCapTone, opts: Tone, l: 'لحن' }, { val: capLength, set: setCapLength, opts: TextLength, l: 'طول' }, { val: capDensity, set: setCapDensity, opts: EmojiDensity, l: 'ایموجی' }].map((field, i) => (
                                              <div key={i}>
                                                  <label className="text-[10px] text-slate-400 mb-1 block font-bold">{field.l}</label>
                                                  <select className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs outline-none focus:border-indigo-500 transition-colors hover:border-white/20" value={field.val} onChange={(e) => field.set(e.target.value as any)}>
                                                      {Object.values(field.opts).map(o => <option key={o} value={o}>{o.split('(')[0]}</option>)}
                                                  </select>
                                              </div>
                                          ))}
                                     </div>
                                     <select className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 transition-colors hover:border-white/20" value={capCTA} onChange={e => setCapCTA(e.target.value as any)}> <option value="">-- انتخاب دعوت به اقدام (CTA) --</option> {Object.values(CallToAction).map(c => <option key={c} value={c}>{c}</option>)} </select>
                                     <div className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-white/5"> <span className="text-sm text-slate-300">استخراج متن از تصویر (OCR)</span> <button onClick={() => setExtractText(!extractText)} className={`w-10 h-6 rounded-full transition-colors relative ${extractText ? 'bg-indigo-600' : 'bg-slate-700 hover:bg-slate-600'}`}> <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${extractText ? 'left-1' : 'right-1'}`}></div> </button> </div>
                                     <div className="flex gap-2"> <button onClick={handleCaption} disabled={isProcessing} className={`flex-1 py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 ${btnClass} disabled:opacity-50`}> {isProcessing ? <Loader2 className="animate-spin"/> : <Sparkles size={18}/>} تولید کپشن </button> <button onClick={()=>savePrompt(capPrompt, 'text')} className="p-4 bg-slate-800 rounded-xl text-slate-400 hover:text-white border border-white/10 hover:border-white/30 transition-all hover:scale-105 active:scale-95" title="ذخیره پرامپت"><Bookmark size={20}/></button> </div>
                                 </div>
                             </div>
                         )}
                         {captionResult && <ResultCard result={captionResult} ttsSpeed={settings.ttsSpeed} onGenerateCover={handleGenerateCover} />}
                     </div>
                 )}

                 {activeTab === 'image' && (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up">
                         <div className="md:col-span-1 space-y-4">
                             <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                                <div className="flex bg-slate-800 rounded-xl p-1 mb-4"> <button onClick={() => setImgMode('generate')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${imgMode === 'generate' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400'}`}>تولید (Generate)</button> <button onClick={() => setImgMode('edit')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${imgMode === 'edit' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400'}`}>ویرایش (Edit)</button> </div>
                                {imgMode === 'edit' && <div className="mb-4"> <UploadArea onFileSelect={async (f) => { try { const b64 = await fileToBase64(f); setImgBase(b64); } catch(e) { showToast("خطا در فایل", "error"); } }} isLoading={isProcessing} label="تصویر پایه را آپلود کنید" /> {imgBase && <img src={`data:image/png;base64,${imgBase}`} className="w-20 h-20 object-cover rounded-lg mt-2 mx-auto border-2 border-indigo-500"/>} </div>}
                                <textarea value={imgPrompt} onChange={e => setImgPrompt(e.target.value)} placeholder="توصیف تصویر..." className="w-full h-24 bg-slate-900 border border-white/10 rounded-xl p-3 text-sm focus:border-indigo-500 outline-none resize-none"/>
                                {imgMode === 'generate' && <select value={imgStyle} onChange={e => setImgStyle(e.target.value as any)} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs outline-none">{Object.values(ImageStyle).map(s => <option key={s} value={s}>{s}</option>)}</select>}
                                {imgMode === 'generate' && <div className="flex gap-2"><select value={imgAspect} onChange={e=>setImgAspect(e.target.value as any)} className="bg-slate-900 border border-white/10 rounded-xl p-2 text-xs flex-1">{Object.values(AspectRatio).map(a => <option key={a} value={a}>{a}</option>)}</select><select value={imgSize} onChange={e=>setImgSize(e.target.value as any)} className="bg-slate-900 border border-white/10 rounded-xl p-2 text-xs flex-1">{Object.values(ImageSize).map(s => <option key={s} value={s}>{s}</option>)}</select></div>}
                                <button onClick={handleImage} disabled={isProcessing} className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 ${btnClass} disabled:opacity-50`}>{isProcessing ? <Loader2 className="animate-spin"/> : <Wand2 size={18}/>} ساخت تصویر</button>
                             </div>
                         </div>
                         <div className="md:col-span-2">
                             {genImgUrl ? (
                                 <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex flex-col items-center justify-center min-h-[500px] relative group">
                                     <canvas ref={canvasRef} className={`max-w-full rounded-xl shadow-2xl ${!showCanvas ? 'hidden' : ''}`} />
                                     {!showCanvas && <img src={genImgUrl} className="max-w-full rounded-xl shadow-2xl" />}
                                     <div className="flex gap-3 mt-6"> <button onClick={() => { const link = document.createElement('a'); link.href = showCanvas && canvasRef.current ? canvasRef.current.toDataURL() : genImgUrl!; link.download = `kaptionfa-${Date.now()}.png`; link.click(); }} className="p-3 bg-slate-800 rounded-xl hover:bg-indigo-600 transition"><Download size={20}/></button> <button onClick={()=>setShowCanvas(!showCanvas)} className={`p-3 rounded-xl transition ${showCanvas ? 'bg-indigo-600 text-white' : 'bg-slate-800'}`}><Palette size={20}/></button> </div>
                                     {showCanvas && <div className="mt-4 w-full p-4 bg-slate-900/80 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4"> {Object.keys(imgFilters).map(key => ( <div key={key} className="flex flex-col"> <label className="text-[10px] text-slate-400 capitalize">{key}</label> <input type="range" min={key.includes('scale') ? -1 : key === 'blur' ? 0 : 0} max={key === 'hue' || key === 'rotation' ? 360 : key === 'blur' ? 20 : key.includes('scale') ? 1 : 200} step={key.includes('scale') ? 2 : 1} value={(imgFilters as any)[key]} onChange={e => setImgFilters({...imgFilters, [key]: parseFloat(e.target.value)})} className="accent-indigo-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"/> </div> ))} </div>}
                                 </div>
                             ) : ( <div className="h-full bg-white/5 rounded-3xl border border-white/10 border-dashed flex items-center justify-center text-slate-500"><ImageIcon size={48} className="opacity-20"/></div> )}
                         </div>
                     </div>
                 )}

                 {activeTab === 'video' && (
                     <div className="animate-fade-in-up">
                         <div className="flex justify-center mb-6">
                             <div className="bg-slate-800 p-1 rounded-xl inline-flex">
                                 <button onClick={()=>setVidMode('generate')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${vidMode === 'generate' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>تولید ویدیو (Veo)</button>
                                 <button onClick={()=>setVidMode('director')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${vidMode === 'director' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}><Clapperboard size={16}/> کارگردان هوشمند</button>
                             </div>
                         </div>

                         {vidMode === 'generate' ? (
                            <div className="bg-white/5 p-8 rounded-3xl border border-white/10 max-w-2xl mx-auto space-y-6">
                                <textarea value={vidPrompt} onChange={e => setVidPrompt(e.target.value)} placeholder="یک گربه سایبرپانک در حال رانندگی در نئون سیتی..." className="w-full h-32 bg-slate-900 border border-white/10 rounded-xl p-4 text-sm focus:border-indigo-500 outline-none resize-none leading-relaxed"/>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5"> <label className="text-xs text-slate-400 block mb-2 font-bold">نسبت تصویر</label> <div className="flex gap-2"> {['16:9', '9:16'].map(r => ( <button key={r} onClick={()=>setVidAspect(r as any)} className={`flex-1 py-2 text-xs rounded-lg border transition-all ${vidAspect === r ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-white/10 hover:bg-white/5'}`}>{r}</button> ))} </div> </div>
                                    <div className="bg-slate-900 p-4 rounded-xl border border-white/5"> <label className="text-xs text-slate-400 block mb-2 font-bold">کیفیت</label> <div className="flex gap-2"> {['720p', '1080p'].map(r => ( <button key={r} onClick={()=>setVidRes(r as any)} className={`flex-1 py-2 text-xs rounded-lg border transition-all ${vidRes === r ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-white/10 hover:bg-white/5'}`}>{r}</button> ))} </div> </div>
                                </div>
                                <div className="bg-slate-900 p-4 rounded-xl border border-white/5"> <label className="text-xs text-slate-400 block mb-2 font-bold">تصویر مرجع (اختیاری)</label> <UploadArea onFileSelect={async (f) => { const b64 = await fileToBase64(f); setVidBase(b64); }} isLoading={isProcessing} accept="image/*" label="تصویر شروع را آپلود کنید" /> {vidBase && <div className="mt-2 relative inline-block"><img src={`data:image/jpeg;base64,${vidBase}`} className="h-16 rounded-lg border border-indigo-500"/><button onClick={()=>setVidBase(null)} className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5"><X size={10}/></button></div>} </div>
                                <button onClick={handleVideo} disabled={isProcessing} className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 ${btnClass} disabled:opacity-50`}>{isProcessing ? <Loader2 className="animate-spin"/> : <VideoIcon size={20}/>} تولید ویدیو</button>
                                {genVidUrl && <div className="mt-6 rounded-2xl overflow-hidden shadow-2xl border border-white/10"> <video src={genVidUrl} controls autoPlay loop className="w-full" /> <div className="p-4 bg-slate-900 flex justify-end"> <a href={genVidUrl} download="video.mp4" className="flex items-center gap-2 text-sm text-indigo-400 hover:text-white"><Download size={16}/> دانلود ویدیو</a> </div> </div>}
                            </div>
                         ) : (
                             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                 <div className="lg:col-span-1 space-y-4">
                                     <div className="bg-slate-800/50 p-6 rounded-3xl border border-white/10">
                                         <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Upload size={20} className="text-rose-400"/> ورودی ویدیو</h3>
                                         <UploadArea onFileSelect={async (f) => { setIsProcessing(true); try { const frames = await extractFramesFromVideo(f); setVideoFrames(frames); setMedia({file: f, previewUrl: URL.createObjectURL(f), type: 'video'}); showToast("فریم‌ها استخراج شدند", "success"); } catch(e) { showToast("خطا در پردازش ویدیو", "error"); } setIsProcessing(false); }} isLoading={isProcessing} accept="video/*" label="ویدیو خام را آپلود کنید" />
                                         {videoFrames.length > 0 && <div className="mt-4 grid grid-cols-6 gap-1"> {videoFrames.slice(0, 12).map((f, i) => <img key={i} src={`data:image/jpeg;base64,${f}`} className="w-full h-8 object-cover rounded"/>)} </div>}
                                         <textarea value={vidPrompt} onChange={e=>setVidPrompt(e.target.value)} placeholder="دستور کارگردان: مثلاً یک ادیت سریع و پرانرژی برای اینستاگرام..." className="w-full h-24 bg-slate-900 border border-white/10 rounded-xl p-3 text-sm mt-4 focus:border-rose-500 outline-none resize-none"/>
                                         <button onClick={handleDirectorAnalysis} disabled={isProcessing || videoFrames.length === 0} className="w-full mt-4 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-rose-500/20">{isProcessing ? <Loader2 className="animate-spin"/> : <Clapperboard size={18}/>} آنالیز و تدوین</button>
                                     </div>
                                 </div>
                                 <div className="lg:col-span-2">
                                     {directorProject.analysis ? (
                                         <div className="bg-slate-800/30 p-6 rounded-3xl border border-white/10 min-h-[500px]">
                                             <div className="flex gap-4 mb-6 border-b border-white/5 pb-2">
                                                 {['dashboard', 'storyboard', 'script'].map(t => (
                                                     <button key={t} onClick={()=>setDirectorTab(t as any)} className={`pb-2 px-2 text-sm font-bold capitalize transition-all ${directorTab === t ? 'text-rose-400 border-b-2 border-rose-400' : 'text-slate-500 hover:text-white'}`}>{t}</button>
                                                 ))}
                                             </div>
                                             {directorTab === 'dashboard' && (
                                                 <div className="space-y-6 animate-fade-in">
                                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                         <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5"> <h4 className="font-bold text-slate-400 text-xs mb-2">امتیاز وایرال شدن</h4> <div className="text-4xl font-black text-white flex items-center gap-2">{directorProject.analysis.virality_score}<span className="text-rose-500 text-lg">%</span></div> </div>
                                                         <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5"> <h4 className="font-bold text-slate-400 text-xs mb-2">حال و هوای موسیقی</h4> <p className="text-sm text-slate-200">{directorProject.analysis.music_mood}</p> </div>
                                                     </div>
                                                     <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5"> <h4 className="font-bold text-rose-300 mb-2">تحلیل کارگردان</h4> <p className="text-sm text-slate-300 leading-relaxed">{directorProject.analysis.summary}</p> </div>
                                                     
                                                     {/* Background Music Generation Section */}
                                                     <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5 flex flex-col gap-3">
                                                         <h4 className="font-bold text-indigo-300 flex items-center gap-2"><Music size={16}/> موسیقی متن</h4>
                                                         <p className="text-xs text-slate-400">پیشنهاد هوش مصنوعی: {directorProject.analysis.music_mood}</p>
                                                         
                                                         {!directorProject.musicAudio ? (
                                                            <button onClick={handleDirectorMusic} disabled={isProcessing} className="self-start px-4 py-2 bg-indigo-600 rounded-lg text-xs font-bold text-white hover:bg-indigo-500 transition flex items-center gap-2">
                                                               {isProcessing ? <Loader2 size={14} className="animate-spin"/> : <Wand2 size={14}/>} تولید موزیک
                                                            </button>
                                                         ) : (
                                                            <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-xl border border-white/5">
                                                                <button onClick={() => playAudioBuffer(directorProject.musicAudio!)} className="p-2 bg-emerald-600 rounded-full text-white hover:scale-110 transition"><Play size={16}/></button>
                                                                <div className="flex-1"><AudioVisualizer isPlaying={true}/></div>
                                                                <button onClick={()=>setDirectorProject({...directorProject, musicAudio: null})} className="text-slate-500 hover:text-red-400"><Trash2 size={16}/></button>
                                                            </div>
                                                         )}
                                                     </div>

                                                     <div className="bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                                                         <h4 className="font-bold text-slate-200 mb-4 flex items-center justify-between"><span>لیست کات‌ها (EDL)</span> <button onClick={()=>downloadText('project.edl', generateEDL(directorProject.analysis!))} className="text-xs bg-slate-700 px-2 py-1 rounded hover:bg-white hover:text-slate-900 transition">دانلود EDL</button></h4>
                                                         <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                                                             {directorProject.analysis.cuts.map((cut, i) => (
                                                                 <div key={i} className="flex justify-between items-center bg-slate-900 p-3 rounded-xl text-xs border border-white/5">
                                                                     <div className="flex items-center gap-3"><span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-500">{i+1}</span> <span className="font-mono text-rose-300">{cut.start} - {cut.end}</span></div>
                                                                     <span className="text-slate-400">{cut.reason}</span>
                                                                 </div>
                                                             ))}
                                                         </div>
                                                     </div>
                                                 </div>
                                             )}
                                             {directorTab === 'storyboard' && (
                                                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in">
                                                     {directorProject.analysis.storyboard?.map((frame) => (
                                                         <div key={frame.id} className="bg-slate-900 rounded-xl overflow-hidden border border-white/10 group relative">
                                                             <div className="aspect-video bg-black flex items-center justify-center relative">
                                                                 {frame.imageUrl ? <img src={frame.imageUrl} className="w-full h-full object-cover"/> : <div className="text-center p-4"><p className="text-[10px] text-slate-500 mb-2">{frame.description}</p><button onClick={()=>handleGenerateStoryboardImage(frame)} className="text-xs bg-rose-600 text-white px-2 py-1 rounded hover:bg-rose-500">رسم فریم</button></div>}
                                                             </div>
                                                             <div className="p-2 text-[10px] text-slate-400 truncate">{frame.camera_angle}</div>
                                                         </div>
                                                     ))}
                                                 </div>
                                             )}
                                             {directorTab === 'script' && (
                                                <div className="animate-fade-in h-full flex flex-col">
                                                    <textarea readOnly value={directorProject.analysis.narration_script} className="flex-1 bg-slate-900 border border-white/10 rounded-xl p-4 text-sm leading-loose resize-none focus:outline-none"/>
                                                    <div className="flex justify-end mt-4 gap-2">
                                                        <button onClick={()=>handleCopy(directorProject.analysis!.narration_script)} className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg hover:bg-indigo-600 transition"><Copy size={16}/> کپی متن</button>
                                                        <button onClick={()=>{/*TTS Logic*/}} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 rounded-lg text-white hover:bg-indigo-500 transition"><Mic size={16}/> تبدیل به صدا</button>
                                                    </div>
                                                </div>
                                             )}
                                         </div>
                                     ) : (
                                         <div className="h-full border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center text-slate-600 gap-4">
                                             <Clapperboard size={64} className="opacity-20"/>
                                             <p>منتظر آپلود ویدیو و دستور کارگردان...</p>
                                         </div>
                                     )}
                                 </div>
                             </div>
                         )}
                     </div>
                 )}

                 {activeTab === 'audio' && (
                     <div className="max-w-4xl mx-auto animate-fade-in-up grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-6">
                            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                                <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Music size={20}/> استودیو صدا</h3>
                                <div className="flex bg-slate-900 p-1 rounded-xl">
                                    {[AudioType.SPEECH, AudioType.SOUND_EFFECT, AudioType.TRANSCRIPTION].map(t => (
                                        <button key={t} onClick={()=>setAudioType(t)} className={`flex-1 py-2 text-[10px] font-bold rounded-lg transition-all ${audioType === t ? 'bg-indigo-600 text-white shadow' : 'text-slate-400'}`}>{t.split('(')[0]}</button>
                                    ))}
                                </div>
                                {audioType === AudioType.TRANSCRIPTION ? (
                                    <UploadArea onFileSelect={async (f)=>{ try { const b64 = await fileToBase64(f); setMedia({file:f, previewUrl:"", type:'audio', base64Parts:[b64], mimeType:f.type}); } catch(e){showToast("خطا","error");} }} accept="audio/*" label="فایل صوتی آپلود کنید"/>
                                ) : (
                                    <>
                                        <textarea value={audioPrompt} onChange={e=>setAudioPrompt(e.target.value)} placeholder={audioType === AudioType.SPEECH ? "متنی که می‌خواهید گوینده بخواند..." : "صدای باران در جنگل، قدم زدن روی برف..."} className="w-full h-32 bg-slate-900 border border-white/10 rounded-xl p-3 text-sm focus:border-indigo-500 outline-none resize-none"/>
                                        {audioType === AudioType.SPEECH && (
                                            <select value={audioVoice} onChange={e=>setAudioVoice(e.target.value)} className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-xs outline-none">
                                                <option value="Kore">👩 زن (Kore - آرام)</option>
                                                <option value="Puck">👨 مرد (Puck - بم)</option>
                                                <option value="Fenrir">🐺 گرگ (Fenrir - خشن)</option>
                                            </select>
                                        )}
                                    </>
                                )}
                                <button onClick={handleAudio} disabled={isProcessing} className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 ${btnClass} disabled:opacity-50`}>{isProcessing ? <Loader2 className="animate-spin"/> : (audioType===AudioType.TRANSCRIPTION ? <FileText size={18}/> : <Volume2 size={18}/>)} {audioType===AudioType.TRANSCRIPTION ? 'تبدیل به متن' : 'تولید صدا'}</button>
                            </div>
                         </div>
                         <div className="space-y-4">
                             {audioType === AudioType.TRANSCRIPTION ? (
                                 <div className="bg-slate-800 p-6 rounded-3xl border border-white/5 h-full min-h-[300px]">
                                     <h4 className="font-bold text-slate-400 mb-4 text-xs">متن استخراج شده</h4>
                                     <p className="text-sm leading-loose whitespace-pre-wrap text-slate-200">{transcribedText || "هنوز متنی استخراج نشده است..."}</p>
                                     {transcribedText && <button onClick={()=>handleCopy(transcribedText)} className="mt-4 text-indigo-400 text-xs hover:text-white flex items-center gap-1"><Copy size={12}/> کپی متن</button>}
                                 </div>
                             ) : (
                                 <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 p-8 rounded-3xl border border-white/10 flex flex-col items-center justify-center h-full min-h-[300px] relative overflow-hidden">
                                     {genAudioBuffer ? (
                                         <div className="z-10 text-center w-full">
                                             <div className="mb-8"><AudioVisualizer isPlaying={isPlayingAudio}/></div>
                                             <button onClick={async ()=>{ setIsPlayingAudio(true); await playAudioBuffer(genAudioBuffer); setIsPlayingAudio(false); }} className="w-16 h-16 rounded-full bg-white text-indigo-600 flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:scale-110 transition mx-auto"><Play size={32} className="ml-1"/></button>
                                             <button onClick={()=>{ const blob = new Blob([genAudioBuffer], {type: 'audio/mp3'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'audio.mp3'; a.click(); }} className="mt-6 text-slate-400 hover:text-white text-sm flex items-center gap-2 justify-center"><Download size={16}/> دانلود فایل صوتی</button>
                                         </div>
                                     ) : (
                                         <div className="text-slate-600 flex flex-col items-center gap-4">
                                             <div className="p-4 rounded-full bg-slate-800/50"><Music size={32}/></div>
                                             <span className="text-sm">منتظر تولید صدا...</span>
                                         </div>
                                     )}
                                 </div>
                             )}
                         </div>
                     </div>
                 )}

                 {activeTab === 'chat' && (
                     <div className="max-w-3xl mx-auto bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden flex flex-col h-[70vh] shadow-2xl animate-fade-in-up">
                         <div className="p-4 border-b border-white/5 bg-slate-950/50 flex items-center justify-between">
                             <div className="flex items-center gap-3">
                                 <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center"><MessageSquare size={20}/></div>
                                 <div><h3 className="font-bold text-sm">چت هوشمند</h3><p className="text-[10px] text-slate-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> آنلاین</p></div>
                             </div>
                             <select value={chatPersona} onChange={e=>setChatPersona(e.target.value as any)} className="bg-slate-800 text-xs rounded-lg p-2 border border-white/10 outline-none">{Object.values(ChatPersona).map(p => <option key={p} value={p}>{p}</option>)}</select>
                         </div>
                         <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                             {chatHistory.map((msg, i) => (
                                 <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                     <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-white/5'}`}>
                                        <div dangerouslySetInnerHTML={{__html: parseMarkdown(msg.text)}} />
                                        <div className="mt-2 text-[10px] opacity-50 text-right">{new Date(msg.timestamp).toLocaleTimeString('fa-IR')}</div>
                                     </div>
                                 </div>
                             ))}
                             {isProcessing && <div className="flex justify-start"><div className="bg-slate-800 p-4 rounded-2xl rounded-tl-none"><div className="flex gap-1"><span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></span><span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-100"></span><span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-200"></span></div></div></div>}
                         </div>
                         <div className="p-4 bg-slate-950 border-t border-white/5">
                             {chatFile && <div className="mb-2 bg-slate-800 px-3 py-1 rounded-lg inline-flex items-center gap-2 text-xs text-slate-300"><ImageIcon size={12}/> {chatFile.name} <button onClick={()=>setChatFile(null)}><X size={12}/></button></div>}
                             <div className="relative">
                                 <input type="text" value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey) handleChat()}} placeholder="پیام خود را بنویسید..." className="w-full bg-slate-800 border border-white/10 rounded-xl py-3 pl-12 pr-10 text-sm focus:border-indigo-500 outline-none"/>
                                 <label className="absolute right-2 top-2.5 text-slate-400 hover:text-indigo-400 cursor-pointer p-1"><input type="file" className="hidden" accept="image/*" onChange={async (e)=>{if(e.target.files?.[0]){const b64=await fileToBase64(e.target.files[0]); setChatFile({name:e.target.files[0].name, data:b64, type:e.target.files[0].type})}}} /><ImageIcon size={18}/></label>
                                 <button onClick={handleChat} disabled={!chatInput.trim() && !chatFile} className="absolute left-2 top-2 bg-indigo-600 p-1.5 rounded-lg text-white hover:bg-indigo-500 disabled:opacity-50"><ArrowUp size={16}/></button>
                             </div>
                         </div>
                     </div>
                 )}

                 {activeTab === 'tools' && (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up">
                         <div className="md:col-span-1 space-y-3">
                             {Object.values(ToolType).map(t => (
                                 <button key={t} onClick={()=>setToolType(t)} className={`w-full text-right p-3 rounded-xl text-sm transition-all flex items-center justify-between ${toolType === t ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                                     <span>{t}</span>
                                     {toolType === t && <Check size={16}/>}
                                 </button>
                             ))}
                         </div>
                         <div className="md:col-span-2 space-y-4">
                             <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                                 <h3 className="font-bold text-lg mb-4 text-indigo-300">{toolType}</h3>
                                 <textarea value={toolInput} onChange={e=>setToolInput(e.target.value)} placeholder="ورودی ابزار..." className="w-full h-32 bg-slate-900 border border-white/10 rounded-xl p-3 text-sm focus:border-indigo-500 outline-none resize-none mb-4"/>
                                 <button onClick={handleTool} disabled={isProcessing || !toolInput} className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 ${btnClass} disabled:opacity-50`}>{isProcessing ? <Loader2 className="animate-spin"/> : <Zap size={18}/>} اجرا کن</button>
                             </div>
                             {toolResult && (
                                 <div className="bg-slate-800 p-6 rounded-3xl border border-white/5 relative group animate-scale-in">
                                     <button onClick={()=>handleCopy(toolResult)} className="absolute top-4 left-4 p-2 bg-slate-700 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-600 transition"><Copy size={16}/></button>
                                     <div dangerouslySetInnerHTML={{__html: parseMarkdown(toolResult)}} className="text-sm leading-loose text-slate-200 whitespace-pre-wrap"/>
                                 </div>
                             )}
                         </div>
                     </div>
                 )}
             </div>
          </div>
      </main>
    </div>
  );
};

export default App;