import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import {
  DEFAULT_ALERT_RULES,
  DEFAULT_OVERLAY_CONFIGS,
  type ActiveAlert,
  type AlertRule,
  type ChannelState,
  type ChatMessageItem,
  type DonationItem,
  type MusicTrackItem,
  type OverlayConfig,
  type OverlayWidgetType,
} from './src/types/studio.ts';

dotenv.config();

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));

interface ChannelRuntime {
  state: ChannelState;
  overlayKey: string;
  pairCode: string;
  livepixWebhookSecret: string;
  alertQueue: ActiveAlert[];
  alertTimer: NodeJS.Timeout | null;
  clients: Set<{ ws: WebSocket; role: 'desktop' | 'mobile' | 'overlay' }>;
}

const channels = new Map<string, ChannelRuntime>();
const pairCodeIndex = new Map<string, string>();

function sanitizeId(raw: unknown, fallback = 'default'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function generatePairCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

function createInitialChannel(channelId: string, overlayKey?: string, displayName?: string): ChannelRuntime {
  const key = typeof overlayKey === 'string' && overlayKey.length >= 16
    ? overlayKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128)
    : crypto.randomBytes(16).toString('hex');

  let pairCode = generatePairCode();
  while (pairCodeIndex.has(pairCode)) {
    pairCode = generatePairCode();
  }
  pairCodeIndex.set(pairCode, channelId);

  const overlays = JSON.parse(JSON.stringify(DEFAULT_OVERLAY_CONFIGS)) as Record<OverlayWidgetType, OverlayConfig>;
  const alertRules = JSON.parse(JSON.stringify(DEFAULT_ALERT_RULES)) as AlertRule[];

  const runtime: ChannelRuntime = {
    overlayKey: key,
    pairCode,
    livepixWebhookSecret: process.env.LIVEPIX_WEBHOOK_SECRET || crypto.randomBytes(16).toString('hex'),
    alertQueue: [],
    alertTimer: null,
    clients: new Set(),
    state: {
      channelId,
      displayName: displayName || 'Streamer Darkness',
      streamTitle: 'Transmissão ao Vivo — DARKNESS LIVE',
      streamCategory: 'Just Chatting / Gaming',
      isLive: false,
      liveStartedAt: null,
      viewerCount: 0,
      goalTitle: 'Meta da Transmissão',
      goalTarget: 500,
      goalCurrent: 0,
      chatEnabled: true,
      blockedWords: ['spam', 'scam'],
      bannedUsers: [],
      maxMusicRequestsPerUser: 3,
      audio: {
        masterVolume: 90,
        micMuted: false,
        micGain: 85,
        desktopMuted: false,
        desktopVolume: 80,
        alertsVolume: 85,
        musicVolume: 65,
        ttsVolume: 85,
      },
      tts: {
        enabled: true,
        voiceName: '',
        volume: 85,
        rate: 1.0,
        minDonationAmount: 5,
        ignoredWords: ['http', 'https', 'www'],
      },
      overlays,
      alertRules,
      donations: [],
      chatMessages: [],
      musicQueue: [],
      events: [
        {
          id: `evt-${Date.now()}`,
          kind: 'system',
          label: 'Canal Inicializado',
          detail: 'Servidor em tempo real pronto para OBS e Mobile',
          createdAt: new Date().toISOString(),
        },
      ],
      activeAlert: null,
      connectedDevices: { desktop: 0, mobile: 0, overlay: 0 },
    },
  };

  channels.set(channelId, runtime);
  return runtime;
}

function getOrCreateChannel(channelId: string, overlayKey?: string, displayName?: string): ChannelRuntime {
  const existing = channels.get(channelId);
  if (existing) {
    if (overlayKey && overlayKey.length >= 16 && existing.overlayKey !== overlayKey) {
      existing.overlayKey = overlayKey;
    }
    if (displayName && displayName.length >= 1) {
      existing.state.displayName = displayName.slice(0, 80);
    }
    return existing;
  }
  return createInitialChannel(channelId, overlayKey, displayName);
}

