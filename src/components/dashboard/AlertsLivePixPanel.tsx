import React, { useEffect, useState } from 'react';
import { Bell, Check, Copy, Eye, KeyRound, Play, SkipForward } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import type { AlertRule, OverlayAnimation, SoundPreset } from '../../types/studio';

export function AlertsLivePixPanel() {
  const { state, session, updateAlertRules, triggerAlert, skipAlert, copyToClipboard } = useStudio();
  const [selectedRuleId, setSelectedRuleId] = useState<string>('rule-donation');
  const [testUser, setTestUser] = useState('ApoiadorTeste');
  const [testAmount, setTestAmount] = useState(25);
  const [testMessage, setTestMessage] = useState('Salve! Ótima transmissão na DARKNESS LIVE!');
  const [integrationStatus, setIntegrationStatus] = useState<{
    livepix: { oauthConfigured: boolean; webhookSecretConfigured: boolean };
  } | null>(null);
  const [webhookDetails, setWebhookDetails] = useState<{
    webhookPath: string;
    headerName: string;
    webhookSecret: string;
  } | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d) => setIntegrationStatus(d))
      .catch(() => {});
  }, []);

  if (!state || !session) return null;

  const activeRule = state.alertRules.find((r) => r.id === selectedRuleId) || state.alertRules[0];

  const patchRule = (id: string, patch: Partial<AlertRule>) => {
    const updated = state.alertRules.map((r) => (r.id === id ? { ...r, ...patch } : r));
    updateAlertRules(updated);
  };

  const revealWebhookSecret = async () => {
    const res = await fetch('/api/integrations/livepix/webhook-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId: session.channelId, overlayKey: session.overlayKey }),
    });
    if (res.ok) {
      setWebhookDetails(await res.json());
    }
  };

  const fullWebhookUrl = `${window.location.origin}${session.webhookUrl}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LivePix.gg Official Connection Panel */}
        <div className="lg:col-span-6 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">Integração LivePix.gg</h2>
              <p className="text-xs text-slate-400">
                Receba notificações reais de doações via Webhook oficial do LivePix.gg
              </p>
            </div>
            <span className="text-xs font-mono text-blue-400">
              {integrationStatus?.livepix.oauthConfigured ? 'API Configurada' : 'Webhook Pronto'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-[#07070B] border border-slate-800 space-y-1.5">
              <div className="text-slate-400">URL do Webhook para cadastrar no LivePix.gg:</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 font-mono text-blue-400 truncate">{fullWebhookUrl}</code>
                <button
                  onClick={async () => {
                    const ok = await copyToClipboard(fullWebhookUrl);
                    if (ok) {
                      setCopiedWebhook(true);
                      setTimeout(() => setCopiedWebhook(false), 2000);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-violet-600 hover:bg-violet-500 text-white rounded cursor-pointer"
                >
                  {copiedWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedWebhook ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#07070B] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Chave Secreta do Webhook (Header <code className="text-slate-200">X-LivePix-Secret</code>):</span>
                <button
                  onClick={revealWebhookSecret}
                  className="inline-flex items-center gap-1 text-violet-400 hover:underline cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Revelar chave</span>
                </button>
              </div>
              <div className="font-mono text-slate-200 break-all">
                {webhookDetails ? webhookDetails.webhookSecret : session.webhookSecretPreview}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#11131D] border border-slate-800/80 text-slate-300 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-white">
                <KeyRound className="w-3.5 h-3.5 text-violet-400" />
                <span>Como conectar sua conta LivePix.gg</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                1. No painel do LivePix.gg, acesse Configurações de Integrações / Webhooks e cadastre a URL acima com o header <code className="text-slate-200">X-LivePix-Secret</code>.
                <br />
                2. Para OAuth oficial no servidor, configure <code className="text-slate-200">LIVEPIX_CLIENT_ID</code>, <code className="text-slate-200">LIVEPIX_CLIENT_SECRET</code> e <code className="text-slate-200">LIVEPIX_WEBHOOK_SECRET</code> nas variáveis de ambiente do servidor (<code className="text-slate-200">.env</code>).
              </p>
            </div>
          </div>
        </div>

        {/* Test Alert Panel (Local OBS Verification) */}
        <div className="lg:col-span-6 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">Testar Alerta no OBS</h2>
              <p className="text-xs text-slate-400">
                Dispara um alerta de teste local para validar som, animação e TTS (não processa pagamento real)
              </p>
            </div>
            {state.activeAlert && (
              <button
                onClick={skipAlert}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-white rounded-lg cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Pular Atual</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nome de Teste</label>
              <input
                type="text"
                value={testUser}
                onChange={(e) => setTestUser(e.target.value)}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Valor Teste (R$)</label>
              <input
                type="number"
                min={1}
                value={testAmount}
                onChange={(e) => setTestAmount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Mensagem de Teste</label>
            <input
              type="text"
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() =>
                triggerAlert({
                  alertType: activeRule.type,
                  user: testUser,
                  amount: activeRule.type === 'donation' ? testAmount : undefined,
                  message: testMessage,
                  soundPreset: activeRule.soundPreset,
                  animation: activeRule.animation,
                  durationMs: activeRule.durationMs,
                  volume: activeRule.volume,
                  imageUrl: activeRule.imageUrl,
                  isDonationTest: activeRule.type === 'donation',
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Disparar Teste ({activeRule.title})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Alert Rules Editor & Donation History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
            {state.alertRules.map((rule) => (
              <button
                key={rule.id}
                onClick={() => setSelectedRuleId(rule.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  activeRule.id === rule.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#141724] text-slate-400 hover:text-white'
                }`}
              >
                {rule.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Título do Alerta</label>
              <input
                type="text"
                value={activeRule.title}
                onChange={(e) => patchRule(activeRule.id, { title: e.target.value })}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Som do Alerta</label>
              <select
                value={activeRule.soundPreset}
                onChange={(e) => patchRule(activeRule.id, { soundPreset: e.target.value as SoundPreset })}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
              >
                <option value="fanfare">Cyber Fanfare</option>
                <option value="chime">Chime Cristal</option>
                <option value="pulse">Pulse Neon</option>
                <option value="victory">Arcade Victory</option>
                <option value="subdrop">Sub Bass Drop</option>
                <option value="ping">Notification Ping</option>
                <option value="custom">Áudio Personalizado (URL)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Texto Personalizado (use {'{user}'}, {'{amount}'}, {'{message}'})
            </label>
            <input
              type="text"
              value={activeRule.messageTemplate}
              onChange={(e) => patchRule(activeRule.id, { messageTemplate: e.target.value })}
              className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Imagem ou GIF (URL opcional)</label>
              <input
                type="url"
                value={activeRule.imageUrl || ''}
                onChange={(e) => patchRule(activeRule.id, { imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Animação</label>
              <select
                value={activeRule.animation}
                onChange={(e) => patchRule(activeRule.id, { animation: e.target.value as OverlayAnimation })}
                className="w-full px-3 py-2 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white"
              >
                <option value="scale">Scale Pop</option>
                <option value="slide">Slide</option>
                <option value="fade">Fade</option>
                <option value="neon-pulse">Neon Pulse</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Duração ({(activeRule.durationMs / 1000).toFixed(1)}s)
              </label>
              <input
                type="range"
                min={2000}
                max={15000}
                step={500}
                value={activeRule.durationMs}
                onChange={(e) => patchRule(activeRule.id, { durationMs: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Volume ({activeRule.volume}%)</label>
              <input
                type="range"
                min={0}
                max={100}
                value={activeRule.volume}
                onChange={(e) => patchRule(activeRule.id, { volume: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Donation History */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-[#0D0E14] border border-slate-800 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <h3 className="text-sm font-semibold text-white">Histórico de Doações</h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">{state.donations.length} registros</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-80 space-y-2.5">
            {state.donations.map((don) => (
              <div key={don.id} className="p-3 rounded-lg bg-[#07070B] border border-slate-800/80 space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-white">{don.donorName}</span>
                  <span className="font-mono font-semibold text-violet-400 tabular-nums">
                    R$ {don.amount.toFixed(2)}
                  </span>
                </div>
                {don.message && <p className="text-xs text-slate-300">{don.message}</p>}
                <div className="text-[11px] text-slate-500 flex items-center gap-2">
                  <span>{don.source === 'livepix' ? 'LivePix.gg' : 'Teste Local'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(don.createdAt).toLocaleTimeString('pt-BR')}</span>
                </div>
              </div>
            ))}
            {state.donations.length === 0 && (
              <div className="text-xs text-slate-500 py-10 text-center flex flex-col items-center gap-2">
                <Bell className="w-5 h-5 text-slate-600" />
                <span>Nenhuma doação registrada ainda.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
