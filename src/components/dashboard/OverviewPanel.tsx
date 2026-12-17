import React, { useEffect, useState } from 'react';
import {
  Bell,
  Layers,
  MessageSquare,
  Mic,
  MicOff,
  Music2,
  Play,
  Radio,
  Square,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';

interface OverviewPanelProps {
  onSelectSection: (section: string) => void;
}

export function OverviewPanel({ onSelectSection }: OverviewPanelProps) {
  const { state, updateStream, updateAudio, triggerAlert, sendChat } = useStudio();
  const [elapsed, setElapsed] = useState('00:00:00');
  const [quickChat, setQuickChat] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');

  useEffect(() => {
    if (state) {
      setTitleInput(state.streamTitle);
      setCategoryInput(state.streamCategory);
    }
  }, [state?.streamTitle, state?.streamCategory]);

  useEffect(() => {
    if (!state?.isLive || !state.liveStartedAt) {
      setElapsed('00:00:00');
      return;
    }
    const updateClock = () => {
      const diff = Math.max(0, Math.floor((Date.now() - new Date(state.liveStartedAt!).getTime()) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setElapsed(`${h}:${m}:${s}`);
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, [state?.isLive, state?.liveStartedAt]);

  if (!state) return null;

  const totalDonations = state.donations.reduce((acc, d) => acc + d.amount, 0);

  const handleQuickChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickChat.trim()) return;
    sendChat(quickChat.trim());
    setQuickChat('');
  };

  return (
    <div className="space-y-6">
      {/* Top Broadcast Control Strip */}
      <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className={state.isLive ? 'text-emerald-400 font-semibold' : 'text-slate-400 font-medium'}>
              {state.isLive ? 'AO VIVO' : 'OFFLINE'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Tempo: {elapsed}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Dispositivos: {state.connectedDevices.desktop} PC / {state.connectedDevices.mobile} Mobile / {state.connectedDevices.overlay} OBS
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={() => updateStream({ streamTitle: titleInput })}
              placeholder="Título da transmissão"
              className="px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              onBlur={() => updateStream({ streamCategory: categoryInput })}
              placeholder="Categoria / Jogo"
              className="px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => updateStream({ isLive: !state.isLive })}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.isLive
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-violet-600 hover:bg-violet-500 text-white'
            }`}
          >
            {state.isLive ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{state.isLive ? 'Encerrar Live' : 'Iniciar Transmissão'}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400">Visualizações</div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white">{state.viewerCount}</span>
            <input
              type="number"
              min={0}
              value={state.viewerCount}
              onChange={(e) => updateStream({ viewerCount: Math.max(0, Number(e.target.value)) })}
              aria-label="Atualizar contagem de espectadores"
              className="w-20 px-2 py-1 text-xs font-mono bg-[#07070B] border border-slate-800 rounded text-slate-300"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400">Tempo de Live</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">{elapsed}</div>
        </div>

        <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400">Total de Doações</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-violet-400">
            R$ {totalDonations.toFixed(2)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400">Meta Atual</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-400">
            R$ {state.goalCurrent.toFixed(0)} / {state.goalTarget.toFixed(0)}
          </div>
        </div>
      </div>

      {/* Main 3-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Audio Mixer & Quick Alerts (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Controle de Áudio</h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">Master {state.audio.masterVolume}%</span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => updateAudio({ micMuted: !state.audio.micMuted })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    state.audio.micMuted
                      ? 'bg-red-950/60 border-red-800 text-red-300'
                      : 'bg-[#141724] border-slate-800 text-slate-200'
                  }`}
                >
                  {state.audio.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>Microfone</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.audio.micGain}
                  onChange={(e) => updateAudio({ micGain: Number(e.target.value) })}
                  className="flex-1 accent-violet-500"
                />
                <span className="text-xs font-mono w-9 text-right tabular-nums">{state.audio.micGain}%</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => updateAudio({ desktopMuted: !state.audio.desktopMuted })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    state.audio.desktopMuted
                      ? 'bg-red-950/60 border-red-800 text-red-300'
                      : 'bg-[#141724] border-slate-800 text-slate-200'
                  }`}
                >
                  {state.audio.desktopMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>Desktop</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.audio.desktopVolume}
                  onChange={(e) => updateAudio({ desktopVolume: Number(e.target.value) })}
                  className="flex-1 accent-blue-500"
                />
                <span className="text-xs font-mono w-9 text-right tabular-nums">{state.audio.desktopVolume}%</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400 w-24">Alertas</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.audio.alertsVolume}
                  onChange={(e) => updateAudio({ alertsVolume: Number(e.target.value) })}
                  className="flex-1 accent-violet-500"
                />
                <span className="text-xs font-mono w-9 text-right tabular-nums">{state.audio.alertsVolume}%</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400 w-24">Música</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.audio.musicVolume}
                  onChange={(e) => updateAudio({ musicVolume: Number(e.target.value) })}
                  className="flex-1 accent-blue-500"
                />
                <span className="text-xs font-mono w-9 text-right tabular-nums">{state.audio.musicVolume}%</span>
              </div>
            </div>
          </div>

          {/* Quick Alert Triggers */}
          <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Controle Rápido de Alertas</h2>
              <button
                onClick={() => onSelectSection('alerts')}
                className="text-xs text-violet-400 hover:underline cursor-pointer"
              >
                Configurar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() =>
                  triggerAlert({
                    alertType: 'donation',
                    user: 'Teste Local',
                    amount: 15,
                    message: 'Teste rápido de alerta LivePix',
                    isDonationTest: true,
                  })
                }
                className="px-3 py-2 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs font-medium text-slate-200 cursor-pointer"
              >
                Testar Doação
              </button>
              <button
                onClick={() => triggerAlert({ alertType: 'follow', user: 'NovoSeguidor' })}
                className="px-3 py-2 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs font-medium text-slate-200 cursor-pointer"
              >
                Testar Seguidor
              </button>
              <button
                onClick={() => triggerAlert({ alertType: 'sub', user: 'AssinanteVIP' })}
                className="px-3 py-2 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs font-medium text-slate-200 cursor-pointer"
              >
                Testar Inscrição
              </button>
              <button
                onClick={() => triggerAlert({ alertType: 'special', user: 'Moderação', message: 'Aviso especial na tela!' })}
                className="px-3 py-2 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs font-medium text-slate-200 cursor-pointer"
              >
                Alerta Especial
              </button>
            </div>
          </div>
        </div>

        {/* Live Chat Panel (4 cols) */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 flex flex-col h-[420px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-white">Chat ao Vivo</h2>
            <button
              onClick={() => onSelectSection('chat')}
              className="text-xs text-blue-400 hover:underline cursor-pointer"
            >
              Moderação & TTS
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
            {state.chatMessages.filter((m) => !m.deleted).map((m) => (
              <div key={m.id} className="text-xs leading-relaxed">
                <span className="font-semibold text-violet-400 mr-1.5">{m.author}:</span>
                <span className="text-slate-200">{m.message}</span>
              </div>
            ))}
            {state.chatMessages.filter((m) => !m.deleted).length === 0 && (
              <div className="text-xs text-slate-500 pt-6 text-center">
                Nenhuma mensagem ainda. Envie abaixo ou compartilhe o link público do chat.
              </div>
            )}
          </div>

          <form onSubmit={handleQuickChat} className="pt-3 border-t border-slate-800 flex gap-2">
            <input
              type="text"
              value={quickChat}
              onChange={(e) => setQuickChat(e.target.value)}
              placeholder="Enviar mensagem no chat..."
              className="flex-1 px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Enviar
            </button>
          </form>
        </div>

        {/* Recent Events & Tool Shortcuts (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-white">Últimos Eventos</h2>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {state.events.slice(0, 6).map((evt) => (
                <div key={evt.id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/60 last:border-0">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-200 truncate">{evt.label}</div>
                    <div className="text-slate-400 truncate">{evt.detail}</div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {new Date(evt.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Shortcuts */}
          <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-white">Atalhos das Ferramentas</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onSelectSection('overlays')}
                className="flex items-center gap-2 p-2.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                <Layers className="w-4 h-4 text-violet-400" />
                <span>Overlays OBS</span>
              </button>
              <button
                onClick={() => onSelectSection('alerts')}
                className="flex items-center gap-2 p-2.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                <Bell className="w-4 h-4 text-blue-400" />
                <span>LivePix & Alertas</span>
              </button>
              <button
                onClick={() => onSelectSection('chat')}
                className="flex items-center gap-2 p-2.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-violet-400" />
                <span>Chat & Voice</span>
              </button>
              <button
                onClick={() => onSelectSection('music')}
                className="flex items-center gap-2 p-2.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                <Music2 className="w-4 h-4 text-blue-400" />
                <span>Darkness Music</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
