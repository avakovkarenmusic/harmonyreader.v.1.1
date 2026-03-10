
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import AudioPlayer from './components/AudioPlayer';
import { YandexDiskService } from './services/yandexDiskService';
import { GoogleFile } from './types';
import { 
  Loader2, Play, Menu, 
  Link as LinkIcon, AlertCircle, ArrowRight
} from 'lucide-react';

const TrackItem = React.memo(({ file, idx, isCurrent, onSelect }: { file: GoogleFile, idx: number, isCurrent: boolean, onSelect: (file: GoogleFile) => void }) => (
  <button 
    onClick={() => onSelect(file)}
    className={`group w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-left ${
      isCurrent 
        ? 'bg-white text-black scale-[1.01] shadow-xl z-10' 
        : 'bg-zinc-900/10 hover:bg-zinc-900/40 border border-white/[0.03] hover:border-white/10'
    }`}
  >
    <span className={`w-6 font-mono text-[10px] font-black ${isCurrent ? 'text-black/30' : 'text-zinc-700'}`}>
      {(idx+1).toString().padStart(2, '0')}
    </span>
    <div className="flex-1 min-w-0">
       <h4 className="text-base font-bold truncate tracking-tight">
         {file.name.replace(/\.mp3$/i, '')}
       </h4>
    </div>
    {isCurrent && (
      <div className="flex gap-1.5 h-4 items-end mx-4">
        <div className="w-1.5 h-[100%] bg-black/60 rounded-full animate-[bounce_0.8s_infinite_0.1s]" />
        <div className="w-1.5 h-[60%] bg-black/60 rounded-full animate-[bounce_0.8s_infinite_0.3s]" />
        <div className="w-1.5 h-[80%] bg-black/60 rounded-full animate-[bounce_0.8s_infinite_0.5s]" />
      </div>
    )}
    <Play 
      size={20} 
      className={isCurrent ? 'text-black' : 'text-zinc-800 group-hover:text-yellow-500 transition-colors'} 
      fill="currentColor" 
    />
  </button>
));

const TrackList = React.memo(({ files, currentTrack, onSelectTrack }: { files: GoogleFile[], currentTrack: GoogleFile | null, onSelectTrack: (file: GoogleFile) => void }) => {
  return (
    <div className="space-y-1">
      {files.map((file, idx) => (
        <TrackItem 
          key={file.id} 
          file={file} 
          idx={idx} 
          isCurrent={currentTrack?.id === file.id} 
          onSelect={onSelectTrack} 
        />
      ))}
    </div>
  );
});

