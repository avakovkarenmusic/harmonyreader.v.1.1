import React from 'react';
import { Play, Pause } from 'lucide-react';

interface PlayButtonProps {
  isPlaying: boolean;
  onClick: (e?: React.MouseEvent) => void;
  size: string;
  iconSize: number;
}

export const PlayButton = React.memo(({ 
  isPlaying, 
  onClick, 
  size, 
  iconSize 
}: PlayButtonProps) => (
  <button 
    onClick={onClick} 
    className={`${size} bg-white text-black rounded-full shadow-xl border-none outline-none flex justify-center items-center p-0 m-0 flex-shrink-0 cursor-pointer z-20 relative transition-transform duration-200 ease-out active:scale-95 hover:scale-110 hover:bg-zinc-200 will-change-transform`}
  >
    {isPlaying ? (
      <Pause size={iconSize} fill="currentColor" strokeWidth={0} />
    ) : (
      <Play size={iconSize} fill="currentColor" strokeWidth={0} /> 
    )}
  </button>
));
