import React, { useEffect, useState } from 'react';
import { Bell, Heart, MessageSquare, Music2, Sparkles, Target } from 'lucide-react';
import { playAlertSound, speakTts } from '../lib/soundEngine';
import type { ActiveAlert, ChannelState, OverlayWidgetType } from '../types/studio';

interface OverlayPageProps {
  widgetType: OverlayWidgetType;
}

export function OverlayPage({ widgetType }: OverlayPageProps) {
  const params = new URLSearchParams(window.location.search);
  const channelId = params.get('channel') || '';
  const overlayKey = params.get('key') || '';

  const [state, setState] = useState<ChannelState | null>(null);
  const [activeAlert, setActiveAlert] = useState<ActiveAlert | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Transparent background for OBS Browser Source
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
    };
  }, []);

  useEffect(() => {
    if (!channelId || !overlayKey) {
      setError('Parâmetros channel e key ausentes na URL do overlay.');
      return;
    }

    let unmounted = false;
    let ws: WebSocket | null = null;
    let retryTimer: number | null = null;

    fetch(`/api/overlay/${encodeURIComponent(channelId)}/state?key=${encodeURIComponent(overlayKey)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Chave de overlay inválida ou canal não inicializado.');
        return res.json();
      })
      .then((data: ChannelState) => {
        if (!unmounted) {
          setState(data);
          setActiveAlert(data.activeAlert);
        }
      })
      .catch((err) => {
        if (!unmounted) setError(err instanceof Error ? err.message : 'Erro ao conectar overlay.');
      });

    function connectWs() {
      if (unmounted) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws?channel=${encodeURIComponent(channelId)}&key=${encodeURIComponent(overlayKey)}&role=overlay`);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'state:sync') {
            setState(msg.payload);
          } else if (msg.type === 'alert:active') {
            const nextAlert: ActiveAlert | null = msg.payload;
            setActiveAlert(nextAlert);
            if (nextAlert && widgetType === 'alerts') {
              playAlertSound(nextAlert.soundPreset, nextAlert.volume ?? 85, nextAlert.customSoundUrl);
            }
          } else if (msg.type === 'tts:speak' && widgetType === 'alerts') {
            setState((curr) => {
              if (curr?.tts.enabled && msg.payload?.text) {
                speakTts(msg.payload.text, {
                  voiceName: curr.tts.voiceName,
                  volume: curr.tts.volume,
                  rate: curr.tts.rate,
                  ignoredWords: curr.tts.ignoredWords,
                });
              }
              return curr;
            });
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        if (!unmounted) retryTimer = window.setTimeout(connectWs, 2500);
      };
    }

    connectWs();

    return () => {
      unmounted = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (ws) ws.close();
    };
  }, [channelId, overlayKey, widgetType]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-transparent">
        <div className="px-4 py-3 rounded-xl bg-black/80 border border-red-700/60 text-xs text-red-300">
          DARKNESS OVERLAY: {error}
        </div>
      </div>
    );
  }

  if (!state) return null;

  const cfg = state.overlays[widgetType];
  if (!cfg || !cfg.enabled) return null;

  const positionClass: Record<string, string> = {
    'top-left': 'items-start justify-start',
    'top-right': 'items-start justify-end',
    'bottom-left': 'items-end justify-start',
    'bottom-right': 'items-end justify-end',
    center: 'items-center justify-center',
  };

  const animClass =
    cfg.animation === 'fade'
      ? 'animate-overlay-fade'
      : cfg.animation === 'scale'
      ? 'animate-overlay-scale'
      : 'animate-overlay-slide';

  const containerStyle: React.CSSProperties = {
    opacity: cfg.opacity / 100,
    fontFamily: cfg.fontFamily,
    fontSize: `${cfg.fontSize}px`,
    color: cfg.textColor,
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: `${cfg.bgColor}E6`,
    borderColor: `${cfg.accentColor}80`,
  };

  return (
    <div
      className={`min-h-screen w-full p-6 flex bg-transparent ${positionClass[cfg.position] || 'items-center justify-center'}`}
      style={containerStyle}
    >
      {widgetType === 'alerts' && activeAlert && (
        <div
          key={activeAlert.id}
          className={`max-w-md w-full rounded-2xl border-2 p-6 shadow-2xl text-center space-y-3 ${animClass}`}
          style={{
            backgroundColor: `${cfg.bgColor}F2`,
            borderColor: cfg.accentColor,
            boxShadow: `0 0 32px ${cfg.accentColor}40`,
          }}
        >
          {activeAlert.imageUrl ? (
            <img
              src={activeAlert.imageUrl}
              alt={activeAlert.title}
              referrerPolicy="no-referrer"
              className="w-24 h-24 mx-auto rounded-xl object-cover border border-white/10"
            />
          ) : (
            <div
              className="w-14 h-14 mx-auto rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${cfg.accentColor}26`, color: cfg.accentColor }}
            >
              {activeAlert.type === 'donation' ? <Heart className="w-7 h-7" /> : <Bell className="w-7 h-7" />}
            </div>
          )}
          <div className="text-xs font-semibold tracking-wider uppercase" style={{ color: cfg.accentColor }}>
            {activeAlert.title}
          </div>
          <div className="text-2xl font-bold leading-tight">{activeAlert.subtitle}</div>
          {activeAlert.message && (
            <p className="text-sm opacity-90 pt-1">{activeAlert.message}</p>
          )}
        </div>
      )}

      {widgetType === 'chat' && (
        <div className={`w-full max-w-sm rounded-xl border p-4 space-y-2.5 ${animClass}`} style={cardStyle}>
          {state.chatMessages.filter((m) => !m.deleted).slice(-8).map((msg) => (
            <div key={msg.id} className="text-sm leading-snug break-words">
              <span className="font-semibold mr-2" style={{ color: cfg.accentColor }}>
                {msg.author}:
              </span>
              <span>{msg.message}</span>
            </div>
          ))}
          {state.chatMessages.filter((m) => !m.deleted).length === 0 && (
            <div className="text-xs opacity-60">Aguardando mensagens do chat...</div>
          )}
        </div>
      )}

      {widgetType === 'donations' && (
        <div className={`w-full max-w-sm rounded-xl border p-4 space-y-2.5 ${animClass}`} style={cardStyle}>
          <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-white/10" style={{ color: cfg.accentColor }}>
            <span>Últimas Doações</span>
            <span>LivePix.gg</span>
          </div>
          {state.donations.slice(0, 5).map((don) => (
            <div key={don.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium truncate">{don.donorName}</span>
              <span className="font-mono font-semibold tabular-nums" style={{ color: cfg.accentColor }}>
                R$ {don.amount.toFixed(2)}
              </span>
            </div>
          ))}
          {state.donations.length === 0 && (
            <div className="text-xs opacity-60">Nenhuma doação registrada ainda.</div>
          )}
        </div>
      )}

      {widgetType === 'music' && (
        <div className={`w-full max-w-sm rounded-xl border p-4 flex items-center gap-3.5 ${animClass}`} style={cardStyle}>
          <div
            className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${cfg.accentColor}26`, color: cfg.accentColor }}
          >
            <Music2 className="w-5 h-5" />
          </div>
          {(() => {
            const playing = state.musicQueue.find((t) => t.status === 'playing') || state.musicQueue.find((t) => t.status === 'approved');
            if (!playing) {
              return <div className="text-xs opacity-70">Fila de música vazia</div>;
            }
            return (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: cfg.accentColor }}>
                  {playing.status === 'playing' ? 'Tocando Agora' : 'Próxima na Fila'}
                </div>
                <div className="font-semibold truncate">{playing.title}</div>
                <div className="text-xs opacity-75 truncate">{playing.artist} · Pedido por {playing.requestedBy}</div>
              </div>
            );
          })()}
        </div>
      )}

      {widgetType === 'goal' && (
        <div className={`w-full max-w-md rounded-xl border p-4 space-y-2.5 ${animClass}`} style={cardStyle}>
          <div className="flex items-center justify-between text-sm font-semibold">
            <span className="flex items-center gap-2">
              <Target className="w-4 h-4" style={{ color: cfg.accentColor }} />
              <span>{state.goalTitle}</span>
            </span>
            <span className="font-mono tabular-nums">
              R$ {state.goalCurrent.toFixed(0)} / R$ {state.goalTarget.toFixed(0)}
            </span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((state.goalCurrent / Math.max(1, state.goalTarget)) * 100))}%`,
                backgroundColor: cfg.accentColor,
              }}
            />
          </div>
        </div>
      )}

      {widgetType === 'events' && (
        <div className={`w-full max-w-sm rounded-xl border p-4 space-y-2 ${animClass}`} style={cardStyle}>
          <div className="flex items-center gap-2 text-xs font-semibold pb-1.5 border-b border-white/10" style={{ color: cfg.accentColor }}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Eventos Recentes</span>
          </div>
          {state.events.slice(0, 5).map((evt) => (
            <div key={evt.id} className="text-xs flex items-center justify-between gap-2">
              <span className="font-medium truncate">{evt.label}</span>
              <span className="opacity-70 truncate max-w-[160px]">{evt.detail}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
