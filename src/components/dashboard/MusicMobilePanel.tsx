import React, { useEffect, useState } from 'react';
import { Check, Copy, Music2, Play, RefreshCw, SkipForward, Smartphone, Trash2, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';

export function MusicPanel() {
  const { state, session, musicAction, copyToClipboard } = useStudio();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [copiedReq, setCopiedReq] = useState(false);
  const [spotifyConfigured, setSpotifyConfigured] = useState(false);

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d) => setSpotifyConfigured(Boolean(d.spotify?.oauthConfigured)))
      .catch(() => {});
  }, []);

  if (!state || !session) return null;

  const publicUrl = `${window.location.origin}/public/${encodeURIComponent(session.channelId)}`;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    musicAction({ action: 'add', title: title.trim(), artist: artist.trim(), autoApprove: true });
    setTitle('');
    setArtist('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-semibold text-white">DARKNESS MUSIC — Fila de Pedidos</h2>
            <p className="text-xs text-slate-400">Aprove, recuse ou controle a música exibida no OBS</p>
          </div>
          <button
            onClick={() => musicAction({ action: 'next' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Próxima Música</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#07070B] border border-slate-800 text-xs">
          <span className="text-slate-400 truncate">Página para espectadores pedirem músicas: <code className="text-blue-400">{publicUrl}</code></span>
          <button
            onClick={async () => {
              const ok = await copyToClipboard(publicUrl);
              if (ok) {
                setCopiedReq(true);
                setTimeout(() => setCopiedReq(false), 2000);
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded shrink-0 cursor-pointer"
          >
            {copiedReq ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedReq ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>

        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {state.musicQueue.map((track) => (
            <div key={track.id} className="p-3 rounded-lg bg-[#07070B] border border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">{track.title}</div>
                <div className="text-xs text-slate-400 truncate">
                  {track.artist} · Pedido por {track.requestedBy} · <span className="text-blue-400">{track.status}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {track.status === 'pending' && (
                  <>
                    <button
                      onClick={() => musicAction({ action: 'approve', trackId: track.id })}
                      title="Aprovar"
                      className="p-1.5 bg-emerald-950/60 border border-emerald-800 text-emerald-400 rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => musicAction({ action: 'reject', trackId: track.id })}
                      title="Recusar"
                      className="p-1.5 bg-red-950/60 border border-red-800 text-red-400 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {(track.status === 'approved' || track.status === 'pending') && (
                  <button
                    onClick={() => musicAction({ action: 'play', trackId: track.id })}
                    title="Tocar agora"
                    className="p-1.5 bg-violet-600 text-white rounded-lg cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => musicAction({ action: 'remove', trackId: track.id })}
                  title="Remover"
                  className="p-1.5 bg-[#141724] border border-slate-800 text-slate-400 hover:text-red-400 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {state.musicQueue.length === 0 && (
            <div className="text-xs text-slate-500 py-10 text-center flex flex-col items-center gap-2">
              <Music2 className="w-5 h-5 text-slate-600" />
              <span>Nenhuma música na fila.</span>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <form onSubmit={handleAdd} className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <h3 className="text-sm font-semibold text-white">Adicionar Música à Fila</h3>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título da música"
            className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
          />
          <input
            type="text"
            required
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Artista"
            className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
          />
          <div>
            <label className="block text-xs text-slate-400 mb-1">Limite de pedidos por usuário</label>
            <input
              type="number"
              min={1}
              max={20}
              value={state.maxMusicRequestsPerUser}
              onChange={(e) => musicAction({ action: 'limit', limit: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm font-mono text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Adicionar à Fila
          </button>
        </form>

        <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white text-sm">Integração Oficial Spotify</span>
            <span className="font-mono text-slate-400">{spotifyConfigured ? 'Credenciais Detectadas' : 'Não Conectado'}</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Para sincronizar a reprodução oficial sem baixar arquivos protegidos por direitos autorais, configure <code className="text-slate-200">SPOTIFY_CLIENT_ID</code> e <code className="text-slate-200">SPOTIFY_CLIENT_SECRET</code> no servidor usando os escopos <code className="text-slate-200">user-read-currently-playing</code> e <code className="text-slate-200">user-modify-playback-state</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

export function MobileSyncPanel({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { state, session, regeneratePairCode, copyToClipboard } = useStudio();
  const [copiedCode, setCopiedCode] = useState(false);

  if (!state || !session) return null;

  const mobileUrl = `${window.location.origin}/mobile`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 p-6 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#141724] border border-slate-800 flex items-center justify-center text-blue-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Controle Remoto no Celular</h2>
            <p className="text-xs text-slate-400">Conecte seu Android ou navegador móvel à mesma transmissão</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#07070B] border border-slate-800 space-y-3">
          <div className="text-xs text-slate-400">Código de Pareamento Rápido</div>
          <div className="flex items-center justify-between gap-3">
            <div className="text-3xl font-bold font-mono tracking-widest text-violet-400">{session.pairCode}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  const ok = await copyToClipboard(session.pairCode);
                  if (ok) {
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 2000);
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#141724] border border-slate-800 rounded-lg text-xs text-white cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
              </button>
              <button
                onClick={regeneratePairCode}
                title="Gerar novo código"
                className="p-1.5 bg-[#141724] border border-slate-800 rounded-lg text-slate-300 hover:text-white cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            No celular, acesse <code className="text-blue-400">{mobileUrl}</code> ou faça login com a mesma conta Google/E-mail, ou use a aba Celular na tela de login inserindo este código.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/mobile')}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Abrir Interface Mobile Agora
          </button>
        </div>
      </div>

      <div className="lg:col-span-6 p-6 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
        <h3 className="text-sm font-semibold text-white">Dispositivos Conectados em Tempo Real</h3>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-lg bg-[#07070B] border border-slate-800 text-center">
            <div className="text-2xl font-bold font-mono tabular-nums text-white">{state.connectedDevices.desktop}</div>
            <div className="text-xs text-slate-400 mt-1">Painel PC</div>
          </div>
          <div className="p-4 rounded-lg bg-[#07070B] border border-slate-800 text-center">
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-400">{state.connectedDevices.mobile}</div>
            <div className="text-xs text-slate-400 mt-1">Celular</div>
          </div>
          <div className="p-4 rounded-lg bg-[#07070B] border border-slate-800 text-center">
            <div className="text-2xl font-bold font-mono tabular-nums text-violet-400">{state.connectedDevices.overlay}</div>
            <div className="text-xs text-slate-400 mt-1">OBS Sources</div>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Todas as ações enviadas pelo aplicativo Android ou navegador móvel passam pelo servidor WebSocket e atualizam o computador e as cenas do OBS instantaneamente.
        </p>
      </div>
    </div>
  );
}
