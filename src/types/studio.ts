export type OverlayWidgetType = 'alerts' | 'chat' | 'donations' | 'music' | 'goal' | 'events';

export type OverlayPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
export type OverlayAnimation = 'slide' | 'fade' | 'scale' | 'neon-pulse';
export type AlertType = 'donation' | 'follow' | 'sub' | 'special' | 'custom';
export type SoundPreset = 'chime' | 'pulse' | 'subdrop' | 'victory' | 'ping' | 'fanfare' | 'custom';

export interface OverlayConfig {
  widgetType: OverlayWidgetType;
  enabled: boolean;
  accentColor: string;
  textColor: string;
  bgColor: string;
  fontFamily: string;
  fontSize: number;
  position: OverlayPosition;
  opacity: number;
  animation: OverlayAnimation;
  durationMs: number;
  volume: number;
}

export interface AlertRule {
  id: string;
  type: AlertType;
  title: string;
  messageTemplate: string;
  soundPreset: SoundPreset;
  customSoundUrl?: string;
  imageUrl?: string;
  animation: OverlayAnimation;
  durationMs: number;
  volume: number;
  enabled: boolean;
}

export interface ActiveAlert {
  id: string;
  type: AlertType;
  title: string;
  subtitle: string;
  message: string;
  amount?: number;
  currency?: string;
  soundPreset: SoundPreset;
  customSoundUrl?: string;
  imageUrl?: string;
  animation: OverlayAnimation;
  durationMs: number;
  volume: number;
  createdAt: string;
}

export interface DonationItem {
  id: string;
  donorName: string;
  amount: number;
  currency: string;
  message: string;
  source: 'livepix' | 'local_test';
  ttsSpoken: boolean;
  createdAt: string;
}

export interface ChatMessageItem {
  id: string;
  author: string;
  message: string;
  platform: 'darkness' | 'twitch' | 'youtube';
  role: 'viewer' | 'mod' | 'broadcaster';
  deleted: boolean;
  createdAt: string;
}

export interface MusicTrackItem {
  id: string;
  title: string;
  artist: string;
  requestedBy: string;
  durationSec: number;
  status: 'pending' | 'approved' | 'playing' | 'rejected' | 'played';
  spotifyUri?: string;
  createdAt: string;
}

export interface StreamEventItem {
  id: string;
  kind: AlertType | 'system';
  label: string;
  detail: string;
  createdAt: string;
}

export interface AudioMixerState {
  masterVolume: number;
  micMuted: boolean;
  micGain: number;
  desktopMuted: boolean;
  desktopVolume: number;
  alertsVolume: number;
  musicVolume: number;
  ttsVolume: number;
}

export interface TtsConfig {
  enabled: boolean;
  voiceName: string;
  volume: number;
  rate: number;
  minDonationAmount: number;
  ignoredWords: string[];
}

export interface IntegrationState {
  livepix: {
    serverConfigured: boolean;
    connected: boolean;
    accountLabel: string;
    webhookSecretSet: boolean;
  };
  spotify: {
    serverConfigured: boolean;
    connected: boolean;
    accountLabel: string;
  };
  twitch: {
    serverConfigured: boolean;
    connected: boolean;
    channelName: string;
  };
  youtube: {
    serverConfigured: boolean;
    connected: boolean;
    channelName: string;
  };
}

export interface ChannelState {
  channelId: string;
  displayName: string;
  streamTitle: string;
  streamCategory: string;
  isLive: boolean;
  liveStartedAt: string | null;
  viewerCount: number;
  goalTitle: string;
  goalTarget: number;
  goalCurrent: number;
  chatEnabled: boolean;
  blockedWords: string[];
  bannedUsers: string[];
  maxMusicRequestsPerUser: number;
  audio: AudioMixerState;
  tts: TtsConfig;
  overlays: Record<OverlayWidgetType, OverlayConfig>;
  alertRules: AlertRule[];
  donations: DonationItem[];
  chatMessages: ChatMessageItem[];
  musicQueue: MusicTrackItem[];
  events: StreamEventItem[];
  activeAlert: ActiveAlert | null;
  connectedDevices: {
    desktop: number;
    mobile: number;
    overlay: number;
  };
}

