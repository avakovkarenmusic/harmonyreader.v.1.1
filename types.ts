
export interface GoogleFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  size?: string;
  webContentLink?: string;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeat: 'none' | 'one' | 'all';
  shuffle: boolean;
}

export interface BackgroundMusicState {
  type: string;
  volume: number;
  isPlaying: boolean;
}
