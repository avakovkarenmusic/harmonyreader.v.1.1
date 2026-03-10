
import React from 'react';
import { Home, Music2, Library, Heart, Search, Settings, ListMusic, Clock, X } from 'lucide-react';

interface SidebarProps {
  onClose?: () => void;
}

const Sidebar = React.memo(({ onClose }: SidebarProps) => {
  const menuItems = [
    { icon: Home, label: 'Главная', active: true },
    { icon: Search, label: 'Обзор', active: false },
    { icon: Library, label: 'Моя медиатека', active: false },
  ];

  const categories = [
    { icon: ListMusic, label: 'Плейлисты' },
    { icon: Clock, label: 'Недавние' },
    { icon: Heart, label: 'Любимые треки' }
  ];

  return (
    <div className="w-72 h-full bg-black border-r border-white/5 flex flex-col p-6 overflow-y-auto custom-scrollbar">
      <div className="flex items-center justify-between mb-10">
        <div className="flex flex-col">
          <h1 className="text-xl font-black tracking-tighter text-white uppercase italic">HarmonyReader</h1>
          <span className="text-[10px] font-mono text-zinc-600 tracking-widest">версия 1.1</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="md:hidden p-2 text-zinc-500 hover:text-white">
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="space-y-8 flex-1">
        <div className="space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.label}
              className={`w-full flex items-center gap-4 px-3 py-2.5 rounded-xl transition-all ${
                item.active ? 'bg-zinc-900 text-white border border-white/5 shadow-xl' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
              }`}
            >
              <item.icon size={20} />
              <span className="font-bold text-sm">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <h2 className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] px-3">Твоя музыка</h2>
          <div className="space-y-1">
            {categories.map((cat) => (
              <button key={cat.label} className="w-full flex items-center gap-4 px-3 py-2 text-zinc-500 hover:text-yellow-500 hover:bg-yellow-500/5 rounded-lg transition-all text-left group">
                <cat.icon size={18} className="flex-shrink-0 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-sm">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="pt-6 mt-auto border-t border-white/5">
         <button className="w-full flex items-center gap-4 px-3 py-2 text-zinc-500 hover:text-white transition-colors group">
          <Settings size={20} className="group-hover:rotate-45 transition-transform" />
          <span className="font-bold text-sm">Настройки</span>
        </button>
      </div>
    </div>
  );
});

export default Sidebar;
