import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import type { OverlayAnimation, OverlayPosition, OverlayWidgetType } from '../../types/studio';

const WIDGET_META: { type: OverlayWidgetType; label: string; desc: string }[] = [
  { type: 'alerts', label: 'Alertas & TTS', desc: 'Doações LivePix, seguidores, inscrições e leitura por voz' },
  { type: 'chat', label: 'Chat ao Vivo', desc: 'Mensagens em tempo real para o OBS Studio' },
  { type: 'donations', label: 'Histórico de Doações', desc: 'Lista dos últimos apoios recebidos' },
  { type: 'music', label: 'Música Atual', desc: 'Exibe a faixa tocando no DARKNESS MUSIC' },
  { type: 'goal', label: 'Meta da Live', desc: 'Barra de progresso configurável' },
  { type: 'events', label: 'Feed de Eventos', desc: 'Últimas interações da transmissão' },
];

export function OverlaysPanel() {
  const { state, session, updateOverlay, updateStream, copyToClipboard } = useStudio();
  const [selected, setSelected] = useState<OverlayWidgetType>('alerts');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!state || !session) return null;

  const cfg = state.overlays[selected];

  const getOverlayUrl = (widget: OverlayWidgetType) => {
    return `${window.location.origin}/overlay/${widget}?channel=${encodeURIComponent(session.channelId)}&key=${encodeURIComponent(session.overlayKey)}`;
  };

  const handleCopy = async (widget: OverlayWidgetType) => {
    const ok = await copyToClipboard(getOverlayUrl(widget));
    if (ok) {
      setCopiedKey(widget);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Overlays para OBS Studio</h2>
          <p className="text-sm text-slate-400">
            Copie cada URL como Browser Source no OBS. Alterações refletem instantaneamente na cena.
          </p>
        </div>
      </div>

      {/* Widget selector & Copy URL cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {WIDGET_META.map((item) => {
          const wCfg = state.overlays[item.type];
          const isSelected = selected === item.type;
          return (
            <div
              key={item.type}
              onClick={() => setSelected(item.type)}
              className={`p-4 rounded-xl border transition-colors cursor-pointer space-y-3 ${
                isSelected
                  ? 'bg-[#121420] border-violet-500'
                  : 'bg-[#0D0E14] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">{item.label}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateOverlay(item.type, { enabled: !wCfg.enabled });
                  }}
                  title={wCfg.enabled ? 'Desativar widget' : 'Ativar widget'}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    wCfg.enabled
                      ? 'bg-emerald-950/50 border-emerald-800 text-emerald-400'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  {wCfg.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <code className="flex-1 text-[11px] font-mono text-blue-400 bg-[#07070B] px-2.5 py-1.5 rounded border border-slate-800 truncate">
                  /overlay/{item.type}
                </code>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopy(item.type);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium rounded-lg shrink-0 cursor-pointer"
                >
                  {copiedKey === item.type ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === item.type ? 'Copiado' : 'Copiar URL'}</span>
                </button>
                <a
                  href={getOverlayUrl(item.type)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  title="Abrir preview em nova aba"
                  className="p-1.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-slate-300"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Customizer & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-white">
              Personalizar: {WIDGET_META.find((w) => w.type === selected)?.label}
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.enabled}
                onChange={(e) => updateOverlay(selected, { enabled: e.target.checked })}
                className="accent-violet-500"
              />
              <span>Widget ativo</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Cor Destaque</label>
              <input
                type="color"
                value={cfg.accentColor}
                onChange={(e) => updateOverlay(selected, { accentColor: e.target.value })}
                className="w-full h-9 rounded bg-[#07070B] border border-slate-800 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Cor Texto</label>
              <input
                type="color"
                value={cfg.textColor}
                onChange={(e) => updateOverlay(selected, { textColor: e.target.value })}
                className="w-full h-9 rounded bg-[#07070B] border border-slate-800 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Cor Fundo</label>
              <input
                type="color"
                value={cfg.bgColor}
                onChange={(e) => updateOverlay(selected, { bgColor: e.target.value })}
                className="w-full h-9 rounded bg-[#07070B] border border-slate-800 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Fonte</label>
              <select
                value={cfg.fontFamily}
                onChange={(e) => updateOverlay(selected, { fontFamily: e.target.value })}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
              >
                <option value="Outfit">Outfit (Display)</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Posição na Tela</label>
              <select
                value={cfg.position}
                onChange={(e) => updateOverlay(selected, { position: e.target.value as OverlayPosition })}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
              >
                <option value="center">Centro</option>
                <option value="top-left">Superior Esquerdo</option>
                <option value="top-right">Superior Direito</option>
                <option value="bottom-left">Inferior Esquerdo</option>
                <option value="bottom-right">Inferior Direito</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tamanho ({cfg.fontSize}px)</label>
              <input
                type="range"
                min={12}
                max={36}
                value={cfg.fontSize}
                onChange={(e) => updateOverlay(selected, { fontSize: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Transparência ({cfg.opacity}%)</label>
              <input
                type="range"
                min={20}
                max={100}
                value={cfg.opacity}
                onChange={(e) => updateOverlay(selected, { opacity: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Animação de Entrada</label>
            <select
              value={cfg.animation}
              onChange={(e) => updateOverlay(selected, { animation: e.target.value as OverlayAnimation })}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
            >
              <option value="scale">Scale Pop</option>
              <option value="slide">Slide Suave</option>
              <option value="fade">Fade Clássico</option>
              <option value="neon-pulse">Neon Pulse</option>
            </select>
          </div>

          {selected === 'goal' && (
            <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Título da Meta</label>
                <input
                  type="text"
                  value={state.goalTitle}
                  onChange={(e) => updateStream({ goalTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-[#07070B] border border-slate-800 rounded text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Valor Atual (R$)</label>
                <input
                  type="number"
                  value={state.goalCurrent}
                  onChange={(e) => updateStream({ goalCurrent: Math.max(0, Number(e.target.value)) })}
                  className="w-full px-2.5 py-1.5 bg-[#07070B] border border-slate-800 rounded text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Meta Alvo (R$)</label>
                <input
                  type="number"
                  value={state.goalTarget}
                  onChange={(e) => updateStream({ goalTarget: Math.max(1, Number(e.target.value)) })}
                  className="w-full px-2.5 py-1.5 bg-[#07070B] border border-slate-800 rounded text-xs text-white font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Iframe Preview */}
        <div className="lg:col-span-6 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Pré-visualização em Tempo Real</h3>
            <span className="text-xs font-mono text-slate-400">Fundo simulado para OBS</span>
          </div>
          <div
            className="w-full h-80 rounded-xl border border-slate-800 overflow-hidden relative"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #0b0d14 25%, transparent 25%), linear-gradient(-45deg, #0b0d14 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0b0d14 75%), linear-gradient(-45deg, transparent 75%, #0b0d14 75%)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              backgroundColor: '#06070a',
            }}
          >
            <iframe
              key={selected}
              src={getOverlayUrl(selected)}
              title={`Preview ${selected}`}
              className="w-full h-full border-0 bg-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
