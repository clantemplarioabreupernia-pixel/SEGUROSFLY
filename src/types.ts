export type SourceId = 'cam1' | 'cam2' | 'external' | 'media' | 'pvw_deck';

export interface QueuedPreviewItem {
  url: string;
  title: string;
  sponsor?: string;
  category?: string;
  itemId?: string;
  clipId?: string;
  targetBus: 'external' | 'media';
}

export type ChannelCategory =
  | 'TODOS'
  | 'INSTITUCIONAL'
  | 'NOTICIAS'
  | 'CULTURA'
  | 'CIENCIA'
  | 'GLOBAL';

export type ExternalChannelId = string;

export type LayoutMode = 'full' | 'split' | 'pip' | 'quad';

export type PlayoutMode = 'manual' | 'autopilot';

export interface Channel {
  id: string;
  name: string;
  url?: string;
  streamUrl?: string;
  fallbackUrl?: string;
  category: ChannelCategory;
  description?: string;
  badge?: string;
  country?: string;
  logo?: string;
  isCustom?: boolean;
}

export interface VideoSource {
  id: SourceId;
  name: string;
  type: 'webcam' | 'remote_mobile' | 'hls_stream' | 'media_clip';
  url?: string;
  stream?: MediaStream | null;
  videoElement?: HTMLVideoElement | null;
  isReady: boolean;
  label: string;
  badge: string;
}

export interface LowerThirdConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  location: string;
  theme: 'SEGUROSFLY' | 'classic' | 'gold' | 'minimal';
  maskHeight?: 'normal' | 'tall_broadcast' | 'compact';
  showLocationPill?: boolean;
  locationPillPosition?: 'top_right' | 'lower_third' | 'hidden';
  imageUrl?: string;
  priceTag?: string;
  whatsapp?: string;
  catalogUrl?: string;
  productBadge?: string;
}

export interface TravelPlanOffer {
  id: string;
  name: string;
  price: string;
  description: string;
  storeLocation: string;
  badge: 'OFERTA' | 'EXCLUSIVO' | 'ÚLTIMOS CUPOS' | 'TENDENCIA';
  stock?: number;
  imageUrl?: string;
  whatsapp?: string;
  catalogUrl?: string;
}

export interface TickerItem {
  id: string;
  text: string;
  category: 'NOTICIA' | 'PUBLICIDAD' | 'COMUNICADO' | 'EVENTO';
  active: boolean;
}

export interface MediaClip {
  id: string;
  title: string;
  duration: string;
  durationSeconds?: number;
  url: string;
  thumbnail?: string;
  category: 'COMERCIAL' | 'PROMO' | 'INTRO' | 'NOTICIA' | 'PELICULA' | 'NOVELA' | 'HIMNO' | 'DOCUMENTAL';
  isLocal?: boolean;
  sponsor?: string;
}

export interface AudioChannelState {
  id: SourceId | 'master';
  label?: string;
  name?: string;
  volume: number; // 0 to 1
  muted: boolean;
  solo: boolean;
  level?: number; // 0 to 100 for VU meter animation
}

export interface AudioDuckingConfig {
  enabled: boolean;
  threshold: number; // voice detection threshold
  attenuation: number; // how much to lower background audio (e.g. 0.45)
  isDuckingActive: boolean;
}

export interface PlayerStats {
  resolution: string;
  fps: number;
  bitrate: number;
  buffer: number;
  bufferLength?: number;
  audioLevels?: number[];
  latencySeconds?: number;
  lowLatencyActive?: boolean;
  status: 'playing' | 'paused' | 'error' | 'standby';
}

export interface ScheduleClipItem {
  id: string;
  title: string;
  type: 'PROGRAMA' | 'SERIAL' | 'SPOT' | 'INSTITUCIONAL' | 'HIMNO' | 'DOCUMENTAL' | 'CINE';
  duration?: string; // e.g. "15:00"
  durationSeconds?: number;
  mediaUrl: string;
  videoFileName?: string;
  sponsor?: string;
  notes?: string;
}

export interface ScheduleBlock {
  id: string;
  dayOffset: number; // 0 for Today, 1 for Tomorrow, up to 14 days
  dateStr: string; // e.g. "Jue, 20 ago"
  startTime: string; // e.g. "06:00"
  endTime?: string; // e.g. "07:00"
  title: string;
  type: 'NOTICIAS' | 'DEPORTES' | 'NOVELA' | 'REALITY_SHOW' | 'PUBLICIDAD' | 'ESPECIAL' | 'DOCUMENTAL' | 'CULTURA' | 'CINE_CLASICO' | 'MUSICAL';
  description: string;
  sponsor?: string;
  items: ScheduleClipItem[];
}

export interface ScheduleItem {
  id: string;
  dayOffset: number; // 0 for Today, 1 for Tomorrow, up to 14 days
  dateStr: string; // e.g. "2026-07-29"
  time: string; // e.g. "20:00"
  title: string;
  type: 'NOTICIAS' | 'DEPORTES' | 'NOVELA' | 'REALITY_SHOW' | 'PUBLICIDAD' | 'ESPECIAL' | 'DOCUMENTAL' | 'CULTURA' | 'CINE_CLASICO' | 'MUSICAL';
  description: string;
  sponsor?: string;
  channelId?: string;
  mediaUrl?: string;
  videoFileName?: string;
  videoDuration?: string;
  videoDurationSeconds?: number;
  videoThumbnail?: string;
  items?: ScheduleClipItem[];
}

export interface LocalSponsorSpot {
  id: string;
  name: string;
  category: string;
  sponsor: string;
  duration: string;
  durationSeconds: number;
  url: string;
  tagline: string;
}