function updateDeviceCounts(runtime: ChannelRuntime): void {
  let desktop = 0;
  let mobile = 0;
  let overlay = 0;
  for (const client of runtime.clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      if (client.role === 'desktop') desktop++;
      else if (client.role === 'mobile') mobile++;
      else if (client.role === 'overlay') overlay++;
    }
  }
  runtime.state.connectedDevices = { desktop, mobile, overlay };
}

function broadcast(runtime: ChannelRuntime, type: string, payload: unknown): void {
  const msg = JSON.stringify({ type, payload });
  for (const client of runtime.clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(msg);
    }
  }
}

function pushEvent(runtime: ChannelRuntime, kind: ChannelState['events'][0]['kind'], label: string, detail: string): void {
  const item = {
    id: `evt-${crypto.randomUUID().slice(0, 8)}`,
    kind,
    label: label.slice(0, 80),
    detail: detail.slice(0, 180),
    createdAt: new Date().toISOString(),
  };
  runtime.state.events = [item, ...runtime.state.events].slice(0, 40);
}

function enqueueAlert(runtime: ChannelRuntime, alert: ActiveAlert): void {
  runtime.alertQueue.push(alert);
  if (!runtime.state.activeAlert) {
    playNextAlert(runtime);
  }
}

function playNextAlert(runtime: ChannelRuntime): void {
  if (runtime.alertTimer) {
    clearTimeout(runtime.alertTimer);
    runtime.alertTimer = null;
  }
  const next = runtime.alertQueue.shift() || null;
  runtime.state.activeAlert = next;
  broadcast(runtime, 'alert:active', next);

  if (next) {
    runtime.alertTimer = setTimeout(() => {
      runtime.state.activeAlert = null;
      broadcast(runtime, 'alert:active', null);
      playNextAlert(runtime);
    }, Math.min(Math.max(next.durationMs, 1500), 25000));
  }
}

function formatAlertMessage(template: string, vars: { user: string; amount?: string; message?: string }): string {
  return template
    .replaceAll('{user}', vars.user)
    .replaceAll('{amount}', vars.amount || '')
    .replaceAll('{message}', vars.message || '');
}

function filterMessageText(text: string, blockedWords: string[]): string {
  let result = text;
  for (const word of blockedWords) {
    const clean = word.trim();
    if (!clean) continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(escaped, 'gi'), '***');
  }
  return result;
}

// --- API ROUTES ---

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'DARKNESS LIVE', timestamp: new Date().toISOString() });
});

// Check official compiled installers in /public/releases
app.get('/api/downloads/status', (_req, res) => {
  const releasesDir = path.resolve(process.cwd(), 'public', 'releases');
  const apkFile = path.join(releasesDir, 'darkness-live-android.apk');
  const exeFile = path.join(releasesDir, 'darkness-live-windows-setup.exe');

  const apkExists = fs.existsSync(apkFile);
  const exeExists = fs.existsSync(exeFile);

  res.json({
    android: {
      available: apkExists,
      fileName: 'darkness-live-android.apk',
      downloadUrl: apkExists ? '/releases/darkness-live-android.apk' : null,
      sizeBytes: apkExists ? fs.statSync(apkFile).size : null,
    },
    windows: {
      available: exeExists,
      fileName: 'darkness-live-windows-setup.exe',
      downloadUrl: exeExists ? '/releases/darkness-live-windows-setup.exe' : null,
      sizeBytes: exeExists ? fs.statSync(exeFile).size : null,
    },
  });
});

// Check server-side integration environment readiness (never exposes secrets)
app.get('/api/integrations/status', (_req, res) => {
  res.json({
    livepix: {
      oauthConfigured: Boolean(process.env.LIVEPIX_CLIENT_ID && process.env.LIVEPIX_CLIENT_SECRET),
      webhookSecretConfigured: Boolean(process.env.LIVEPIX_WEBHOOK_SECRET),
    },
    spotify: {
      oauthConfigured: Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET),
    },
    twitch: {
      configured: Boolean(process.env.TWITCH_CLIENT_ID),
    },
    youtube: {
      configured: Boolean(process.env.YOUTUBE_API_KEY),
    },
  });
});

