import React, { useState, useEffect } from 'react';
import { GeneratedCaption, ImageStyle, AspectRatio, ImageSize } from '../types';
import { Copy, Hash, Check, Volume2, Loader2, Share2, FileText, AlignLeft, Eye, Heart, MessageCircle, Bookmark, Image as ImageIcon, Download, RefreshCw, Layers, Wand2, ChevronDown, ChevronRight, Edit3, Palette, MoreHorizontal, X, Maximize } from 'lucide-react';
import { generateSpeech, generateImage } from '../services/geminiService';
import { playAudioBuffer } from '../utils';

interface ResultCardProps {
  result: GeneratedCaption;
  ttsSpeed: number;
  onGenerateCover?: (prompt: string, style?: ImageStyle) => Promise<string>;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, ttsSpeed, onGenerateCover }) => {
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [voice, setVoice] = useState<'Kore' | 'Puck'>('Kore'); 
  const [viewMode, setViewMode] = useState<'text' | 'preview'>('text');
  
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverStyle, setCoverStyle] = useState<ImageStyle>(ImageStyle.CINEMATIC);
  const [quality, setQuality] = useState<'Standard' | 'High' | 'Ultra'>('High');
  
  const [promptText, setPromptText] = useState(result.cover_prompt || '');
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setPromptText(result.cover_prompt || '');
    setCoverUrl(null);
    setCoverStyle(ImageStyle.CINEMATIC);
    setQuality('High');
    setShowPromptEditor(false);
    setIsZoomed(false);
  }, [result]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const textToShare = `${result.caption_fa}\n\n${result.caption_en}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'KaptionFa Result',
          text: textToShare,
        });
      } catch (err) { console.log("Share canceled"); }
    } else {
      handleCopy(textToShare);
    }
  };

  const handleShareSpecific = async (text: string) => {
    const hashtagsStr = result.hashtags.map(t => t.startsWith('#') ? t : `#${t}`).join(' ');
    const textToShare = `${text}\n\n${hashtagsStr}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'KaptionFa Result',
          text: textToShare,
        });
      } catch (err) { console.log("Share canceled"); }
    } else {
      handleCopy(textToShare);
    }
  };

  const handleSpeak = async (text: string, lang: 'fa' | 'en') => {
    if (isPlaying) return;
    setIsPlaying(lang);
    try {
      const audioBuffer = await generateSpeech(text, voice);
      await playAudioBuffer(audioBuffer, ttsSpeed);
    } catch (e) {
      console.error(e);
      alert("خطا در پخش صدا");
    } finally {
      setIsPlaying(null);
    }
  };

  const getQualityPrompt = (q: string) => {
      switch(q) {
          case 'Standard': return "";
          case 'High': return ", high quality, highly detailed, sharp focus";
          case 'Ultra': return ", ultra realistic, 8k resolution, masterpiece, intricate details, photorealistic";
          default: return "";
      }
  };

  const handleCreateCover = async () => {
      if (!promptText || !onGenerateCover) return;
      setIsGeneratingCover(true);
      try {
          const promptWithQuality = `${promptText} ${getQualityPrompt(quality)}`;
          const url = await onGenerateCover(promptWithQuality, coverStyle);
          setCoverUrl(url);
      } catch(e) {
          console.error(e);
          alert("خطا در ساخت کاور");
      }
      setIsGeneratingCover(false);
  }

  const countWords = (str: string) => str.trim().split(/\s+/).length;

  const quickStyles = [
      ImageStyle.YOUTUBE_THUMBNAIL,
      ImageStyle.CINEMATIC,
      ImageStyle.ANIME,
      ImageStyle.PIXEL_ART,
      ImageStyle.NEON_PUNK,
      ImageStyle.PHOTOREALISTIC,
      ImageStyle.CYBERPUNK,
      ImageStyle.RENDER_3D
  ];

  return (
    <div className="w-full bg-white/5 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-white/10 animate-fade-in-up mt-8 hover:shadow-[0_0_40px_rgba(99,102,241,0.2)] transition-all duration-300 relative">
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
            <h3 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-l from-indigo-400 to-cyan-400 flex items-center gap-2">
            <SparklesIcon /> نتیجه هوش مصنوعی
            </h3>
            <div className="flex bg-slate-800/50 rounded-lg p-1 border border-white/5">
                <button onClick={()=>setViewMode('text')} className={`px-3 py-1 text-xs rounded-md transition-all hover:scale-105 active:scale-95 ${viewMode==='text' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>متن</button>
                <button onClick={()=>setViewMode('preview')} className={`px-3 py-1 text-xs rounded-md transition-all hover:scale-105 active:scale-95 ${viewMode==='preview' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>اینستاگرام</button>
            </div>
        </div>
        
        <div className="flex gap-2 items-center">
            <select 
                value={voice} 
                onChange={(e) => setVoice(e.target.value as any)}
                className="bg-slate-900 border border-slate-700 text-xs rounded-lg px-2 py-1.5 text-slate-300 outline-none hover:border-indigo-500 transition-colors cursor-pointer"
            >
                <option value="Kore">👩 زن (Kore)</option>
                <option value="Puck">👨 مرد (Puck)</option>
            </select>
            <button onClick={handleShare} className="p-2 bg-slate-700/50 text-indigo-300 rounded-lg hover:bg-indigo-600 hover:text-white transition-all transform hover:scale-110 active:scale-95 shadow-sm">
                <Share2 size={16} />
            </button>
            <button
            onClick={() => handleCopy(`${result.caption_fa}\n\n${result.hashtags.join(' ')}`)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-900/40 transform hover:-translate-y-0.5 hover:shadow-indigo-500/50 active:translate-y-0 active:scale-95"
            >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>کپی همه</span>
            </button>
        </div>
      </div>

      {viewMode === 'text' ? (
        <>
        {/* OCR Section */}
        {result.extracted_text && (
            <div className="bg-amber-900/10 rounded-xl p-4 mb-4 border border-amber-500/20">
                <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2 text-amber-400 text-sm font-bold">
                        <FileText size={14} />
                        <span>متن استخراج شده (OCR)</span>
                    </div>
                    <button onClick={() => handleCopy(result.extracted_text!)} className="text-amber-500 hover:text-white transition-transform hover:scale-110 active:scale-95"><Copy size={12}/></button>
                </div>
                <p className="text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">{result.extracted_text}</p>
            </div>
        )}

        {/* Persian Caption */}
        <div className="bg-slate-900/40 rounded-2xl p-5 mb-4 border border-white/5 relative group transition-all hover:bg-slate-900/60 hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/10">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <p className="text-lg leading-loose text-slate-100 whitespace-pre-wrap text-right font-medium" dir="rtl">
                    {result.caption_fa}
                    </p>
                    <div className="mt-3 flex gap-4 text-[10px] text-slate-500">
                        <span>{countWords(result.caption_fa)} کلمه</span>
                        <span>{result.caption_fa.length} کاراکتر</span>
                    </div>
                </div>
                <div className="flex flex-col gap-2">
                    <button 
                        onClick={() => handleSpeak(result.caption_fa, 'fa')}
                        className="p-2 text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-full transition-all bg-slate-800 hover:scale-110 active:scale-95 shadow-md"
                        title="شنیدن متن"
                    >
                        {isPlaying === 'fa' ? <Loader2 size={18} className="animate-spin" /> : <Volume2 size={18} />}
                    </button>
                    <button 
                        onClick={() => handleCopy(result.caption_fa)}
                        className="p-2 text-slate-400 hover:bg-slate-700 hover:text-white rounded-full transition-all hover:scale-110 active:scale-95"
                        title="کپی متن فارسی"
                    >
                    <Copy size={18}/>
                    </button>
                    <button 
                        onClick={() => handleShareSpecific(result.caption_fa)}
                        className="p-2 text-slate-400 hover:bg-slate-700 hover:text-white rounded-full transition-all hover:scale-110 active:scale-95"
                        title="اشتراک‌گذاری"
                    >
                    <Share2 size={18}/>
                    </button>
                </div>
            </div>
        </div>

        {/* English Caption */}
        <div className="bg-slate-900/40 rounded-2xl p-5 mb-4 border border-white/5 relative group transition-all hover:bg-slate-900/60 hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/10">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <p className="text-lg leading-loose text-slate-200 whitespace-pre-wrap text-left font-sans" dir="ltr">
                    {result.caption_en}
                    </p>
                </div>
                <div className="flex flex-col gap-2">
                    <button 
                        onClick={() => handleSpeak(result.caption_en, 'en')}
                        className="p-2 text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-full transition-all bg-slate-800 hover:scale-110 active:scale-95 shadow-md"
                        title="Listen"
                    >
                        {isPlaying === 'en' ? <Loader2 size={18} className="animate-spin" /> : <Volume2 size={18} />}
                    </button>
                    <button 
                        onClick={() => handleCopy(result.caption_en)}
                        className="p-2 text-slate-400 hover:bg-slate-700 hover:text-white rounded-full transition-all hover:scale-110 active:scale-95"
                        title="Copy English"
                    >
                    <Copy size={18}/>
                    </button>
                    <button 
                        onClick={() => handleShareSpecific(result.caption_en)}
                        className="p-2 text-slate-400 hover:bg-slate-700 hover:text-white rounded-full transition-all hover:scale-110 active:scale-95"
                        title="Share"
                    >
                    <Share2 size={18}/>
                    </button>
                </div>
            </div>
        </div>

        {/* Cover Generator Section */}
        {result.cover_prompt && (
            <div className="mb-8 mt-6">
                 {!coverUrl ? (
                    <div className="bg-gradient-to-br from-slate-900 to-indigo-950/30 p-6 rounded-3xl border border-indigo-500/20 text-center">
                         <h4 className="text-lg font-bold text-white mb-4 flex items-center justify-center gap-2"><ImageIcon className="text-pink-500"/> کاور ویدیو (Thumbnail)</h4>
                         <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">سبک مورد نظر خود را انتخاب کنید یا دستور هوش مصنوعی را ویرایش کنید:</p>
                         
                         <div className="flex flex-col items-center gap-3 mb-6">
                            {/* Quick Select Buttons */}
                            <div className="w-full text-center mb-2">
                                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-2 block">سبک‌های محبوب</span>
                                <div className="flex justify-center gap-2 flex-wrap">
                                    {quickStyles.map(style => (
                                        <button 
                                            key={style}
                                            onClick={()=>setCoverStyle(style as any)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${coverStyle === style ? 'bg-pink-600 text-white shadow-lg shadow-pink-500/20 scale-105' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                        >
                                            {style === ImageStyle.YOUTUBE_THUMBNAIL ? 'YouTube' : style.split('(')[0]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Config Dropdowns */}
                            <div className="flex gap-3 w-full max-w-sm justify-center">
                                {/* Style */}
                                <div className="relative w-full">
                                    <div className="absolute right-3 top-2.5 text-slate-500 pointer-events-none z-10">
                                        <Palette size={16} />
                                    </div>
                                    <select 
                                        value={coverStyle}
                                        onChange={(e) => setCoverStyle(e.target.value as ImageStyle)}
                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-300 outline-none focus:border-pink-500 appearance-none text-center cursor-pointer transition-colors hover:bg-slate-900"
                                    >
                                        {Object.values(ImageStyle).map(s => (
                                            <option key={s} value={s} className="bg-slate-900">{s.split('(')[0]}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute left-3 top-3 text-slate-500 pointer-events-none" size={16}/>
                                </div>
                                
                                {/* Quality */}
                                <div className="relative w-full">
                                    <div className="absolute right-3 top-2.5 text-slate-500 pointer-events-none z-10">
                                        <Layers size={16} />
                                    </div>
                                    <select 
                                        value={quality}
                                        onChange={(e) => setQuality(e.target.value as any)}
                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-300 outline-none focus:border-pink-500 appearance-none text-center cursor-pointer transition-colors hover:bg-slate-900"
                                    >
                                        <option value="Standard" className="bg-slate-900">Standard</option>
                                        <option value="High" className="bg-slate-900">High Detail</option>
                                        <option value="Ultra" className="bg-slate-900">Ultra Quality</option>
                                    </select>
                                    <ChevronDown className="absolute left-3 top-3 text-slate-500 pointer-events-none" size={16}/>
                                </div>
                            </div>
                         </div>

                        <div className="mb-6 w-full text-left">
                            <button 
                                onClick={() => setShowPromptEditor(!showPromptEditor)}
                                className="flex items-center gap-2 text-xs text-slate-400 hover:text-indigo-400 transition-colors mb-2 mx-auto"
                            >
                                {showPromptEditor ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                                <span>ویرایش دستور (Prompt)</span>
                            </button>
                            
                            <div className={`transition-all duration-300 overflow-hidden ${showPromptEditor ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                                <textarea 
                                    value={promptText}
                                    onChange={(e) => setPromptText(e.target.value)}
                                    className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-xs text-slate-300 focus:border-indigo-500 outline-none resize-none font-mono leading-relaxed shadow-inner"
                                    rows={3}
                                    dir="ltr"
                                    placeholder="Enter image prompt here..."
                                />
                            </div>
                        </div>

                        <button 
                            onClick={handleCreateCover}
                            disabled={isGeneratingCover}
                            className="w-full max-w-sm mx-auto bg-gradient-to-r from-pink-600 to-rose-500 p-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl hover:shadow-pink-500/40 transition-all hover:scale-[1.02] active:scale-95 text-white"
                        >
                            {isGeneratingCover ? <Loader2 className="animate-spin"/> : <Wand2 size={20}/>}
                            {isGeneratingCover ? 'در حال طراحی کاور...' : 'ساخت کاور هوشمند'}
                        </button>
                    </div>
                 ) : (
                    <div className="bg-slate-900/80 p-6 rounded-3xl border border-white/10 text-center animate-scale-in relative group overflow-hidden">
                        {/* Header */}
                         <div className="flex justify-between items-center mb-4">
                             <h4 className="text-base font-bold text-white flex items-center gap-2"><ImageIcon size={18} className="text-indigo-400"/> کاور تولید شده</h4>
                             <div className="flex gap-2">
                                <a 
                                    href={coverUrl} 
                                    download={`cover-${Date.now()}.png`} 
                                    className="p-2 bg-slate-800 rounded-lg text-indigo-400 hover:bg-indigo-600 hover:text-white transition-colors"
                                    title="دانلود"
                                >
                                    <Download size={16}/>
                                </a>
                             </div>
                         </div>
                         
                         {/* Large Preview */}
                         <div 
                             className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/10 group-hover:border-indigo-500/30 transition-all cursor-zoom-in"
                             onClick={() => setIsZoomed(true)}
                         >
                             <img 
                                src={coverUrl} 
                                className="w-full object-cover shadow-2xl rounded-2xl border-2 border-red-500"
                                aria-label="Generated cover image"
                                alt="Generated cover image"
                             />
                             <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 p-2 rounded-lg backdrop-blur-sm text-white pointer-events-none">
                                 <Maximize size={18} />
                             </div>
                         </div>

                         {/* Dedicated Regenerate Controls */}
                         <div className="mt-6 bg-slate-950/50 rounded-2xl p-5 border border-white/5 text-right">
                            <p className="text-xs text-slate-400 mb-3 font-bold flex items-center gap-2"><RefreshCw size={12}/> تغییر استایل و ساخت مجدد:</p>
                            
                            <div className="flex flex-wrap gap-2 mb-4">
                                {quickStyles.map(style => (
                                     <button 
                                        key={style}
                                        onClick={() => { setCoverStyle(style); }}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border ${coverStyle === style ? 'bg-indigo-600 border-indigo-500 text-white scale-105' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'}`}
                                     >
                                        {style.split('(')[0]}
                                     </button>
                                ))}
                            </div>

                            <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
                                 <div className="flex-1 w-full">
                                     <button onClick={() => setShowPromptEditor(!showPromptEditor)} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mb-2">
                                         <Edit3 size={12}/> ویرایش متن پرامپت
                                     </button>
                                     {showPromptEditor && (
                                         <textarea 
                                             value={promptText}
                                             onChange={(e) => setPromptText(e.target.value)}
                                             className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs text-slate-300 focus:border-indigo-500 outline-none resize-none font-mono mb-2 animate-fade-in"
                                             rows={2}
                                         />
                                     )}
                                 </div>
                                 <button 
                                    onClick={handleCreateCover}
                                    disabled={isGeneratingCover}
                                    className="w-full md:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all whitespace-nowrap"
                                 >
                                    {isGeneratingCover ? <Loader2 className="animate-spin" size={16}/> : <RefreshCw size={16}/>}
                                    ساخت مجدد کاور
                                 </button>
                            </div>
                         </div>
                    </div>
                 )}
            </div>
        )}

        {/* Hashtags */}
        <div className="flex flex-wrap gap-2 justify-end" dir="rtl">
            {result.hashtags.map((tag, index) => (
            <span 
                key={index} 
                className="group flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-950/30 rounded-full border border-cyan-900/50 cursor-pointer hover:bg-cyan-600 hover:text-white transition-all hover:scale-105 active:scale-95 hover:shadow-cyan-500/20 shadow-sm"
                onClick={() => handleCopy(`#${tag.replace('#', '')}`)}
            >
                <Hash size={10} className="opacity-50 group-hover:opacity-100 transition-opacity" />
                {tag.replace('#', '')}
            </span>
            ))}
            <button 
                onClick={() => handleCopy(result.hashtags.map(t => `#${t.replace('#', '')}`).join(' '))}
                className="px-3 py-1.5 text-xs bg-slate-700 rounded-full hover:bg-slate-600 transition-all hover:scale-105 active:scale-95 text-slate-200 hover:text-white"
            >
                کپی هشتگ‌ها
            </button>
        </div>
        </>
      ) : (
          /* Instagram Mockup */
          <div className="flex flex-col items-center animate-fade-in py-8 gap-4">
              <div className="w-full max-w-sm bg-black text-white rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
                  {/* Header */}
                  <div className="p-3 flex items-center justify-between border-b border-slate-900/50">
                      <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 p-[2px]">
                              <div className="w-full h-full bg-black rounded-full p-[2px]">
                                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=kaptionfa`} alt="avatar" className="w-full h-full rounded-full bg-slate-800" />
                              </div>
                          </div>
                          <span className="text-sm font-semibold">kaptionfa_user</span>
                      </div>
                      <MoreHorizontal size={20} className="text-slate-300" />
                  </div>

                  {/* Media */}
                  <div className="aspect-square bg-slate-900 relative flex items-center justify-center overflow-hidden group">
                      {coverUrl ? (
                          <>
                              <img src={coverUrl} className="w-full h-full object-cover cursor-zoom-in" alt="Cover" onClick={() => setIsZoomed(true)} />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px] pointer-events-none">
                                 <button 
                                    onClick={(e) => { e.stopPropagation(); handleCreateCover(); }} 
                                    disabled={isGeneratingCover}
                                    className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-full text-white backdrop-blur-md font-bold text-xs flex items-center gap-2 transition-all transform hover:scale-105 pointer-events-auto"
                                 >
                                     <RefreshCw size={14} className={isGeneratingCover ? "animate-spin" : ""}/> ساخت مجدد
                                 </button>
                                 <a 
                                    href={coverUrl} 
                                    download={`cover-${Date.now()}.png`} 
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-full text-white font-bold text-xs flex items-center gap-2 transition-all transform hover:scale-105 pointer-events-auto"
                                    onClick={(e) => e.stopPropagation()}
                                 >
                                     <Download size={14}/> دانلود
                                 </a>
                              </div>
                          </>
                      ) : (
                          <div className="flex flex-col items-center gap-3 text-slate-500 w-full px-8">
                              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-1">
                                <ImageIcon size={32} className="opacity-50" />
                              </div>
                              <span className="text-xs font-medium">هنوز کاوری ساخته نشده</span>
                              
                              <div className="w-full space-y-2 mt-2">
                                  <div className="w-full overflow-x-auto flex gap-2 pb-2 mb-1 scrollbar-hide no-scrollbar">
                                      {quickStyles.slice(1).map(style => (
                                          <button
                                              key={style}
                                              onClick={(e) => { e.stopPropagation(); setCoverStyle(style); }}
                                              className={`whitespace-nowrap px-2 py-1 rounded-md text-[10px] font-bold border transition-all flex-shrink-0 ${coverStyle === style ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                                          >
                                              {style.split('(')[0]}
                                          </button>
                                      ))}
                                  </div>
                                  <div className="flex gap-2">
                                      <div className="relative w-2/3">
                                          <select 
                                              value={coverStyle}
                                              onChange={(e) => setCoverStyle(e.target.value as ImageStyle)}
                                              className="w-full bg-slate-800 border border-slate-700 text-[10px] rounded-lg px-2 py-2 text-slate-300 outline-none focus:border-indigo-500"
                                              onClick={(e) => e.stopPropagation()} 
                                          >
                                              {Object.values(ImageStyle).map(s => <option key={s} value={s}>{s.split('(')[0]}</option>)}
                                          </select>
                                      </div>
                                      <div className="relative w-1/3">
                                          <select 
                                              value={quality}
                                              onChange={(e) => setQuality(e.target.value as any)}
                                              className="w-full bg-slate-800 border border-slate-700 text-[10px] rounded-lg px-2 py-2 text-slate-300 outline-none focus:border-indigo-500"
                                              onClick={(e) => e.stopPropagation()} 
                                          >
                                              <option value="Standard">Std</option>
                                              <option value="High">High</option>
                                              <option value="Ultra">Ultra</option>
                                          </select>
                                      </div>
                                  </div>
                                  
                                  <button 
                                      onClick={(e) => { e.stopPropagation(); handleCreateCover(); }}
                                      disabled={isGeneratingCover}
                                      className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-900/20 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-indigo-500/30"
                                  >
                                      {isGeneratingCover ? <Loader2 size={14} className="animate-spin"/> : <Wand2 size={14}/>}
                                      ساخت کاور هوشمند
                                  </button>
                              </div>
                          </div>
                      )}
                  </div>

                  {/* Actions */}
                  <div className="p-3">
                      <div className="flex justify-between mb-3">
                          <div className="flex gap-4">
                              <Heart size={24} className="hover:text-red-500 cursor-pointer transition-colors" />
                              <MessageCircle size={24} className="hover:text-slate-400 cursor-pointer transition-colors -rotate-90" />
                              <Share2 size={24} className="hover:text-slate-400 cursor-pointer transition-colors" />
                          </div>
                          <Bookmark size={24} className="hover:text-slate-400 cursor-pointer transition-colors" />
                      </div>
                      
                      <div className="text-sm font-semibold mb-2">1,234 likes</div>
                      
                      <div className="text-sm leading-relaxed mb-2">
                          <span className="font-semibold mr-2">kaptionfa_user</span>
                          <span className="text-slate-100" dir="auto">{result.caption_fa}</span>
                      </div>

                      <div className="text-sm text-blue-400 mb-2 flex flex-wrap gap-1" dir="rtl">
                          {result.hashtags.map((tag, i) => (
                              <span key={i}>{tag}</span>
                          ))}
                      </div>

                      <div className="text-[10px] text-slate-500 uppercase tracking-wide mt-2">
                          2 hours ago
                      </div>
                  </div>
              </div>

              {coverUrl && (
                  <a 
                      href={coverUrl} 
                      download={`kaptionfa-cover-${Date.now()}.png`}
                      className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-900/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5"
                  >
                      <Download size={18} />
                      دانلود تصویر کاور
                  </a>
              )}
          </div>
      )}

      {/* Image Zoom Modal */}
      {isZoomed && coverUrl && (
          <div 
             className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in" 
             onClick={() => setIsZoomed(false)}
          >
              <button 
                  className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all hover:scale-110 active:scale-95" 
                  onClick={() => setIsZoomed(false)}
              >
                  <X size={28} />
              </button>
              
              <div className="relative max-w-6xl w-full max-h-[85vh] flex flex-col items-center">
                  <img 
                      src={coverUrl} 
                      className="max-w-full max-h-[80vh] rounded-xl shadow-2xl border border-white/10 object-contain animate-scale-in" 
                      onClick={(e) => e.stopPropagation()} 
                      alt="Generated cover image"
                  />
                  
                  <div className="mt-6 flex gap-4 animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
                      <a 
                          href={coverUrl} 
                          download={`cover-${Date.now()}.png`} 
                          className="px-8 py-3 bg-white text-indigo-900 rounded-xl text-base font-bold hover:bg-indigo-50 transition-colors shadow-2xl flex items-center gap-2 transform hover:-translate-y-1"
                      >
                          <Download size={20}/> دانلود تصویر
                      </a>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

const SparklesIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M9 3v4"/><path d="M3 5h4"/><path d="M3 9h4"/></svg>
);

export default ResultCard;