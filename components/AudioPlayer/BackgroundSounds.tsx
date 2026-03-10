import React from 'react';
import { Music, Moon, CloudRain, Coffee, Speaker } from 'lucide-react';
import { BackgroundMusicState, GoogleFile } from '../../types';

// Используем надежные источники звуков от Google + плейсхолдер для Яндекса
export const AMBIENT_SOUNDS = [
  { id: 'none', label: 'Тишина', icon: Music, url: '' },
  { id: 'loneliness', label: 'Одиночество', icon: Moon, url: '' }, // URL будет загружен динамически
];

interface BackgroundListProps {
  bgState: BackgroundMusicState;
  setBgState: React.Dispatch<React.SetStateAction<BackgroundMusicState>>;
}

export const BackgroundList = React.memo(({ bgState, setBgState }: BackgroundListProps) => {
  return (
    <div className="flex-1 flex flex-col bg-zinc-900/50 rounded-3xl border border-white/5 overflow-hidden min-h-0 h-full">
      <div className="flex justify-center items-center border-b border-white/5 py-2 flex-shrink-0">
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
          АТМОСФЕРА
        </span>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 min-h-0">
        {AMBIENT_SOUNDS.map(s => (
          <button 
            key={s.id} 
            onClick={(e) => { e.stopPropagation(); setBgState(p => ({...p, type: s.id})); }} 
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-2xl transition-all text-left ${bgState.type === s.id ? 'bg-yellow-500 text-black font-bold' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
          >
            <s.icon size={14} className="flex-shrink-0" />
            <span className="text-xs truncate">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
});

interface TrackListProps {
  files?: GoogleFile[];
  currentTrack?: GoogleFile | null;
  onSelectTrack?: (file: GoogleFile) => void;
  isBoostEnabled?: boolean;
  setIsBoostEnabled?: (val: boolean) => void;
}

export const TrackList = React.memo(({ files, currentTrack, onSelectTrack, isBoostEnabled, setIsBoostEnabled }: TrackListProps) => {
  return (
    <div className="flex-1 flex flex-col bg-zinc-900/50 rounded-3xl border border-white/5 overflow-hidden min-h-0 h-full">
      <div className="flex justify-center items-center border-b border-white/5 py-2 flex-shrink-0">
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
          ТРЕКИ
        </span>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 min-h-0">
        {files?.map((file, idx) => (
          <button 
            key={file.id} 
            onClick={(e) => { e.stopPropagation(); onSelectTrack?.(file); }}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-2xl transition-all text-left ${currentTrack?.id === file.id ? 'bg-white text-black font-bold' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
          >
            <span className="text-[9px] font-mono opacity-50 w-3 flex-shrink-0">{idx + 1}</span>
            <span className="text-xs truncate flex-1">{file.name.replace(/\.mp3$/i, '')}</span>
          </button>
        ))}
      </div>
    </div>
  );
});

interface BackgroundSoundsProps extends BackgroundListProps, TrackListProps {}

export const BackgroundSounds = React.memo(({ bgState, setBgState, files, currentTrack, onSelectTrack, isBoostEnabled, setIsBoostEnabled }: BackgroundSoundsProps) => {
  return (
    <div className="flex gap-4 w-full max-w-5xl mt-2 h-full min-h-[150px]">
      <div className="flex w-full gap-3 flex-1 min-h-0 h-full">
        <BackgroundList bgState={bgState} setBgState={setBgState} />
        <TrackList 
          files={files} 
          currentTrack={currentTrack} 
          onSelectTrack={onSelectTrack} 
          isBoostEnabled={isBoostEnabled}
          setIsBoostEnabled={setIsBoostEnabled}
        />
      </div>
    </div>
  );
});