// Register or sync authenticated desktop/mobile session with server runtime
app.post('/api/channel/session', (req, res) => {
  const channelId = sanitizeId(req.body?.channelId, '');
  const overlayKey = sanitizeText(req.body?.overlayKey, 128).replace(/[^a-zA-Z0-9_-]/g, '');
  const displayName = sanitizeText(req.body?.displayName, 80);

  if (!channelId) {
    res.status(400).json({ error: 'channelId válido é obrigatório.' });
    return;
  }

  const runtime = getOrCreateChannel(channelId, overlayKey || undefined, displayName || undefined);

  // Allow hydrating non-secret persisted state from Firestore on first boot
  if (req.body?.hydrate && typeof req.body.hydrate === 'object') {
    const h = req.body.hydrate;
    if (typeof h.streamTitle === 'string') runtime.state.streamTitle = h.streamTitle.slice(0, 140);
    if (typeof h.streamCategory === 'string') runtime.state.streamCategory = h.streamCategory.slice(0, 80);
    if (typeof h.goalTitle === 'string') runtime.state.goalTitle = h.goalTitle.slice(0, 100);
    if (typeof h.goalTarget === 'number' && h.goalTarget > 0) runtime.state.goalTarget = h.goalTarget;
    if (typeof h.goalCurrent === 'number' && h.goalCurrent >= 0) runtime.state.goalCurrent = h.goalCurrent;
    if (h.overlays && typeof h.overlays === 'object') {
      for (const k of Object.keys(runtime.state.overlays) as OverlayWidgetType[]) {
        if (h.overlays[k]) {
          runtime.state.overlays[k] = { ...runtime.state.overlays[k], ...h.overlays[k], widgetType: k };
        }
      }
    }
    if (h.tts && typeof h.tts === 'object') {
      runtime.state.tts = { ...runtime.state.tts, ...h.tts };
    }
  }

  res.json({
    channelId: runtime.state.channelId,
    overlayKey: runtime.overlayKey,
    pairCode: runtime.pairCode,
    webhookUrl: `/api/webhooks/livepix/${runtime.state.channelId}`,
    webhookSecretPreview: `${runtime.livepixWebhookSecret.slice(0, 4)}••••${runtime.livepixWebhookSecret.slice(-4)}`,
    state: runtime.state,
  });
});

// Regenerate Mobile Pair Code
app.post('/api/channel/pair-code', (req, res) => {
  const channelId = sanitizeId(req.body?.channelId, '');
  const overlayKey = sanitizeText(req.body?.overlayKey, 128);
  const runtime = channels.get(channelId);

  if (!runtime || runtime.overlayKey !== overlayKey) {
    res.status(401).json({ error: 'Não autorizado.' });
    return;
  }

  pairCodeIndex.delete(runtime.pairCode);
  let nextCode = generatePairCode();
  while (pairCodeIndex.has(nextCode)) {
    nextCode = generatePairCode();
  }
  runtime.pairCode = nextCode;
  pairCodeIndex.set(nextCode, channelId);

  res.json({ pairCode: nextCode });
});

// Pair mobile device via 6-digit code
app.post('/api/mobile/pair', (req, res) => {
  const code = sanitizeText(req.body?.pairCode, 10).toUpperCase();
  const channelId = pairCodeIndex.get(code);
  if (!channelId) {
    res.status(404).json({ error: 'Código de pareamento inválido ou expirado.' });
    return;
  }
  const runtime = channels.get(channelId);
  if (!runtime) {
    res.status(404).json({ error: 'Canal não encontrado.' });
    return;
  }
  res.json({
    channelId: runtime.state.channelId,
    overlayKey: runtime.overlayKey,
    displayName: runtime.state.displayName,
  });
});

// Read-only overlay bootstrap (validates overlayKey)
app.get('/api/overlay/:channelId/state', (req, res) => {
  const channelId = sanitizeId(req.params.channelId, '');
  const key = sanitizeText(req.query.key, 128);
  const runtime = channels.get(channelId);

  if (!runtime || !key || runtime.overlayKey !== key) {
    res.status(401).json({ error: 'Chave de overlay inválida ou canal offline.' });
    return;
  }
  res.json(runtime.state);
});

