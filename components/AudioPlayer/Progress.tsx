import React, { useState, useEffect, useRef } from 'react';

interface ProgressBarProps {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  duration: number;
  onSeekStart?: () => void;
  onSeekEnd?: (time: number) => void;
  className?: string;
}

export const ProgressBar = React.memo(({ audioRef, duration, onSeekStart, onSeekEnd, className }: ProgressBarProps) => {
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const update = () => {
      if (audioRef.current && !isDraggingRef.current) {
        const currentTime = audioRef.current.currentTime;
        const progress = (currentTime / (duration || 1)) * 100;
        
        if (barRef.current) {
          barRef.current.style.width = `${progress}%`;
        }
        if (inputRef.current) {
          inputRef.current.value = currentTime.toString();
        }
      }
      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioRef, duration]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // This is handled by inputRef update in loop when not dragging, 
    // and by browser when dragging.
    // We might need to update the visual bar while dragging.
    if (isDraggingRef.current) {
      const val = parseFloat(e.target.value);
      const progress = (val / (duration || 1)) * 100;
      if (barRef.current) {
        barRef.current.style.width = `${progress}%`;
      }
    }
  };

  const handleMouseDown = () => {
    isDraggingRef.current = true;
    onSeekStart?.();
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLInputElement> | React.TouchEvent<HTMLInputElement>) => {
    isDraggingRef.current = false;
    if (audioRef.current && inputRef.current) {
      const val = parseFloat(inputRef.current.value);
      audioRef.current.currentTime = val;
      onSeekEnd?.(val);
    }
  };

  return (
    <div className={`relative h-2 md:h-3 w-full bg-zinc-900 rounded-full cursor-pointer overflow-hidden border border-white/[0.03] ${className}`}>
      <input 
        ref={inputRef}
        type="range" 
        min="0" 
        max={duration || 100} 
        step="0.1"
        defaultValue="0"
        onChange={handleChange} 
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
        onMouseUp={handleMouseUp}
        onTouchEnd={handleMouseUp}
        onClick={(e) => e.stopPropagation()} 
        className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-pointer touch-none" 
      />
      <div 
        ref={barRef}
        className="absolute top-0 left-0 h-full bg-yellow-500 transition-none ease-linear will-change-[width]" 
        style={{ width: `0%` }} 
      />
    </div>
  );
});

export const CompactProgressBar = React.memo(({ audioRef, duration }: { audioRef: React.RefObject<HTMLAudioElement | null>, duration: number }) => {
  const barRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      if (audioRef.current && barRef.current) {
        const progress = (audioRef.current.currentTime / (duration || 1)) * 100;
        barRef.current.style.width = `${progress}%`;
      }
      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioRef, duration]);

  return (
    <div className="relative h-[3px] group w-full">
      <div className="relative w-full h-full bg-white/10 overflow-hidden">
         <div 
            ref={barRef}
            className="h-full bg-yellow-500 transition-none ease-linear will-change-[width]"
            style={{ width: `0%` }}
         />
      </div>
    </div>
  );
});

export const TimeDisplay = React.memo(({ audioRef, duration }: { audioRef: React.RefObject<HTMLAudioElement | null>, duration: number }) => {
  const [displayTime, setDisplayTime] = useState("0:00");
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(-1);

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const update = () => {
      if (audioRef.current) {
        const t = Math.floor(audioRef.current.currentTime);
        if (t !== lastTimeRef.current) {
          lastTimeRef.current = t;
          setDisplayTime(formatTime(t));
        }
      }
      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioRef]);

  return (
    <div className="w-full flex justify-between text-[11px] font-mono text-zinc-400 tabular-nums font-black tracking-[0.2em] px-1 select-none">
       <span>{displayTime}</span>
       <span>{formatTime(duration)}</span>
    </div>
  );
});

