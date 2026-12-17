import React, { useEffect, useState } from 'react';
import {
  Bell,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Mic,
  MicOff,
  Music2,
  Play,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { OverlayWidgetType } from '../types/studio';

interface MobileRemotePageProps {
  onNavigate: (path: string) => void;
}

type MobileTab = 'home' | 'audio' | 'alerts' | 'chat' | 'music' | 'widgets';

export function MobileRemotePage({ onNavigate }: MobileRemotePageProps) {
  const {
    user,
    session,
    state,
    wsConnected,
    setRole,
    updateStream,
    updateAudio,
    updateOverlay,
    triggerAlert,
    sendChat,
    musicAction,
    disconnectMobilePair,
  } = useStudio();

  const [tab, setTab] = useState<MobileTab>('home');
  const [chatText, setChatText] = useState('');

  useEffect(() => {
    setRole('mobile');
    return () => setRole('desktop');
  }, [setRole]);

  if (!session && !user) {
    return (
      <div className="min-h-screen bg-[#07070B] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-sm w-full p-6 rounded-2xl bg-[#0D0E14] border border-slate-800 space-y-4 text-center">
          <h1 className="text-lg font-bold text-white">Controle Remoto Mobile</h1>
          <p className="text-xs text-slate-400">
            Entre com sua conta ou informe o código de 6 dígitos exibido no computador para controlar sua live pelo celular.
          </p>
          <button
            onClick={() => onNavigate('/auth')}
            className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl cursor-pointer"
          >
            Conectar Celular
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen bg-[#07070B] text-slate-100 flex items-center justify-center p-6">
        <div className="text-sm text-slate-400">Sincronizando controle com o computador...</div>
      </div>
    );
  }

  const totalDonations = state.donations.reduce((acc, d) => acc + d.amount, 0);

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100 flex flex-col">
      {/* Compact Sticky Top Bar (52px) */}
      <header className="sticky top-0 z-30 h-13 px-4 bg-[#0B0C12]/90 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-3">
        <button
          onClick={() => onNavigate('/dashboard')}
          className="text-sm font-bold text-white truncate cursor-pointer"
        >
          DARKNESS REMOTE
        </button>
        <div className="flex items-center gap-3 text-xs shrink-0">
          <span className={wsConnected ? 'text-emerald-400' : 'text-amber-400'}>
            {wsConnected ? 'Sincronizado' : 'Reconectando'}
          </span>
          <button
            onClick={() => {
              disconnectMobilePair();
              onNavigate('/dashboard');
            }}
            className="px-2.5 py-1 bg-[#141724] border border-slate-800 rounded-lg text-slate-300 cursor-pointer"
          >
            PC
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 max-w-4xl w-full mx-auto space-y-4">
        {tab === 'home' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{state.isLive ? 'TRANSMISSÃO AO VIVO' : 'OFFLINE'}</span>
                <span className="font-mono tabular-nums">{state.viewerCount} viewers</span>
              </div>
              <div className="text-base font-semibold text-white truncate">{state.streamTitle}</div>
              <button
                onClick={() => updateStream({ isLive: !state.isLive })}
                className={`w-full h-12 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  state.isLive ? 'bg-red-600 text-white' : 'bg-violet-600 text-white'
                }`}
              >
                {state.isLive ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{state.isLive ? 'Encerrar Live' : 'Iniciar Live'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800">
                <div className="text-xs text-slate-400">Doações LivePix</div>
                <div className="text-xl font-bold font-mono text-violet-400 mt-1 tabular-nums">
                  R$ {totalDonations.toFixed(2)}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800">
                <div className="text-xs text-slate-400">OBS Conectados</div>
                <div className="text-xl font-bold font-mono text-blue-400 mt-1 tabular-nums">
                  {state.connectedDevices.overlay}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-slate-300">Últimas Doações</div>
              {state.donations.slice(0, 3).map((d) => (
                <div key={d.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/60 last:border-0">
                  <span className="text-white font-medium">{d.donorName}</span>
                  <span className="font-mono text-violet-400 tabular-nums">R$ {d.amount.toFixed(2)}</span>
                </div>
              ))}
              {state.donations.length === 0 && (
                <div className="text-xs text-slate-500 py-2">Sem doações recentes.</div>
              )}
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => updateAudio({ micMuted: !state.audio.micMuted })}
                className={`h-14 rounded-2xl border flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer ${
                  state.audio.micMuted
                    ? 'bg-red-950/60 border-red-800 text-red-300'
                    : 'bg-[#0D0E14] border-slate-800 text-white'
                }`}
              >
                {state.audio.micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-violet-400" />}
                <span>{state.audio.micMuted ? 'Mic Mutado' : 'Mic Ativo'}</span>
              </button>
              <button
                onClick={() => updateAudio({ desktopMuted: !state.audio.desktopMuted })}
                className={`h-14 rounded-2xl border flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer ${
                  state.audio.desktopMuted
                    ? 'bg-red-950/60 border-red-800 text-red-300'
                    : 'bg-[#0D0E14] border-slate-800 text-white'
                }`}
              >
                {state.audio.desktopMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-blue-400" />}
                <span>{state.audio.desktopMuted ? 'PC Mutado' : 'PC Ativo'}</span>
              </button>
            </div>

            {[
              { label: 'Volume Master', key: 'masterVolume' as const, val: state.audio.masterVolume },
              { label: 'Ganho Microfone', key: 'micGain' as const, val: state.audio.micGain },
              { label: 'Volume Alertas', key: 'alertsVolume' as const, val: state.audio.alertsVolume },
              { label: 'Volume Música', key: 'musicVolume' as const, val: state.audio.musicVolume },
            ].map((item) => (
              <div key={item.key} className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 font-medium">{item.label}</span>
                  <span className="font-mono text-white tabular-nums">{item.val}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={item.val}
                  onChange={(e) => updateAudio({ [item.key]: Number(e.target.value) })}
                  className="w-full h-3 accent-violet-500"
                />
              </div>
            ))}
          </div>
        )}

        {tab === 'alerts' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() =>
                triggerAlert({
                  alertType: 'donation',
                  user: 'Controle Mobile',
                  amount: 10,
                  message: 'Alerta disparado pelo celular',
                  isDonationTest: true,
                })
              }
              className="h-14 rounded-2xl bg-violet-600 text-white text-sm font-semibold cursor-pointer"
            >
              Testar Alerta Doação
            </button>
            <button
              onClick={() => triggerAlert({ alertType: 'follow', user: 'SeguidorMobile' })}
              className="h-14 rounded-2xl bg-[#0D0E14] border border-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              Testar Novo Seguidor
            </button>
            <button
              onClick={() => triggerAlert({ alertType: 'sub', user: 'SubMobile' })}
              className="h-14 rounded-2xl bg-[#0D0E14] border border-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              Testar Inscrição
            </button>
            <button
              onClick={() => triggerAlert({ alertType: 'special', user: 'Streamer', message: 'Aviso importante na tela!' })}
              className="h-14 rounded-2xl bg-[#0D0E14] border border-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              Disparar Aviso Especial
            </button>
          </div>
        )}

        {tab === 'chat' && (
          <div className="space-y-3">
            <div className="h-72 overflow-y-auto p-4 rounded-2xl bg-[#0D0E14] border border-slate-800 space-y-2.5">
              {state.chatMessages.filter((m) => !m.deleted).map((m) => (
                <div key={m.id} className="text-sm">
                  <span className="font-semibold text-violet-400 mr-2">{m.author}:</span>
                  <span className="text-slate-200">{m.message}</span>
                </div>
              ))}
              {state.chatMessages.filter((m) => !m.deleted).length === 0 && (
                <div className="text-xs text-slate-500 text-center pt-16">Nenhuma mensagem no chat.</div>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                sendChat(chatText.trim());
                setChatText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Responder no chat..."
                className="flex-1 h-12 px-4 bg-[#0D0E14] border border-slate-800 rounded-xl text-sm text-white"
              />
              <button type="submit" className="h-12 px-5 bg-blue-600 text-white text-sm font-semibold rounded-xl cursor-pointer">
                Enviar
              </button>
            </form>
          </div>
        )}

        {tab === 'music' && (
          <div className="space-y-3">
            <button
              onClick={() => musicAction({ action: 'next' })}
              className="w-full h-12 rounded-xl bg-violet-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>Avançar para Próxima Música</span>
            </button>
            {state.musicQueue.map((track) => (
              <div key={track.id} className="p-4 rounded-2xl bg-[#0D0E14] border border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{track.title}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {track.artist} · {track.status}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {track.status === 'pending' && (
                    <button
                      onClick={() => musicAction({ action: 'approve', trackId: track.id })}
                      className="min-h-[44px] px-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      Aprovar
                    </button>
                  )}
                  <button
                    onClick={() => musicAction({ action: 'play', trackId: track.id })}
                    className="min-h-[44px] px-3 bg-blue-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Tocar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'widgets' && (
          <div className="space-y-2.5">
            {(Object.keys(state.overlays) as OverlayWidgetType[]).map((key) => {
              const w = state.overlays[key];
              return (
                <button
                  key={key}
                  onClick={() => updateOverlay(key, { enabled: !w.enabled })}
                  className="w-full min-h-[56px] px-4 rounded-2xl bg-[#0D0E14] border border-slate-800 flex items-center justify-between text-sm cursor-pointer"
                >
                  <span className="font-semibold text-white capitalize">Overlay: {key}</span>
                  <span className={w.enabled ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                    {w.enabled ? 'Ativo no OBS' : 'Oculto'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Fixed Thumb-Zone Bottom Tab Bar (64px <= 15% mobile height) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0B0C12]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-6">
        {[
          { id: 'home' as const, label: 'Resumo', icon: LayoutDashboard },
          { id: 'audio' as const, label: 'Áudio', icon: Volume2 },
          { id: 'alerts' as const, label: 'Alertas', icon: Bell },
          { id: 'chat' as const, label: 'Chat', icon: MessageSquare },
          { id: 'music' as const, label: 'Música', icon: Music2 },
          { id: 'widgets' as const, label: 'Widgets', icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                active ? 'text-violet-400' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