const App: React.FC = () => {
  // Use useMemo for service to ensure stability (though useState is also fine)
  const yandexService = useMemo(() => new YandexDiskService(), []);
  
  const [folderUrl, setFolderUrl] = useState('');
  const [folderName, setFolderName] = useState('Коллекция');
  const [files, setFiles] = useState<GoogleFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<GoogleFile | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedUrl = localStorage.getItem('last_yandex_url');
    if (savedUrl) {
      setFolderUrl(savedUrl);
      loadFolder(savedUrl);
    }
  }, []);

  const loadFolder = async (url: string) => {
    if (!url.trim()) return;

    setError(null);
    setIsLoading(true);
    try {
      const { name, files: audioFiles } = await yandexService.listFiles(url);
      
      // Натуральная сортировка (1, 2, 10, а не 1, 10, 2)
      audioFiles.sort((a, b) => 
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
      );

      setFolderName(name);
      setFiles(audioFiles);
      localStorage.setItem('last_yandex_url', url);
      if (audioFiles.length === 0) {
        setError("В этой папке не найдено аудиофайлов. Убедитесь, что в ней есть файлы .mp3");
      }
    } catch (err: any) {
      setError(err.message || "Не удалось загрузить файлы. Проверьте ссылку.");
      setFolderName("Ошибка загрузки");
    } finally {
      setIsLoading(false);
    }
  };

  const selectTrack = React.useCallback(async (file: GoogleFile) => {
    setCurrentTrack(file);
    
    if (file.webContentLink) {
      setAudioUrl(file.webContentLink);
      console.log("Using existing direct URL for track:", file.name);
      return;
    }

    setIsLoading(true);
    try {
      const freshUrl = await yandexService.getDownloadUrl(folderUrl, file.name);
      setAudioUrl(freshUrl);
      console.log("Successfully fetched fresh URL for track:", file.name);
    } catch (err: any) {
      console.error("Failed to get fresh download URL:", err.message || "Unknown error");
      setError("Не удалось получить ссылку на этот файл.");
    } finally {
      setIsLoading(false);
    }
  }, [folderUrl, yandexService]);

  const handleNext = React.useCallback(() => {
    if (files.length === 0 || !currentTrack) return;
    const idx = files.findIndex(f => f.id === currentTrack.id);
    const nextIdx = (idx + 1) % files.length;
    selectTrack(files[nextIdx]);
  }, [files, currentTrack, selectTrack]);

  const handlePrev = React.useCallback(() => {
    if (files.length === 0 || !currentTrack) return;
    const idx = files.findIndex(f => f.id === currentTrack.id);
    const prevIdx = (idx - 1 + files.length) % files.length;
    selectTrack(files[prevIdx]);
  }, [files, currentTrack, selectTrack]);

  const closeSidebar = React.useCallback(() => setIsSidebarOpen(false), []);

  return (
    <div className="flex h-[100dvh] w-full bg-[#050505] overflow-hidden text-zinc-100 flex-col md:flex-row font-sans select-none">
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-md z-[60] md:hidden transition-opacity duration-500 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={closeSidebar} 
      />
      
      <div className={`fixed inset-y-0 left-0 z-[70] transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-500 ease-out md:relative md:translate-x-0 h-full flex-shrink-0`}>
        <Sidebar onClose={closeSidebar} />
      </div>

      <main className="flex-1 flex flex-col h-full overflow-hidden relative min-w-0">
        <header className="relative h-20 px-4 md:px-8 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xl border-b border-white/5 flex-shrink-0 z-40">
          <div className="absolute left-4 md:left-8 flex items-center gap-4 z-10">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 text-zinc-400">
              <Menu size={24} />
            </button>
          </div>

          <div className="w-full max-w-2xl px-4 z-0 pl-16 md:pl-4">
            <div className="relative group flex items-center bg-zinc-900/40 border border-white/5 rounded-2xl focus-within:border-yellow-500/50 focus-within:bg-zinc-900/80 transition-all">
              <div className="pl-4 flex items-center justify-center pointer-events-none">
                <LinkIcon className={`transition-colors ${folderUrl ? 'text-yellow-500' : 'text-zinc-600'}`} size={16} />
              </div>
              <input 
                type="text" 
                placeholder="Вставьте ссылку на папку Яндекс Диска..." 
                value={folderUrl}
                onChange={(e) => setFolderUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadFolder(folderUrl)}
                className="w-full bg-transparent border-none focus:ring-0 py-3 px-3 text-sm focus:outline-none placeholder:text-zinc-700 text-center text-white"
              />
              <div className="pr-2 flex items-center justify-center min-w-[40px]">
                {folderUrl && !isLoading && (
                  <button 
                    onClick={() => loadFolder(folderUrl)}
                    className="p-2 bg-yellow-500 rounded-xl text-black hover:bg-yellow-400 active:scale-95 transition-all flex items-center justify-center"
                  >
                    <ArrowRight size={16} />
                  </button>
                )}
                {isLoading && (
                  <div className="flex items-center justify-center">
                    <Loader2 className="animate-spin text-yellow-500" size={18} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Content area with strictly managed overflow */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-10 pb-40">
          <div className="max-w-6xl mx-auto">
            {error && (
              <div className="mb-10 p-5 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-start gap-4 text-red-400 text-sm">
                <AlertCircle size={24} className="flex-shrink-0" />
                <div>
                  <p className="font-bold">Ошибка</p>
                  <p className="opacity-80">{error}</p>
                </div>
              </div>
            )}

            {files.length === 0 && !isLoading ? (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center max-w-lg mx-auto py-10">
                <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter">Плеер готов</h2>
                <p className="text-zinc-500 mb-8 font-medium leading-relaxed">Скопируйте ссылку на публичную папку Яндекс Диска и вставьте её в поле вверху.</p>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex flex-col md:flex-row items-center md:items-end gap-6 mb-10">
                  <div className="text-center md:text-left flex-1">
                     <h1 className="text-3xl md:text-4xl font-black mb-4 tracking-tighter leading-[1.1] text-white">
                        {folderName}
                     </h1>
                     <div className="flex items-center justify-center md:justify-start gap-3">
                       <span className="bg-zinc-900/80 px-4 py-2 rounded-xl border border-white/5 text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                         {files.length} композиций
                       </span>
                     </div>
                  </div>
                </div>

                <TrackList files={files} currentTrack={currentTrack} onSelectTrack={selectTrack} />
              </div>
            )}
          </div>
        </div>

        <AudioPlayer 
          currentTrack={currentTrack} 
          audioUrl={audioUrl}
          onNext={handleNext}
          onPrev={handlePrev}
          files={files}
          onSelectTrack={selectTrack}
        />
      </main>
    </div>
  );
};

export default App;