// Public viewer music request endpoint
app.post('/api/public/:channelId/music-request', (req, res) => {
  const channelId = sanitizeId(req.params.channelId, '');
  const runtime = channels.get(channelId);
  if (!runtime) {
    res.status(404).json({ error: 'Canal não encontrado.' });
    return;
  }

  const title = sanitizeText(req.body?.title, 120);
  const artist = sanitizeText(req.body?.artist, 100);
  const requestedBy = sanitizeText(req.body?.requestedBy, 64);

  if (!title || !artist || !requestedBy) {
    res.status(400).json({ error: 'Informe música, artista e seu nome.' });
    return;
  }

  const activeByUser = runtime.state.musicQueue.filter(
    (t) =>
      t.requestedBy.toLowerCase() === requestedBy.toLowerCase() &&
      (t.status === 'pending' || t.status === 'approved' || t.status === 'playing')
  ).length;

  if (activeByUser >= runtime.state.maxMusicRequestsPerUser) {
    res.status(429).json({
      error: `Limite de ${runtime.state.maxMusicRequestsPerUser} pedidos simultâneos atingido.`,
    });
    return;
  }

  const track: MusicTrackItem = {
    id: `trk-${crypto.randomUUID().slice(0, 8)}`,
    title,
    artist,
    requestedBy,
    durationSec: 210,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  runtime.state.musicQueue = [...runtime.state.musicQueue, track];
  pushEvent(runtime, 'custom', 'Pedido Musical', `${requestedBy} pediu "${title}"`);
  broadcast(runtime, 'state:sync', runtime.state);
  res.json({ ok: true, track });
});

// Public viewer chat endpoint
app.post('/api/public/:channelId/chat', (req, res) => {
  const channelId = sanitizeId(req.params.channelId, '');
  const runtime = channels.get(channelId);
  if (!runtime) {
    res.status(404).json({ error: 'Canal não encontrado.' });
    return;
  }
  if (!runtime.state.chatEnabled) {
    res.status(403).json({ error: 'O chat está desativado no momento.' });
    return;
  }

  const author = sanitizeText(req.body?.author, 64);
  const rawMessage = sanitizeText(req.body?.message, 500);
  if (!author || !rawMessage) {
    res.status(400).json({ error: 'Nome e mensagem são obrigatórios.' });
    return;
  }
  if (runtime.state.bannedUsers.includes(author.toLowerCase())) {
    res.status(403).json({ error: 'Usuário silenciado pelo moderador.' });
    return;
  }

  const filtered = filterMessageText(rawMessage, runtime.state.blockedWords);
  const item: ChatMessageItem = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    author,
    message: filtered,
    platform: 'darkness',
    role: 'viewer',
    deleted: false,
    createdAt: new Date().toISOString(),
  };

  runtime.state.chatMessages = [...runtime.state.chatMessages, item].slice(-120);
  broadcast(runtime, 'chat:message', item);
  broadcast(runtime, 'state:sync', runtime.state);
  res.json({ ok: true, message: item });
});

