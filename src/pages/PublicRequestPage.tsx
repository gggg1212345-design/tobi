import React, { useState } from 'react';
import { MessageSquare, Music2, Send } from 'lucide-react';

interface PublicRequestPageProps {
  channelId: string;
  onNavigate: (path: string) => void;
}

export function PublicRequestPage({ channelId, onNavigate }: PublicRequestPageProps) {
  const [viewerName, setViewerName] = useState('');
  const [chatText, setChatText] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/public/${encodeURIComponent(channelId)}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author: viewerName, message: chatText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Não foi possível enviar mensagem.');
      return;
    }
    setChatText('');
    setFeedback('Mensagem enviada para o chat da transmissão.');
  };

  const submitMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/public/${encodeURIComponent(channelId)}/music-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: songTitle, artist: songArtist, requestedBy: viewerName }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Não foi possível enviar pedido.');
      return;
    }
    setSongTitle('');
    setSongArtist('');
    setFeedback('Pedido musical enviado para aprovação do streamer.');
  };

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100 p-6">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold text-white">DARKNESS LIVE — Canal Interativo</h1>
            <p className="text-xs text-slate-400">Envie mensagens no chat ou peça uma música para a fila</p>
          </div>
          <button
            onClick={() => onNavigate('/')}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Site Oficial
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-300">
            {error}
          </div>
        )}
        {feedback && (
          <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800/70 text-xs text-emerald-300">
            {feedback}
          </div>
        )}

        <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <label className="block text-xs font-medium text-slate-300">Seu Nome de Espectador</label>
          <input
            type="text"
            value={viewerName}
            onChange={(e) => setViewerName(e.target.value)}
            placeholder="Digite seu nick..."
            className="w-full px-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
          />
        </div>

        <form onSubmit={submitChat} className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <span>Enviar Mensagem ao Chat</span>
          </div>
          <input
            type="text"
            required
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Escreva sua mensagem..."
            className="w-full px-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={!viewerName.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Enviar Mensagem</span>
          </button>
        </form>

        <form onSubmit={submitMusic} className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Music2 className="w-4 h-4 text-violet-400" />
            <span>Pedir Música (DARKNESS MUSIC)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              placeholder="Nome da música"
              className="px-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              required
              value={songArtist}
              onChange={(e) => setSongArtist(e.target.value)}
              placeholder="Artista / Banda"
              className="px-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <button
            type="submit"
            disabled={!viewerName.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Music2 className="w-4 h-4" />
            <span>Enviar Pedido Musical</span>
          </button>
        </form>
      </div>
    </div>
  );
}
