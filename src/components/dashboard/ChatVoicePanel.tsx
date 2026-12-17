import React, { useEffect, useState } from 'react';
import { Ban, Copy, Check, MessageSquare, Send, ShieldAlert, Trash2, Volume2 } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { getAvailableVoices } from '../../lib/soundEngine';

export function ChatVoicePanel() {
  const { state, session, sendChat, moderateChat, updateTts, speakTest, copyToClipboard } = useStudio();
  const [chatInput, setChatInput] = useState('');
  const [newBlockedWord, setNewBlockedWord] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ttsTestInput, setTtsTestInput] = useState('DARKNESS VOICE ativado e pronto para leitura na transmissão.');
  const [newIgnoredWord, setNewIgnoredWord] = useState('');
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [connectors, setConnectors] = useState<{ twitch: { configured: boolean }; youtube: { configured: boolean } } | null>(null);

  useEffect(() => {
    const loadVoices = () => setVoices(getAvailableVoices());
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d) => setConnectors({ twitch: d.twitch, youtube: d.youtube }))
      .catch(() => {});
  }, []);

  if (!state || !session) return null;

  const publicUrl = `${window.location.origin}/public/${encodeURIComponent(session.channelId)}`;

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChat(chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* DARKNESS CHAT */}
      <div className="lg:col-span-7 space-y-6">
        <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">DARKNESS CHAT & Moderação</h2>
              <p className="text-xs text-slate-400">Chat integrado em tempo real com filtro e overlay OBS</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => moderateChat({ action: 'toggle', enabled: !state.chatEnabled })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  state.chatEnabled
                    ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                    : 'bg-red-950/50 border-red-800 text-red-300'
                }`}
              >
                {state.chatEnabled ? 'Chat Ativo' : 'Chat Desativado'}
              </button>
              <button
                onClick={() => moderateChat({ action: 'clear' })}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Chat</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#07070B] border border-slate-800 text-xs">
            <span className="text-slate-400 truncate">Link Público (Chat & Pedidos): <code className="text-blue-400">{publicUrl}</code></span>
            <button
              onClick={async () => {
                const ok = await copyToClipboard(publicUrl);
                if (ok) {
                  setCopiedPublic(true);
                  setTimeout(() => setCopiedPublic(false), 2000);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded shrink-0 cursor-pointer"
            >
              {copiedPublic ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPublic ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>

          <div className="h-72 overflow-y-auto bg-[#07070B] border border-slate-800 rounded-lg p-3 space-y-2">
            {state.chatMessages.filter((m) => !m.deleted).map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/50 last:border-0 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-violet-400 mr-2">{m.author}:</span>
                  <span className="text-slate-200 break-words">{m.message}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moderateChat({ action: 'delete', messageId: m.id })}
                    title="Apagar mensagem"
                    className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moderateChat({ action: 'ban', author: m.author })}
                    title="Silenciar usuário"
                    className="p-1 text-slate-500 hover:text-amber-400 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {state.chatMessages.filter((m) => !m.deleted).length === 0 && (
              <div className="text-xs text-slate-500 text-center pt-16">
                Nenhuma mensagem no chat.
              </div>
            )}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Enviar mensagem como streamer..."
              className="flex-1 px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar</span>
            </button>
          </form>

          {/* Word Filter */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Filtro de Palavras Bloqueadas</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newBlockedWord}
                onChange={(e) => setNewBlockedWord(e.target.value)}
                placeholder="Adicionar palavra bloqueada..."
                className="flex-1 px-3 py-1.5 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newBlockedWord.trim()) return;
                  moderateChat({
                    action: 'words',
                    blockedWords: [...state.blockedWords, newBlockedWord.trim()],
                  });
                  setNewBlockedWord('');
                }}
                className="px-3 py-1.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-white cursor-pointer"
              >
                Adicionar
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-slate-400">
              {state.blockedWords.map((word) => (
                <button
                  key={word}
                  onClick={() =>
                    moderateChat({
                      action: 'words',
                      blockedWords: state.blockedWords.filter((w) => w !== word),
                    })
                  }
                  className="px-2 py-1 bg-[#07070B] border border-slate-800 rounded text-slate-300 hover:border-red-500 cursor-pointer"
                >
                  {word} ×
                </button>
              ))}
            </div>
          </div>

          {/* Official Platform Connectors Status */}
          <div className="pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#07070B] border border-slate-800 space-y-1">
              <div className="font-semibold text-white">Conector Twitch</div>
              <div className="text-slate-400">
                {connectors?.twitch.configured
                  ? 'Credencial TWITCH_CLIENT_ID detectada'
                  : 'Não conectado — configure TWITCH_CLIENT_ID no .env para chat Twitch'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#07070B] border border-slate-800 space-y-1">
              <div className="font-semibold text-white">Conector YouTube Live</div>
              <div className="text-slate-400">
                {connectors?.youtube.configured
                  ? 'Credencial YOUTUBE_API_KEY detectada'
                  : 'Não conectado — configure YOUTUBE_API_KEY no .env para chat YouTube'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DARKNESS VOICE (TEXT TO SPEECH) */}
      <div className="lg:col-span-5 space-y-6">
        <div className="p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">DARKNESS VOICE (TTS)</h2>
              <p className="text-xs text-slate-400">Leitura automática no painel e no overlay OBS</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={state.tts.enabled}
                onChange={(e) => updateTts({ enabled: e.target.checked })}
                className="accent-violet-500"
              />
              <span>{state.tts.enabled ? 'Ativado' : 'Desativado'}</span>
            </label>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Voz Disponível no Sistema</label>
            <select
              value={state.tts.voiceName}
              onChange={(e) => updateTts({ voiceName: e.target.value })}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
            >
              <option value="">Padrão Português (Automático)</option>
              {voices.map((v) => (
                <option key={`${v.name}-${v.lang}`} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Volume ({state.tts.volume}%)</label>
              <input
                type="range"
                min={0}
                max={100}
                value={state.tts.volume}
                onChange={(e) => updateTts({ volume: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Velocidade ({state.tts.rate.toFixed(1)}x)</label>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={state.tts.rate}
                onChange={(e) => updateTts({ rate: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Valor Mínimo de Doação para Leitura (R$)</label>
            <input
              type="number"
              min={0}
              value={state.tts.minDonationAmount}
              onChange={(e) => updateTts({ minDonationAmount: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm font-mono text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-slate-400">Ignorar Palavras na Leitura</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newIgnoredWord}
                onChange={(e) => setNewIgnoredWord(e.target.value)}
                placeholder="Ex: http, link..."
                className="flex-1 px-3 py-1.5 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newIgnoredWord.trim()) return;
                  updateTts({ ignoredWords: [...state.tts.ignoredWords, newIgnoredWord.trim()] });
                  setNewIgnoredWord('');
                }}
                className="px-3 py-1.5 bg-[#141724] border border-slate-800 rounded-lg text-xs text-white cursor-pointer"
              >
                Adicionar
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {state.tts.ignoredWords.map((w) => (
                <button
                  key={w}
                  onClick={() => updateTts({ ignoredWords: state.tts.ignoredWords.filter((item) => item !== w) })}
                  className="px-2 py-1 bg-[#07070B] border border-slate-800 rounded text-slate-300 hover:border-red-500 cursor-pointer"
                >
                  {w} ×
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <label className="block text-xs text-slate-400">Testar Voz ao Vivo</label>
            <textarea
              rows={2}
              value={ttsTestInput}
              onChange={(e) => setTtsTestInput(e.target.value)}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-xs text-white"
            />
            <button
              type="button"
              onClick={() => speakTest(ttsTestInput)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Testar Voz Agora</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
