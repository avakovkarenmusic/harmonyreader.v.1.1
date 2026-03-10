import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  SkipBack, SkipForward, Volume2, Music, ChevronDown, Share2,
  RotateCcw, RotateCw, X, Disc, Speaker
} from 'lucide-react';
import { GoogleFile, PlaybackState, BackgroundMusicState } from '../../types';
import { YandexDiskService } from '../../services/yandexDiskService';
import { VolumeControl, VerticalVolumeControl } from './Volume';
import { PlayButton } from './Controls';
import { ProgressBar, CompactProgressBar, TimeDisplay } from './Progress';
import { BackgroundSounds, AMBIENT_SOUNDS, BackgroundList, TrackList } from './BackgroundSounds';

interface AudioPlayerProps {
  currentTrack: GoogleFile | null;
  audioUrl: string | null;
  onNext: () => void;
  onPrev: () => void;
  files?: GoogleFile[];
  onSelectTrack?: (file: GoogleFile) => void;
}

const YANDEX_LONELINESS_FOLDER = 'https://disk.yandex.ru/d/OeraUSrMAQzUwg';

const AudioPlayer: React.FC<AudioPlayerProps> = ({ currentTrack, audioUrl, onNext, onPrev, files, onSelectTrack }) => {
  // Removed currentTime from state to avoid re-renders
  const [state, setState] = useState<Omit<PlaybackState, 'currentTime'>>(() => {
    const savedVolume = localStorage.getItem('player_volume');
    return {
      isPlaying: false,
      duration: 0,
      volume: savedVolume ? parseFloat(savedVolume) : 0.8,
      repeat: 'none',
      shuffle: false,
    };
  });

  const [bgState, setBgState] = useState<BackgroundMusicState>({
    type: 'none',
    volume: 0.3,
    isPlaying: false
  });
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [isBgMenuOpen, setIsBgMenuOpen] = useState(false);
  const [isTrackMenuOpen, setIsTrackMenuOpen] = useState(false);
  const [isBgVolumeOpen, setIsBgVolumeOpen] = useState(false);
  const [isTrackVolumeOpen, setIsTrackVolumeOpen] = useState(false);
  const [isBoostEnabled, setIsBoostEnabled] = useState(false);
  
  const touchStartY = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);

  // Update Gain values
  useEffect(() => {
    if (audioRef.current) {
      // Без Web Audio API максимальная громкость = 1.0
      // Усиление просто ставит громкость на максимум, если она была ниже
      audioRef.current.volume = isBoostEnabled ? 1.0 : Math.min(state.volume, 1.0);
    }
  }, [state.volume, isBoostEnabled]);

  useEffect(() => {
    if (bgAudioRef.current) {
      bgAudioRef.current.volume = Math.min(bgState.volume, 1.0);
    }
  }, [bgState.volume]);

  // Background Audio Effect
  useEffect(() => {
    const updateBgAudio = async () => {
      if (!bgAudioRef.current) return;
      
      const sound = AMBIENT_SOUNDS.find(s => s.id === bgState.type);
      let targetUrl = sound?.url || '';
      
      if (sound?.id === 'loneliness') {
        try {
          // Use a cached service instance if possible, but creating new is cheap
          const service = new YandexDiskService();
          const { files } = await service.listFiles(YANDEX_LONELINESS_FOLDER);
          
          if (files && files.length > 0) {
            targetUrl = files[0].webContentLink || await service.getDownloadUrl(YANDEX_LONELINESS_FOLDER, files[0].name);
          }
        } catch (error) {
          console.error("Error fetching background track:", error);
        }
      }

      if (!sound || !targetUrl) {
        bgAudioRef.current.pause();
        bgAudioRef.current.src = '';
        return;
      }

      if (targetUrl && !bgAudioRef.current.src.includes(targetUrl)) {
         bgAudioRef.current.src = targetUrl;
         bgAudioRef.current.load();
      }
      
      if (targetUrl) {
        bgAudioRef.current.loop = true;
        bgAudioRef.current.play().catch(console.warn);
      }
    };

    updateBgAudio();
  }, [bgState.type]);

  // Main Audio Effect
  useEffect(() => {
    if (audioRef.current && audioUrl) {
      audioRef.current.src = audioUrl;
      // Volume is handled by gain node or effect above
      
      audioRef.current.play()
        .then(() => setState(prev => ({ ...prev, isPlaying: true })))
        .catch((err) => {
          console.warn("Playback prevented:", err);
          setState(prev => ({ ...prev, isPlaying: false }));
        });
    }
  }, [audioUrl]);

  const togglePlay = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!audioRef.current) return;
    
    if (state.isPlaying) {
      audioRef.current.pause();
      bgAudioRef.current?.pause();
    } else {
      // Сначала запускаем фоновый звук
      if (bgState.type !== 'none' && bgAudioRef.current?.src) {
         bgAudioRef.current.play().catch(() => {});
      }
      // Основной трек запускаем ПОСЛЕДНИМ, чтобы iOS отдал ему приоритет в Media Session
      audioRef.current.play().catch(() => {});
    }
    setState(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
  }, [state.isPlaying, bgState.type]);

  const seek = useCallback((seconds: number) => {
    if (audioRef.current) {
      const newTime = Math.max(0, Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + seconds));
      audioRef.current.currentTime = newTime;
      // No state update needed for currentTime
    }
  }, []);

  // Media Session API для фонового воспроизведения
  useEffect(() => {
    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name.replace(/\.mp3$/i, ''),
        artist: 'HarmonyReader',
      });

      navigator.mediaSession.setActionHandler('play', async () => {
        if (!state.isPlaying) togglePlay();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (state.isPlaying) togglePlay();
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const skipTime = details.seekOffset || 15;
        seek(-skipTime);
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const skipTime = details.seekOffset || 15;
        seek(skipTime);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        onPrev();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        onNext();
      });
    }
  }, [currentTrack, state.isPlaying, togglePlay, seek, onPrev, onNext]);

  // Управление фоновым воспроизведением при сворачивании
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'hidden') {
        // iOS глушит звук, если играют два аудиоэлемента в фоне.
        // Поэтому при сворачивании мы ставим фоновый шум на паузу.
        if (bgAudioRef.current && !bgAudioRef.current.paused) {
          bgAudioRef.current.pause();
          bgAudioRef.current.dataset.wasPlaying = 'true';
        }
      } else if (document.visibilityState === 'visible') {
        // При возвращении возобновляем фоновый шум
        if (bgAudioRef.current && bgAudioRef.current.dataset.wasPlaying === 'true') {
          bgAudioRef.current.play().catch(console.error);
          bgAudioRef.current.dataset.wasPlaying = 'false';
        }
        // Принудительно вызываем play() для основного аудио, если оно должно играть
        if (audioRef.current && state.isPlaying && audioRef.current.paused) {
          audioRef.current.play().catch(console.error);
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [state.isPlaying, bgState.type]);

  const handleDurationChange = useCallback(() => {
    if (audioRef.current) {
      setState(prev => ({ ...prev, duration: audioRef.current!.duration || 0 }));
    }
  }, []);

  // Touch handlers for expansion
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isExpanded) return;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isExpanded || touchStartY.current === null) return;
    // logic...
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isExpanded || touchStartY.current === null) return;
    const deltaY = touchStartY.current - e.changedTouches[0].clientY;
    if (deltaY > 30) setIsExpanded(true);
    touchStartY.current = null;
  };

  return (
    <div 
      className={`fixed bottom-0 left-0 right-0 z-[100] transition-all duration-700 ${
        isExpanded ? 'h-full overflow-hidden' : 'h-20 overflow-visible'
      }`}
      onClick={() => !isExpanded && setIsExpanded(true)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-zinc-950/95 backdrop-blur-3xl border-t border-white/5 shadow-[0_-20px_100px_rgba(0,0,0,0.95)] pointer-events-none -z-10" />

      <audio 
        ref={audioRef} 
        onDurationChange={handleDurationChange}
        onEnded={onNext} 
        onPlay={() => setState(prev => ({ ...prev, isPlaying: true }))}
        onPause={() => setState(prev => ({ ...prev, isPlaying: false }))}
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        preload="auto"
        playsInline
      />
      <audio 
        ref={bgAudioRef} 
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        preload="auto"
        playsInline
      />

      {/* COMPACT VIEW */}
      {!isExpanded && (
        <div className="w-full h-full flex flex-col justify-center relative">
          <div className="absolute top-0 left-0 right-0 z-30 w-full" onClick={(e) => e.stopPropagation()}>
            <CompactProgressBar audioRef={audioRef} duration={state.duration} />
          </div>

          <div className="w-full max-w-[1920px] mx-auto px-4 md:px-12 flex items-center justify-center relative h-full">
            <div className="flex items-center justify-between w-full max-w-7xl relative z-[60] pointer-events-none h-full">
               
               {/* Background Volume */}
               <div className="relative pointer-events-auto flex items-center flex-1 justify-start basis-0">
                 {isBgMenuOpen && (
                   <div className="hidden lg:block">
                     <div className="fixed inset-0 z-[100] cursor-default bg-black/50 md:bg-transparent pointer-events-auto" onClick={(e) => { e.stopPropagation(); setIsBgMenuOpen(false); }} />
                     <div className="absolute bottom-16 left-0 w-64 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-2xl p-2 shadow-2xl z-[200] flex flex-col gap-1 pointer-events-auto">
                        <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 mb-1">
                          <span className="text-[10px] uppercase font-black tracking-widest text-zinc-500">Атмосфера</span>
                          <button onClick={(e) => { e.stopPropagation(); setIsBgMenuOpen(false); }} className="text-zinc-500 hover:text-white"><X size={14}/></button>
                        </div>
                        {AMBIENT_SOUNDS.map(s => (
                          <button key={s.id} onClick={(e) => { e.stopPropagation(); setBgState(p => ({ ...p, type: s.id })) }} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${bgState.type === s.id ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}>
                            <s.icon size={16} />
                            <span className="text-xs font-bold">{s.label}</span>
                          </button>
                        ))}
                     </div>
                   </div>
                 )}
                 <div className="hidden lg:block">
                   <VolumeControl 
                      value={bgState.volume}
                      onChange={(v) => setBgState(p => ({ ...p, volume: v }))}
                      icon={Music}
                      side="left"
                      onIconClick={(e) => { e.stopPropagation(); setIsBgMenuOpen(!isBgMenuOpen); }}
                   />
                 </div>
                 <VerticalVolumeControl 
                    value={bgState.volume}
                    onChange={(v) => setBgState(p => ({ ...p, volume: v }))}
                    icon={Music}
                    isOpen={isBgVolumeOpen}
                    setIsOpen={setIsBgVolumeOpen}
                    side="left"
                 >
                    <div className="flex flex-col gap-1 w-40">
                      <div className="flex items-center justify-between px-2 py-1 border-b border-white/5 mb-1">
                        <span className="text-[10px] uppercase font-black tracking-widest text-zinc-500">Атмосфера</span>
                      </div>
                      {AMBIENT_SOUNDS.map(s => (
                        <button key={s.id} onClick={(e) => { e.stopPropagation(); setBgState(p => ({ ...p, type: s.id })) }} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${bgState.type === s.id ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}>
                          <s.icon size={16} />
                          <span className="text-xs font-bold">{s.label}</span>
                        </button>
                      ))}
                    </div>
                 </VerticalVolumeControl>
               </div>

               {/* Mobile Controls (grouped for consistent spacing) */}
               <div className="flex md:hidden flex-shrink-0 items-center justify-center gap-4 pointer-events-auto">
                   <button onClick={(e) => { e.stopPropagation(); onPrev(); }} className="text-zinc-500 hover:text-white p-1">
                       <SkipBack size={20} fill="currentColor" strokeWidth={0} />
                   </button>
                   <button onClick={(e) => { e.stopPropagation(); seek(-15); }} className="text-zinc-500 hover:text-white p-1">
                       <RotateCcw size={20} />
                   </button>
                   <PlayButton isPlaying={state.isPlaying} onClick={togglePlay} size="w-12 h-12" iconSize={24} />
                   <button onClick={(e) => { e.stopPropagation(); seek(15); }} className="text-zinc-500 hover:text-white p-1">
                       <RotateCw size={20} />
                   </button>
                   <button onClick={(e) => { e.stopPropagation(); onNext(); }} className="text-zinc-500 hover:text-white p-1">
                       <SkipForward size={20} fill="currentColor" strokeWidth={0} />
                   </button>
               </div>

               {/* Desktop Center Controls */}
               <div className="hidden md:flex flex-1 basis-0 items-center justify-center gap-6 pointer-events-auto">
                  <button onClick={(e) => { e.stopPropagation(); onPrev(); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-1">
                      <SkipBack size={20} fill="currentColor" strokeWidth={0} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); seek(-15); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-1">
                      <RotateCcw size={20} />
                  </button>
                  <PlayButton isPlaying={state.isPlaying} onClick={togglePlay} size="w-14 h-14" iconSize={24} />
                  <button onClick={(e) => { e.stopPropagation(); seek(15); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-1">
                      <RotateCw size={20} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); onNext(); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-1">
                      <SkipForward size={20} fill="currentColor" strokeWidth={0} />
                  </button>
               </div>

               {/* Track Volume */}
               <div className="relative pointer-events-auto flex items-center flex-1 justify-end basis-0">
                  <div className="hidden lg:block relative">
                    {isTrackMenuOpen && (
                      <div className="hidden lg:block">
                        <div className="fixed inset-0 z-[100] cursor-default bg-black/50 md:bg-transparent pointer-events-auto" onClick={(e) => { e.stopPropagation(); setIsTrackMenuOpen(false); }} />
                        <div className="absolute bottom-16 right-0 w-48 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-2xl p-3 shadow-2xl z-[200] flex flex-col gap-2 pointer-events-auto">
                           <div className="flex items-center justify-between px-1 py-1 border-b border-white/5 mb-1">
                             <span className="text-[10px] uppercase font-black tracking-widest text-zinc-500">Усиление</span>
                             <button onClick={(e) => { e.stopPropagation(); setIsTrackMenuOpen(false); }} className="text-zinc-500 hover:text-white"><X size={14}/></button>
                           </div>
                           <button 
                             onClick={(e) => { e.stopPropagation(); setIsBoostEnabled(!isBoostEnabled); }} 
                             className={`flex items-center justify-center p-3 rounded-full transition-colors ${isBoostEnabled ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                             title={isBoostEnabled ? 'Усиление включено' : 'Усиление выключено'}
                           >
                             <Speaker size={20} />
                           </button>
                        </div>
                      </div>
                    )}
                    <VolumeControl 
                      value={state.volume}
                      onChange={(v) => {
                        setState(s => ({ ...s, volume: v }));
                        localStorage.setItem('player_volume', v.toString());
                      }}
                      icon={Volume2}
                      side="right"
                      onIconClick={(e) => { e.stopPropagation(); setIsTrackMenuOpen(!isTrackMenuOpen); }}
                    />
                  </div>
                  <VerticalVolumeControl 
                    value={state.volume}
                    onChange={(v) => {
                      setState(s => ({ ...s, volume: v }));
                      localStorage.setItem('player_volume', v.toString());
                    }}
                    icon={Volume2}
                    isOpen={isTrackVolumeOpen}
                    setIsOpen={setIsTrackVolumeOpen}
                    side="right"
                  >
                    <div className="flex items-center justify-center">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setIsBoostEnabled(!isBoostEnabled); }} 
                        className={`flex items-center justify-center p-3 rounded-full transition-colors ${isBoostEnabled ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                        title={isBoostEnabled ? 'Усиление включено' : 'Усиление выключено'}
                      >
                        <Speaker size={20} />
                      </button>
                    </div>
                  </VerticalVolumeControl>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* EXPANDED VIEW */}
      {isExpanded && (
        <div className="h-full w-full max-w-[1920px] mx-auto p-6 md:p-12 flex flex-col items-center justify-start md:justify-between overflow-hidden">
          <div className="w-full flex justify-between items-center mb-4 landscape:mb-2 flex-shrink-0">
            <button onClick={(e) => { e.stopPropagation(); setIsExpanded(false); }} className="p-3 bg-zinc-900/50 hover:bg-zinc-900 rounded-full text-zinc-400 hover:text-white transition-colors">
              <ChevronDown size={32} className="landscape:w-6 landscape:h-6 md:w-8 md:h-8" />
            </button>
             <div className="flex-1" />
            <button className="p-3 bg-zinc-900/50 hover:bg-zinc-900 rounded-full text-zinc-400 hover:text-white">
              <Share2 size={24} className="landscape:w-5 landscape:h-5 md:w-6 md:h-6" />
            </button>
          </div>

          {/* Desktop 3-column layout / Mobile & Tablet layout */}
          <div className="flex-1 w-full flex flex-col landscape:flex-row lg:flex-row gap-4 landscape:gap-4 lg:gap-8 min-h-0 overflow-hidden relative">
            
            {/* Left Column: Background Sounds (Desktop & Mobile Landscape) */}
            <div className="hidden lg:flex landscape:flex flex-col w-1/4 min-h-0 overflow-hidden z-0">
              <BackgroundList bgState={bgState} setBgState={setBgState} />
            </div>

            {/* Center Column: Art & Controls (Desktop) / Main Content (Mobile/Tablet) */}
            <div className="flex-1 flex flex-col lg:w-1/2 min-h-0 overflow-visible z-20">
              <div className="flex-none flex flex-col items-center justify-start md:justify-center w-full py-2 md:py-4 mb-2 md:mb-8 landscape:py-1 landscape:mb-2 lg:landscape:py-4 lg:landscape:mb-8 flex-shrink-0 min-h-0 overflow-hidden">
                   <div className={`relative aspect-square max-h-[20dvh] md:max-h-[30dvh] lg:max-h-[35dvh] w-auto bg-zinc-900 rounded-[3rem] md:rounded-[5.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.8)] border border-white/5 hidden md:flex landscape:hidden lg:flex items-center justify-center transition-all duration-1000 ${state.isPlaying ? 'scale-105 shadow-yellow-500/5' : 'scale-100 opacity-60'}`}>
                      <div className="absolute inset-0 bg-gradient-to-tr from-yellow-500/10 to-white/5 opacity-40 rounded-[inherit]" />
                      <Disc className={`${state.isPlaying ? 'animate-spin-slow' : ''} text-yellow-500/10 relative z-10 w-[40%] h-[40%]`} />
                   </div>
                   
                   <div className="text-center px-4 md:px-10 w-full mt-0 md:mt-6 landscape:mt-0 lg:landscape:mt-6 flex-shrink-0">
                     <h2 className="text-lg md:text-2xl lg:text-3xl font-black text-white tracking-tight line-clamp-2 leading-snug">
                       {currentTrack?.name || 'Трек не выбран'}
                     </h2>
                   </div>
                </div>

                <div className="w-full flex flex-col items-center gap-4 md:gap-6 landscape:gap-2 lg:landscape:gap-6 mt-2 md:mt-auto flex-1 min-h-0 overflow-hidden">
                  {/* Progress Bar */}
                  <div className="w-full flex flex-col gap-5 flex-shrink-0">
                    <TimeDisplay audioRef={audioRef} duration={state.duration} />
                    <ProgressBar audioRef={audioRef} duration={state.duration} />
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-between md:justify-center w-full px-4 md:px-0 gap-2 md:gap-8 flex-shrink-0">
                    <button onClick={(e) => { e.stopPropagation(); onPrev(); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125">
                       <SkipBack className="w-7 h-7 md:w-8 md:h-8" fill="currentColor" strokeWidth={0} />
                    </button>
                    
                    <button onClick={(e) => { e.stopPropagation(); seek(-15); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-2 md:p-3 rounded-full hover:bg-white/5">
                       <RotateCcw className="w-6 h-6 md:w-7 md:h-7" />
                    </button>

                    <PlayButton 
                      isPlaying={state.isPlaying} 
                      onClick={togglePlay} 
                      size="w-20 h-20 md:w-24 md:h-24" 
                      iconSize={32} 
                    />

                    <button onClick={(e) => { e.stopPropagation(); seek(15); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125 p-2 md:p-3 rounded-full hover:bg-white/5">
                       <RotateCw className="w-6 h-6 md:w-7 md:h-7" />
                    </button>

                    <button onClick={(e) => { e.stopPropagation(); onNext(); }} className="text-zinc-500 hover:text-white transition-transform hover:scale-125">
                       <SkipForward className="w-7 h-7 md:w-8 md:h-8" fill="currentColor" strokeWidth={0} />
                    </button>
                  </div>

                  {/* Volumes (Expanded View) */}
                  <div className="w-full flex justify-center items-center gap-1 md:portrait:gap-2 md:landscape:gap-1 lg:gap-4 flex-shrink-0">
                     <div className="flex justify-end flex-1 md:flex-none">
                         <VolumeControl 
                            value={bgState.volume}
                            onChange={(v) => setBgState(p => ({ ...p, volume: v }))}
                            icon={Music}
                            side="left"
                         />
                     </div>
                     <div className="flex items-center justify-center px-1 md:portrait:px-2 md:landscape:px-1 lg:px-2 relative group/debug">
                       {/* Visual distance indicator for tablet LANDSCAPE (8px) */}
                       <div className="hidden md:landscape:flex lg:landscape:hidden absolute -left-2 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-cyan-400 items-center justify-center">
                         <div className="absolute -top-5 left-0 right-0 text-[10px] font-bold font-mono text-cyan-400 whitespace-nowrap">8px</div>
                       </div>
                       <div className="hidden md:landscape:flex lg:landscape:hidden absolute -right-2 top-1/2 -translate-y-1/2 w-2 h-0.5 bg-cyan-400 items-center justify-center">
                         <div className="absolute -top-5 left-0 right-0 text-[10px] font-bold font-mono text-cyan-400 whitespace-nowrap">8px</div>
                       </div>
                       
                       <button 
                         onClick={(e) => { e.stopPropagation(); setIsBoostEnabled(!isBoostEnabled); }} 
                         className={`transition-all hover:scale-110 ${isBoostEnabled ? 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'text-zinc-500 hover:text-white'}`}
                         title={isBoostEnabled ? 'Усиление включено' : 'Усиление выключено'}
                       >
                         <Speaker size={20} />
                       </button>
                     </div>
                     <div className="flex justify-start flex-1 md:flex-none">
                         <VolumeControl 
                            value={state.volume}
                            onChange={(v) => {
                              setState(s => ({ ...s, volume: v }));
                              localStorage.setItem('player_volume', v.toString());
                            }}
                            icon={Volume2}
                            side="right"
                         />
                     </div>
                  </div>
                </div>
              </div>

              {/* Mobile/Tablet Lists (Hidden on Desktop & Landscape) */}
              <div className="flex-1 w-full min-h-0 overflow-hidden lg:hidden landscape:hidden pb-4 mt-4">
                <BackgroundSounds 
                  bgState={bgState} 
                  setBgState={setBgState} 
                  files={files} 
                  currentTrack={currentTrack} 
                  onSelectTrack={onSelectTrack} 
                  isBoostEnabled={isBoostEnabled}
                  setIsBoostEnabled={setIsBoostEnabled}
                />
              </div>

            {/* Right Column: Tracks (Desktop & Mobile Landscape) */}
            <div className="hidden lg:flex landscape:flex flex-col w-1/4 min-h-0 overflow-hidden z-0">
              <TrackList 
                files={files} 
                currentTrack={currentTrack} 
                onSelectTrack={onSelectTrack} 
                isBoostEnabled={isBoostEnabled}
                setIsBoostEnabled={setIsBoostEnabled}
              />
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default AudioPlayer;