export const DEFAULT_OVERLAY_CONFIGS: Record<OverlayWidgetType, OverlayConfig> = {
  alerts: {
    widgetType: 'alerts',
    enabled: true,
    accentColor: '#8B5CF6',
    textColor: '#F8FAFC',
    bgColor: '#0D0E14',
    fontFamily: 'Outfit',
    fontSize: 20,
    position: 'center',
    opacity: 95,
    animation: 'scale',
    durationMs: 5000,
    volume: 85,
  },
  chat: {
    widgetType: 'chat',
    enabled: true,
    accentColor: '#3B82F6',
    textColor: '#F1F5F9',
    bgColor: '#0A0B10',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 15,
    position: 'bottom-left',
    opacity: 85,
    animation: 'slide',
    durationMs: 6000,
    volume: 70,
  },
  donations: {
    widgetType: 'donations',
    enabled: true,
    accentColor: '#8B5CF6',
    textColor: '#F8FAFC',
    bgColor: '#0D0E14',
    fontFamily: 'Outfit',
    fontSize: 16,
    position: 'top-right',
    opacity: 90,
    animation: 'slide',
    durationMs: 6000,
    volume: 80,
  },
  music: {
    widgetType: 'music',
    enabled: true,
    accentColor: '#3B82F6',
    textColor: '#F8FAFC',
    bgColor: '#0D0E14',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 15,
    position: 'bottom-right',
    opacity: 90,
    animation: 'fade',
    durationMs: 6000,
    volume: 75,
  },
  goal: {
    widgetType: 'goal',
    enabled: true,
    accentColor: '#8B5CF6',
    textColor: '#F8FAFC',
    bgColor: '#0D0E14',
    fontFamily: 'Outfit',
    fontSize: 16,
    position: 'top-left',
    opacity: 92,
    animation: 'fade',
    durationMs: 5000,
    volume: 80,
  },
  events: {
    widgetType: 'events',
    enabled: true,
    accentColor: '#6366F1',
    textColor: '#E2E8F0',
    bgColor: '#0A0B10',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 14,
    position: 'top-right',
    opacity: 88,
    animation: 'slide',
    durationMs: 5000,
    volume: 75,
  },
};

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'rule-donation',
    type: 'donation',
    title: 'Nova Doação LivePix',
    messageTemplate: '{user} enviou {amount}!',
    soundPreset: 'fanfare',
    animation: 'scale',
    durationMs: 5500,
    volume: 90,
    enabled: true,
  },
  {
    id: 'rule-follow',
    type: 'follow',
    title: 'Novo Seguidor',
    messageTemplate: '{user} agora faz parte da comunidade!',
    soundPreset: 'chime',
    animation: 'slide',
    durationMs: 4200,
    volume: 80,
    enabled: true,
  },
  {
    id: 'rule-sub',
    type: 'sub',
    title: 'Nova Inscrição',
    messageTemplate: '{user} assinou o canal!',
    soundPreset: 'victory',
    animation: 'neon-pulse',
    durationMs: 5000,
    volume: 85,
    enabled: true,
  },
  {
    id: 'rule-special',
    type: 'special',
    title: 'Mensagem Especial',
    messageTemplate: '{user}: {message}',
    soundPreset: 'pulse',
    animation: 'fade',
    durationMs: 5000,
    volume: 80,
    enabled: true,
  },
  {
    id: 'rule-custom',
    type: 'custom',
    title: 'Evento Personalizado',
    messageTemplate: '{message}',
    soundPreset: 'ping',
    animation: 'slide',
    durationMs: 4500,
    volume: 80,
    enabled: true,
  },
];
