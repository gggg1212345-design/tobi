import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { playAlertSound, speakTts } from '../lib/soundEngine';
import {
  DEFAULT_ALERT_RULES,
  DEFAULT_OVERLAY_CONFIGS,
  type AlertRule,
  type AudioMixerState,
  type ChannelState,
  type OverlayConfig,
  type OverlayWidgetType,
  type TtsConfig,
} from '../types/studio';

interface SessionCreds {
  channelId: string;
  overlayKey: string;
  pairCode: string;
  webhookUrl: string;
  webhookSecretPreview: string;
}

interface StudioContextValue {
  user: User | null;
  authReady: boolean;
  isVerified: boolean;
  session: SessionCreds | null;
  state: ChannelState | null;
  wsConnected: boolean;
  role: 'desktop' | 'mobile';
  setRole: (r: 'desktop' | 'mobile') => void;
  pairMobileWithCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  disconnectMobilePair: () => void;
  updateStream: (patch: Partial<Pick<ChannelState, 'isLive' | 'streamTitle' | 'streamCategory' | 'viewerCount' | 'goalTitle' | 'goalTarget' | 'goalCurrent'>>) => void;
  updateAudio: (patch: Partial<AudioMixerState>) => void;
  updateOverlay: (widgetType: OverlayWidgetType, config: Partial<OverlayConfig>) => void;
  updateAlertRules: (rules: AlertRule[]) => void;
  triggerAlert: (payload: {
    alertType: AlertRule['type'];
    user: string;
    amount?: number;
    message?: string;
    title?: string;
    soundPreset?: AlertRule['soundPreset'];
    animation?: AlertRule['animation'];
    durationMs?: number;
    volume?: number;
    imageUrl?: string;
    isDonationTest?: boolean;
  }) => void;
  skipAlert: () => void;
  sendChat: (message: string, author?: string) => void;
  moderateChat: (payload: { action: 'delete' | 'clear' | 'ban' | 'toggle' | 'words'; messageId?: string; author?: string; enabled?: boolean; blockedWords?: string[] }) => void;
  updateTts: (patch: Partial<TtsConfig>) => void;
  speakTest: (text: string) => void;
  musicAction: (payload: { action: 'add' | 'approve' | 'reject' | 'play' | 'next' | 'remove' | 'limit'; title?: string; artist?: string; requestedBy?: string; trackId?: string; autoApprove?: boolean; limit?: number }) => void;
  regeneratePairCode: () => Promise<void>;
  copyToClipboard: (text: string) => Promise<boolean>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

function generateClientOverlayKey(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<SessionCreds | null>(null);
  const [state, setState] = useState<ChannelState | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [role, setRole] = useState<'desktop' | 'mobile'>('desktop');
  const [pairedMobile, setPairedMobile] = useState<{ channelId: string; overlayKey: string; displayName: string } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const stateRef = useRef<ChannelState | null>(null);
  stateRef.current = state;

  // Listen to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser && !pairedMobile) {
        setSession(null);
        setState(null);
      }
    });
    return unsub;
  }, [pairedMobile]);

  // Bootstrap Firestore profile + server runtime session
  useEffect(() => {
    let cancelled = false;

    async function initSession() {
      // Case 1: Paired mobile remote without requiring separate login
      if (pairedMobile && !user) {
        const res = await fetch('/api/channel/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channelId: pairedMobile.channelId,
            overlayKey: pairedMobile.overlayKey,
            displayName: pairedMobile.displayName,
          }),
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        setRole('mobile');
        setSession({
          channelId: data.channelId,
          overlayKey: data.overlayKey,
          pairCode: data.pairCode,
          webhookUrl: data.webhookUrl,
          webhookSecretPreview: data.webhookSecretPreview,
        });
        setState(data.state);
        return;
      }

      if (!authReady || !user) return;

      const channelId = user.uid;
      let overlayKey = generateClientOverlayKey();
      const hydrate: Record<string, unknown> = {};

      // Only access Firestore when user email is verified (per hardened security rules)
      if (user.emailVerified) {
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data();
            if (typeof d.overlayKey === 'string' && d.overlayKey.length >= 16) {
              overlayKey = d.overlayKey;
            }
            hydrate.streamTitle = d.streamTitle;
            hydrate.streamCategory = d.streamCategory;
            hydrate.goalTitle = d.goalTitle;
            hydrate.goalTarget = d.goalTarget;
            hydrate.goalCurrent = d.goalCurrent;
          } else {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: user.displayName || user.email?.split('@')[0] || 'Streamer',
              email: user.email || '',
              photoURL: user.photoURL || '',
              channelId,
              overlayKey,
              streamTitle: 'Transmissão ao Vivo — DARKNESS LIVE',
              streamCategory: 'Just Chatting / Gaming',
              isLive: false,
              viewerCount: 0,
              goalTitle: 'Meta da Transmissão',
              goalTarget: 500,
              goalCurrent: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          // Load saved overlay configs
          const overlaysQ = query(collection(db, 'users', user.uid, 'overlayConfigs'), limit(12));
          const overlaysSnap = await getDocs(overlaysQ);
          if (!overlaysSnap.empty) {
            const loadedOverlays: Record<string, unknown> = {};
            overlaysSnap.forEach((docItem) => {
              loadedOverlays[docItem.id] = docItem.data();
            });
            hydrate.overlays = loadedOverlays;
          }

          // Load saved TTS settings
          const ttsSnap = await getDoc(doc(db, 'users', user.uid, 'ttsSettings', 'default'));
          if (ttsSnap.exists()) {
            hydrate.tts = ttsSnap.data();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }
      }

      if (cancelled) return;

      const res = await fetch('/api/channel/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId,
          overlayKey,
          displayName: user.displayName || user.email?.split('@')[0] || 'Streamer Darkness',
          hydrate,
        }),
      });
      if (!res.ok || cancelled) return;
      const data = await res.json();
      setSession({
        channelId: data.channelId,
        overlayKey: data.overlayKey,
        pairCode: data.pairCode,
        webhookUrl: data.webhookUrl,
        webhookSecretPreview: data.webhookSecretPreview,
      });
      setState(data.state);
    }

    initSession().catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [authReady, user, pairedMobile]);

  // Connect WebSocket for real-time cross-device sync
  useEffect(() => {
    if (!session) return;

    let unmounted = false;

    function connect() {
      if (unmounted || !session) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws?channel=${encodeURIComponent(session.channelId)}&key=${encodeURIComponent(session.overlayKey)}&role=${role}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!unmounted) setWsConnected(true);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'state:sync') {
            setState(msg.payload);
          } else if (msg.type === 'alert:active') {
            const alert = msg.payload;
            setState((prev) => (prev ? { ...prev, activeAlert: alert } : prev));
            if (alert) {
              const masterVol = stateRef.current?.audio.alertsVolume ?? 85;
              const finalVol = Math.round(((alert.volume ?? 85) * masterVol) / 100);
              playAlertSound(alert.soundPreset, finalVol, alert.customSoundUrl);
            }
          } else if (msg.type === 'devices:update') {
            setState((prev) => (prev ? { ...prev, connectedDevices: msg.payload } : prev));
          } else if (msg.type === 'tts:speak') {
            const currentTts = stateRef.current?.tts;
            if (currentTts?.enabled && msg.payload?.text) {
              speakTts(msg.payload.text, {
                voiceName: currentTts.voiceName,
                volume: currentTts.volume,
                rate: currentTts.rate,
                ignoredWords: currentTts.ignoredWords,
              });
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (!unmounted) {
          setWsConnected(false);
          reconnectTimerRef.current = window.setTimeout(connect, 2000);
        }
      };
    }

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [session?.channelId, session?.overlayKey, role]);

  const sendWs = useCallback((type: string, payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }, []);

  // Debounced Firestore persistence for verified users
  const schedulePersistProfile = useCallback(
    (patch: Record<string, unknown>) => {
      if (!user || !user.emailVerified) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error('Erro ao salvar perfil no Firestore:', err);
        }
      }, 1200);
    },
    [user]
  );

  const updateStream = useCallback(
    (patch: Partial<Pick<ChannelState, 'isLive' | 'streamTitle' | 'streamCategory' | 'viewerCount' | 'goalTitle' | 'goalTarget' | 'goalCurrent'>>) => {
      sendWs('stream:update', patch as Record<string, unknown>);
      schedulePersistProfile(patch as Record<string, unknown>);
    },
    [sendWs, schedulePersistProfile]
  );

  const updateAudio = useCallback(
    (patch: Partial<AudioMixerState>) => {
      sendWs('audio:update', patch as Record<string, unknown>);
    },
    [sendWs]
  );

  const updateOverlay = useCallback(
    (widgetType: OverlayWidgetType, config: Partial<OverlayConfig>) => {
      sendWs('overlay:update', { widgetType, config });
      if (user && user.emailVerified) {
        const merged = { ...(stateRef.current?.overlays[widgetType] || DEFAULT_OVERLAY_CONFIGS[widgetType]), ...config, widgetType };
        setDoc(doc(db, 'users', user.uid, 'overlayConfigs', widgetType), {
          ownerId: user.uid,
          widgetType,
          enabled: merged.enabled,
          accentColor: merged.accentColor,
          textColor: merged.textColor,
          bgColor: merged.bgColor,
          fontFamily: merged.fontFamily,
          fontSize: merged.fontSize,
          position: merged.position,
          opacity: merged.opacity,
          animation: merged.animation,
          durationMs: merged.durationMs,
          volume: merged.volume,
          updatedAt: serverTimestamp(),
        }).catch((err) => console.error('Erro ao salvar overlay:', err));
      }
    },
    [sendWs, user]
  );

  const updateAlertRules = useCallback(
    (rules: AlertRule[]) => {
      sendWs('alert:rules:update', { rules });
    },
    [sendWs]
  );

  const triggerAlert = useCallback(
    (payload: Parameters<StudioContextValue['triggerAlert']>[0]) => {
      sendWs('alert:trigger', payload as unknown as Record<string, unknown>);
    },
    [sendWs]
  );

  const skipAlert = useCallback(() => {
    sendWs('alert:skip', {});
  }, [sendWs]);

  const sendChat = useCallback(
    (message: string, author?: string) => {
      sendWs('chat:send', {
        message,
        author: author || stateRef.current?.displayName || 'Streamer',
        role: 'broadcaster',
        platform: 'darkness',
      });
    },
    [sendWs]
  );

  const moderateChat = useCallback(
    (payload: Parameters<StudioContextValue['moderateChat']>[0]) => {
      sendWs('chat:moderate', payload as unknown as Record<string, unknown>);
    },
    [sendWs]
  );

  const updateTts = useCallback(
    (patch: Partial<TtsConfig>) => {
      sendWs('tts:update', patch as Record<string, unknown>);
      if (user && user.emailVerified) {
        const merged = { ...(stateRef.current?.tts || { enabled: true, voiceName: '', volume: 85, rate: 1, minDonationAmount: 5, ignoredWords: [] }), ...patch };
        setDoc(doc(db, 'users', user.uid, 'ttsSettings', 'default'), {
          ownerId: user.uid,
          enabled: merged.enabled,
          voiceName: merged.voiceName,
          volume: merged.volume,
          rate: merged.rate,
          minDonationAmount: merged.minDonationAmount,
          ignoredWords: merged.ignoredWords.slice(0, 50),
          updatedAt: serverTimestamp(),
        }).catch((err) => console.error('Erro ao salvar TTS:', err));
      }
    },
    [sendWs, user]
  );

  const speakTest = useCallback(
    (text: string) => {
      const tts = stateRef.current?.tts;
      speakTts(text, {
        voiceName: tts?.voiceName,
        volume: tts?.volume ?? 85,
        rate: tts?.rate ?? 1,
        ignoredWords: tts?.ignoredWords,
      });
      sendWs('tts:speak', { text });
    },
    [sendWs]
  );

  const musicAction = useCallback(
    (payload: Parameters<StudioContextValue['musicAction']>[0]) => {
      sendWs('music:action', payload as unknown as Record<string, unknown>);
    },
    [sendWs]
  );

  const regeneratePairCode = useCallback(async () => {
    if (!session) return;
    const res = await fetch('/api/channel/pair-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId: session.channelId, overlayKey: session.overlayKey }),
    });
    if (res.ok) {
      const data = await res.json();
      setSession((prev) => (prev ? { ...prev, pairCode: data.pairCode } : prev));
    }
  }, [session]);

  const pairMobileWithCode = useCallback(async (code: string) => {
    try {
      const res = await fetch('/api/mobile/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pairCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Falha ao parear.' };
      }
      setPairedMobile({
        channelId: data.channelId,
        overlayKey: data.overlayKey,
        displayName: data.displayName,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Erro de conexão com o servidor.' };
    }
  }, []);

  const disconnectMobilePair = useCallback(() => {
    setPairedMobile(null);
    setSession(null);
    setState(null);
  }, []);

  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }, []);

  return (
    <StudioContext.Provider
      value={{
        user,
        authReady,
        isVerified: Boolean(user?.emailVerified),
        session,
        state,
        wsConnected,
        role,
        setRole,
        pairMobileWithCode,
        disconnectMobilePair,
        updateStream,
        updateAudio,
        updateOverlay,
        updateAlertRules,
        triggerAlert,
        skipAlert,
        sendChat,
        moderateChat,
        updateTts,
        speakTest,
        musicAction,
        regeneratePairCode,
        copyToClipboard,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
