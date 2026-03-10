import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Music } from 'lucide-react';

interface VolumeControlProps {
  value: number;
  onChange: (val: number) => void;
  icon: any;
  side: 'left' | 'right';
  onIconClick?: (e: React.MouseEvent) => void;
}

export const VolumeControl = React.memo(({ 
  value, 
  onChange, 
  icon: Icon, 
  side,
  onIconClick
}: VolumeControlProps) => {
  const [localValue, setLocalValue] = useState(value);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) {
      setLocalValue(value);
    }
  }, [value, isDragging]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    setLocalValue(newValue);
    onChange(newValue);
  };

  const handleDragStart = () => setIsDragging(true);
  const handleDragEnd = () => setIsDragging(false);

  const percentage = localValue * 100;

  const IconComponent = (
    <div 
      onClick={onIconClick}
      className={`w-8 md:w-10 h-10 flex items-center flex-shrink-0 ${side === 'left' ? 'justify-start' : 'justify-end'} ${onIconClick ? 'cursor-pointer hover:text-white hover:scale-110 active:scale-95 transition-all' : ''} text-zinc-500`}
    >
       <Icon size={18} className="md:w-5 md:h-5" />
    </div>
  );

  return (
    <div className="flex items-center gap-1 md:gap-2 lg:gap-3 select-none touch-none" onClick={e => e.stopPropagation()}>
      {side === 'right' && IconComponent}

      <div className="w-24 md:w-28 lg:w-40 h-10 relative flex items-center justify-center group">
         <div className="w-full h-1.5 bg-zinc-800 rounded-full relative overflow-hidden pointer-events-none">
            <div 
              className="absolute top-0 left-0 h-full bg-yellow-500 rounded-full transition-none" 
              style={{ width: `${percentage}%` }}
            />
         </div>

         <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={localValue}
            onChange={handleChange}
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
            onMouseUp={handleDragEnd}
            onTouchEnd={handleDragEnd}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-50 m-0 p-0 appearance-none"
         />
      </div>

      {side === 'left' && IconComponent}
    </div>
  );
});

interface VerticalVolumeControlProps {
  value: number;
  onChange: (val: number) => void;
  icon: any;
  isOpen: boolean;
  setIsOpen: (val: boolean) => void;
  side: 'left' | 'right';
  children?: React.ReactNode;
}

export const VerticalVolumeControl = React.memo(({ value, onChange, icon: Icon, isOpen, setIsOpen, side, children }: VerticalVolumeControlProps) => {
  const [localValue, setLocalValue] = useState(value);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDragging) {
      setLocalValue(value);
    }
  }, [value, isDragging]);

  const handlePointerEvent = (clientY: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    let y = clientY - rect.top;
    let newPercentage = 1 - (y / rect.height);
    newPercentage = Math.max(0, Math.min(1, newPercentage));
    setLocalValue(newPercentage);
    onChange(newPercentage);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    handlePointerEvent(e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isDragging) {
      handlePointerEvent(e.clientY);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const percentage = localValue * 100;
  
  return (
    <div className="relative pointer-events-auto lg:hidden">
      <button 
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className="p-3 text-zinc-500 hover:text-white transition-colors"
      >
        <Icon size={20} />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-[110]" 
            onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
            onTouchStart={(e) => { e.stopPropagation(); setIsOpen(false); }}
          />
          <div 
            className={`absolute bottom-16 ${side === 'left' ? 'left-2' : 'right-2'} bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-2xl z-[120] flex flex-row items-start gap-6 animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto`}
            onClick={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
            onPointerDown={e => e.stopPropagation()}
          >
            {side === 'left' ? (
              <>
                <div 
                  ref={sliderRef}
                  className="relative h-40 w-8 flex items-center justify-center flex-shrink-0 cursor-pointer touch-none mt-1"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                >
                  <div className="absolute bottom-0 w-2 h-full bg-zinc-800 rounded-full overflow-hidden flex items-end pointer-events-none">
                    <div 
                      className="w-full bg-yellow-500 rounded-full transition-none" 
                      style={{ height: `${percentage}%` }}
                    />
                  </div>
                </div>
                {children && <div>{children}</div>}
              </>
            ) : (
              <div className="flex flex-col items-center gap-4">
                {children && <div>{children}</div>}
                <div 
                  ref={sliderRef}
                  className="relative h-40 w-8 flex items-center justify-center flex-shrink-0 cursor-pointer touch-none"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                >
                  <div className="absolute bottom-0 w-2 h-full bg-zinc-800 rounded-full overflow-hidden flex items-end pointer-events-none">
                    <div 
                      className="w-full bg-yellow-500 rounded-full transition-none" 
                      style={{ height: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
});