// Official LivePix.gg Webhook Receiver (validates webhook secret header or query)
app.post('/api/webhooks/livepix/:channelId', (req, res) => {
  const channelId = sanitizeId(req.params.channelId, '');
  const runtime = channels.get(channelId);
  if (!runtime) {
    res.status(404).json({ error: 'Canal não encontrado.' });
    return;
  }

  const providedSecret =
    sanitizeText(req.headers['x-livepix-secret'], 128) ||
    sanitizeText(req.headers['authorization']?.toString().replace(/^Bearer\s+/i, ''), 128) ||
    sanitizeText(req.query.secret, 128);

  const expectedSecret = process.env.LIVEPIX_WEBHOOK_SECRET || runtime.livepixWebhookSecret;
  if (!providedSecret || providedSecret !== expectedSecret) {
    res.status(401).json({ error: 'Assinatura/Segredo LivePix inválido.' });
    return;
  }

  const body = req.body || {};
  const donorName = sanitizeText(body.username || body.donorName || body.name || 'Apoiador', 80);
  const rawAmount = Number(body.amount ?? body.value ?? 0);
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? Math.min(rawAmount, 1000000) : 0;
  const currency = sanitizeText(body.currency || 'BRL', 8) || 'BRL';
  const rawMsg = sanitizeText(body.message || '', 300);

  if (amount <= 0) {
    res.status(400).json({ error: 'Valor de doação inválido.' });
    return;
  }

  const filteredMsg = filterMessageText(rawMsg, runtime.state.blockedWords);
  const donation: DonationItem = {
    id: `don-${crypto.randomUUID().slice(0, 8)}`,
    donorName,
    amount,
    currency,
    message: filteredMsg,
    source: 'livepix',
    ttsSpoken: runtime.state.tts.enabled && amount >= runtime.state.tts.minDonationAmount,
    createdAt: new Date().toISOString(),
  };

  runtime.state.donations = [donation, ...runtime.state.donations].slice(0, 100);
  runtime.state.goalCurrent = Number((runtime.state.goalCurrent + amount).toFixed(2));
  pushEvent(runtime, 'donation', 'Doação LivePix', `${donorName} doou R$ ${amount.toFixed(2)}`);

  const rule = runtime.state.alertRules.find((r) => r.type === 'donation' && r.enabled) || runtime.state.alertRules[0];
  if (rule) {
    const formattedAmount = `R$ ${amount.toFixed(2)}`;
    enqueueAlert(runtime, {
      id: `alrt-${crypto.randomUUID().slice(0, 8)}`,
      type: 'donation',
      title: rule.title,
      subtitle: formatAlertMessage(rule.messageTemplate, {
        user: donorName,
        amount: formattedAmount,
        message: filteredMsg,
      }),
      message: filteredMsg,
      amount,
      currency,
      soundPreset: rule.soundPreset,
      customSoundUrl: rule.customSoundUrl,
      imageUrl: rule.imageUrl,
      animation: rule.animation,
      durationMs: rule.durationMs,
      volume: rule.volume,
      createdAt: new Date().toISOString(),
    });
  }

  if (donation.ttsSpoken && filteredMsg) {
    broadcast(runtime, 'tts:speak', {
      text: `${donorName} doou ${amount.toFixed(2)} reais. ${filteredMsg}`,
      amount,
    });
  }

  broadcast(runtime, 'donation:received', donation);
  broadcast(runtime, 'state:sync', runtime.state);
  res.json({ ok: true, donationId: donation.id });
});

// Reveal full webhook secret ONLY to authenticated channel owner (validates overlayKey)
app.post('/api/integrations/livepix/webhook-config', (req, res) => {
  const channelId = sanitizeId(req.body?.channelId, '');
  const overlayKey = sanitizeText(req.body?.overlayKey, 128);
  const runtime = channels.get(channelId);
  if (!runtime || runtime.overlayKey !== overlayKey) {
    res.status(401).json({ error: 'Não autorizado.' });
    return;
  }
  const secret = process.env.LIVEPIX_WEBHOOK_SECRET || runtime.livepixWebhookSecret;
  res.json({
    webhookPath: `/api/webhooks/livepix/${channelId}`,
    headerName: 'X-LivePix-Secret',
    webhookSecret: secret,
  });
});

// --- HTTP + WEBSOCKET SERVER ---
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  const channelId = sanitizeId(url.searchParams.get('channel'), '');
  const key = sanitizeText(url.searchParams.get('key'), 128);
  const roleParam = url.searchParams.get('role');
  const role: 'desktop' | 'mobile' | 'overlay' =
    roleParam === 'mobile' ? 'mobile' : roleParam === 'overlay' ? 'overlay' : 'desktop';

  const runtime = channels.get(channelId);
  if (!runtime || !key || runtime.overlayKey !== key) {
    ws.send(JSON.stringify({ type: 'error', payload: 'Autenticação de canal inválida.' }));
    ws.close(1008, 'Unauthorized');
    return;
  }

  const clientEntry = { ws, role };
  runtime.clients.add(clientEntry);
  updateDeviceCounts(runtime);

  ws.send(JSON.stringify({ type: 'state:sync', payload: runtime.state }));
  broadcast(runtime, 'devices:update', runtime.state.connectedDevices);

  ws.on('message', (raw) => {
    // Overlay connections are strictly read-only
    if (role === 'overlay') return;

    let msg: { type?: string; payload?: Record<string, unknown> };
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    const { type, payload } = msg;
    if (!type || !payload) return;

    switch (type) {
      case 'stream:update': {
        if (typeof payload.isLive === 'boolean') {
          runtime.state.isLive = payload.isLive;
          runtime.state.liveStartedAt = payload.isLive ? (runtime.state.liveStartedAt || new Date().toISOString()) : null;
          pushEvent(
            runtime,
            'system',
            payload.isLive ? 'Transmissão Iniciada' : 'Transmissão Encerrada',
            payload.isLive ? runtime.state.streamTitle : 'Live finalizada pelo painel'
          );
        }
        if (typeof payload.streamTitle === 'string') {
          runtime.state.streamTitle = sanitizeText(payload.streamTitle, 140);
        }
        if (typeof payload.streamCategory === 'string') {
          runtime.state.streamCategory = sanitizeText(payload.streamCategory, 80);
        }
        if (typeof payload.viewerCount === 'number' && payload.viewerCount >= 0) {
          runtime.state.viewerCount = Math.floor(payload.viewerCount);
        }
        if (typeof payload.goalTitle === 'string') {
          runtime.state.goalTitle = sanitizeText(payload.goalTitle, 100);
        }
        if (typeof payload.goalTarget === 'number' && payload.goalTarget >= 1) {
          runtime.state.goalTarget = Number(payload.goalTarget);
        }
        if (typeof payload.goalCurrent === 'number' && payload.goalCurrent >= 0) {
          runtime.state.goalCurrent = Number(payload.goalCurrent);
        }
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'audio:update': {
        runtime.state.audio = {
          ...runtime.state.audio,
          ...(typeof payload.masterVolume === 'number' ? { masterVolume: Math.min(100, Math.max(0, payload.masterVolume)) } : {}),
          ...(typeof payload.micMuted === 'boolean' ? { micMuted: payload.micMuted } : {}),
          ...(typeof payload.micGain === 'number' ? { micGain: Math.min(100, Math.max(0, payload.micGain)) } : {}),
          ...(typeof payload.desktopMuted === 'boolean' ? { desktopMuted: payload.desktopMuted } : {}),
          ...(typeof payload.desktopVolume === 'number' ? { desktopVolume: Math.min(100, Math.max(0, payload.desktopVolume)) } : {}),
          ...(typeof payload.alertsVolume === 'number' ? { alertsVolume: Math.min(100, Math.max(0, payload.alertsVolume)) } : {}),
          ...(typeof payload.musicVolume === 'number' ? { musicVolume: Math.min(100, Math.max(0, payload.musicVolume)) } : {}),
          ...(typeof payload.ttsVolume === 'number' ? { ttsVolume: Math.min(100, Math.max(0, payload.ttsVolume)) } : {}),
        };
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'overlay:update': {
        const wt = payload.widgetType as OverlayWidgetType;
        if (wt && runtime.state.overlays[wt]) {
          runtime.state.overlays[wt] = {
            ...runtime.state.overlays[wt],
            ...(payload.config as Partial<OverlayConfig>),
            widgetType: wt,
          };
          broadcast(runtime, 'state:sync', runtime.state);
        }
        break;
      }

      case 'alert:rules:update': {
        if (Array.isArray(payload.rules)) {
          runtime.state.alertRules = (payload.rules as AlertRule[]).slice(0, 20);
          broadcast(runtime, 'state:sync', runtime.state);
        }
        break;
      }

      case 'alert:trigger': {
        const alertType = (payload.alertType as ActiveAlert['type']) || 'custom';
        const rule = runtime.state.alertRules.find((r) => r.type === alertType) || runtime.state.alertRules[0];
        const user = sanitizeText(payload.user || 'Espectador', 80);
        const amountNum = typeof payload.amount === 'number' && payload.amount > 0 ? payload.amount : undefined;
        const rawText = sanitizeText(payload.message || '', 240);
        const formattedAmount = amountNum ? `R$ ${amountNum.toFixed(2)}` : undefined;

        const alertObj: ActiveAlert = {
          id: `alrt-${crypto.randomUUID().slice(0, 8)}`,
          type: alertType,
          title: sanitizeText(payload.title, 100) || rule?.title || 'Alerta DARKNESS LIVE',
          subtitle: formatAlertMessage(rule?.messageTemplate || '{user}', {
            user,
            amount: formattedAmount,
            message: rawText,
          }),
          message: rawText,
          amount: amountNum,
          currency: 'BRL',
          soundPreset: (payload.soundPreset as ActiveAlert['soundPreset']) || rule?.soundPreset || 'chime',
          customSoundUrl: typeof payload.customSoundUrl === 'string' ? payload.customSoundUrl.slice(0, 500) : rule?.customSoundUrl,
          imageUrl: typeof payload.imageUrl === 'string' ? payload.imageUrl.slice(0, 500) : rule?.imageUrl,
          animation: (payload.animation as ActiveAlert['animation']) || rule?.animation || 'scale',
          durationMs: typeof payload.durationMs === 'number' ? payload.durationMs : rule?.durationMs || 5000,
          volume: typeof payload.volume === 'number' ? payload.volume : rule?.volume || 85,
          createdAt: new Date().toISOString(),
        };

        if (payload.isDonationTest && amountNum) {
          const don: DonationItem = {
            id: `don-${crypto.randomUUID().slice(0, 8)}`,
            donorName: user,
            amount: amountNum,
            currency: 'BRL',
            message: rawText,
            source: 'local_test',
            ttsSpoken: runtime.state.tts.enabled && amountNum >= runtime.state.tts.minDonationAmount,
            createdAt: new Date().toISOString(),
          };
          runtime.state.donations = [don, ...runtime.state.donations].slice(0, 100);
          pushEvent(runtime, 'donation', 'Teste de Doação (Local)', `${user} · R$ ${amountNum.toFixed(2)}`);
          if (don.ttsSpoken && rawText) {
            broadcast(runtime, 'tts:speak', { text: `${user} testou doação de ${amountNum.toFixed(2)} reais. ${rawText}` });
          }
        } else {
          pushEvent(runtime, alertType, alertObj.title, alertObj.subtitle);
        }

        enqueueAlert(runtime, alertObj);
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'alert:skip': {
        playNextAlert(runtime);
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'chat:send': {
        const author = sanitizeText(payload.author || runtime.state.displayName, 64);
        const rawText = sanitizeText(payload.message, 500);
        if (!rawText) return;
        const filtered = filterMessageText(rawText, runtime.state.blockedWords);
        const msgItem: ChatMessageItem = {
          id: `msg-${crypto.randomUUID().slice(0, 8)}`,
          author,
          message: filtered,
          platform: (payload.platform as ChatMessageItem['platform']) || 'darkness',
          role: (payload.role as ChatMessageItem['role']) || 'broadcaster',
          deleted: false,
          createdAt: new Date().toISOString(),
        };
        runtime.state.chatMessages = [...runtime.state.chatMessages, msgItem].slice(-120);
        broadcast(runtime, 'chat:message', msgItem);
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'chat:moderate': {
        const action = payload.action;
        if (action === 'delete' && typeof payload.messageId === 'string') {
          runtime.state.chatMessages = runtime.state.chatMessages.map((m) =>
            m.id === payload.messageId ? { ...m, deleted: true } : m
          );
        } else if (action === 'clear') {
          runtime.state.chatMessages = [];
          pushEvent(runtime, 'system', 'Chat Limpo', 'Mensagens removidas pelo moderador');
        } else if (action === 'ban' && typeof payload.author === 'string') {
          const userLower = payload.author.trim().toLowerCase();
          if (userLower && !runtime.state.bannedUsers.includes(userLower)) {
            runtime.state.bannedUsers = [...runtime.state.bannedUsers, userLower];
          }
          runtime.state.chatMessages = runtime.state.chatMessages.map((m) =>
            m.author.toLowerCase() === userLower ? { ...m, deleted: true } : m
          );
        } else if (action === 'toggle' && typeof payload.enabled === 'boolean') {
          runtime.state.chatEnabled = payload.enabled;
        } else if (action === 'words' && Array.isArray(payload.blockedWords)) {
          runtime.state.blockedWords = payload.blockedWords.map((w) => String(w).trim()).filter(Boolean).slice(0, 100);
        }
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'tts:update': {
        runtime.state.tts = {
          ...runtime.state.tts,
          ...(typeof payload.enabled === 'boolean' ? { enabled: payload.enabled } : {}),
          ...(typeof payload.voiceName === 'string' ? { voiceName: sanitizeText(payload.voiceName, 120) } : {}),
          ...(typeof payload.volume === 'number' ? { volume: Math.min(100, Math.max(0, payload.volume)) } : {}),
          ...(typeof payload.rate === 'number' ? { rate: Math.min(2.0, Math.max(0.5, payload.rate)) } : {}),
          ...(typeof payload.minDonationAmount === 'number' ? { minDonationAmount: Math.max(0, payload.minDonationAmount) } : {}),
          ...(Array.isArray(payload.ignoredWords)
            ? { ignoredWords: payload.ignoredWords.map((w) => String(w).trim()).filter(Boolean).slice(0, 50) }
            : {}),
        };
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      case 'tts:speak': {
        const text = sanitizeText(payload.text, 300);
        if (text && runtime.state.tts.enabled) {
          broadcast(runtime, 'tts:speak', { text });
        }
        break;
      }

      case 'music:action': {
        const action = payload.action;
        if (action === 'add') {
          const title = sanitizeText(payload.title, 120);
          const artist = sanitizeText(payload.artist, 100);
          const requestedBy = sanitizeText(payload.requestedBy || runtime.state.displayName, 64);
          if (!title || !artist) return;
          const trk: MusicTrackItem = {
            id: `trk-${crypto.randomUUID().slice(0, 8)}`,
            title,
            artist,
            requestedBy,
            durationSec: 210,
            status: payload.autoApprove ? 'approved' : 'pending',
            createdAt: new Date().toISOString(),
          };
          runtime.state.musicQueue = [...runtime.state.musicQueue, trk];
          pushEvent(runtime, 'custom', 'Música Adicionada', `${title} — ${artist}`);
        } else if (action === 'approve' && typeof payload.trackId === 'string') {
          runtime.state.musicQueue = runtime.state.musicQueue.map((t) =>
            t.id === payload.trackId ? { ...t, status: 'approved' } : t
          );
        } else if (action === 'reject' && typeof payload.trackId === 'string') {
          runtime.state.musicQueue = runtime.state.musicQueue.map((t) =>
            t.id === payload.trackId ? { ...t, status: 'rejected' } : t
          );
        } else if (action === 'play' && typeof payload.trackId === 'string') {
          runtime.state.musicQueue = runtime.state.musicQueue.map((t) => {
            if (t.id === payload.trackId) return { ...t, status: 'playing' };
            if (t.status === 'playing') return { ...t, status: 'played' };
            return t;
          });
        } else if (action === 'next') {
          const currentIdx = runtime.state.musicQueue.findIndex((t) => t.status === 'playing');
          const nextApproved = runtime.state.musicQueue.find((t) => t.status === 'approved');
          runtime.state.musicQueue = runtime.state.musicQueue.map((t, idx) => {
            if (idx === currentIdx) return { ...t, status: 'played' };
            if (nextApproved && t.id === nextApproved.id) return { ...t, status: 'playing' };
            return t;
          });
        } else if (action === 'remove' && typeof payload.trackId === 'string') {
          runtime.state.musicQueue = runtime.state.musicQueue.filter((t) => t.id !== payload.trackId);
        } else if (action === 'limit' && typeof payload.limit === 'number') {
          runtime.state.maxMusicRequestsPerUser = Math.min(20, Math.max(1, Math.floor(payload.limit)));
        }
        broadcast(runtime, 'state:sync', runtime.state);
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    runtime.clients.delete(clientEntry);
    updateDeviceCounts(runtime);
    broadcast(runtime, 'devices:update', runtime.state.connectedDevices);
  });
});

// --- VITE / STATIC SERVING ---
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    const releasesDir = path.resolve(process.cwd(), 'public', 'releases');
    if (fs.existsSync(releasesDir)) {
      app.use('/releases', express.static(releasesDir));
    }
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`DARKNESS LIVE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DARKNESS LIVE server:', err);
  process.exit(1);
});
