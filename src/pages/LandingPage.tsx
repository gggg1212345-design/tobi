import React from 'react';
import { ArrowRight, Layers, Mic, Music2, Radio, ShieldCheck, Smartphone, Tv, Volume2 } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, session } = useStudio();
  const isAuthenticated = Boolean(user || session);

  const capabilities = [
    {
      num: '01',
      title: 'Overlays OBS em Tempo Real',
      desc: 'Browser Sources dedicadas para alertas, chat, doações, música, metas e eventos com personalização visual instantânea.',
      icon: Layers,
    },
    {
      num: '02',
      title: 'Alertas e LivePix.gg',
      desc: 'Receptor oficial de webhooks LivePix com fila de alertas, sintetizador de áudio integrado, animações e histórico.',
      icon: Radio,
    },
    {
      num: '03',
      title: 'Chat, Voice TTS e Music',
      desc: 'Moderação completa, filtro de palavras, leitura por voz configurável e fila de pedidos musicais com limite por espectador.',
      icon: Music2,
    },
    {
      num: '04',
      title: 'Controle Remoto Mobile',
      desc: 'Sincronize seu celular Android ou navegador móvel por conta ou código de pareamento e controle áudio, cenas e alertas.',
      icon: Smartphone,
    },
  ];

  const overlayEndpoints = [
    { path: '/overlay/alerts', label: 'Alertas & TTS', desc: 'Doações LivePix, seguidores, inscrições e áudio em tempo real' },
    { path: '/overlay/chat', label: 'Chat ao Vivo', desc: 'Mensagens moderadas com transparência e tipografia ajustável' },
    { path: '/overlay/donations', label: 'Lista de Doações', desc: 'Histórico recente de apoios recebidos no canal' },
    { path: '/overlay/music', label: 'Música Atual', desc: 'Exibição da faixa em reprodução e quem solicitou' },
    { path: '/overlay/goal', label: 'Barra de Meta', desc: 'Progresso visual da meta financeira ou de comunidade' },
    { path: '/overlay/events', label: 'Feed de Eventos', desc: 'Linha do tempo das últimas interações da transmissão' },
  ];

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#07070B]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => onNavigate('/')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DARKNESS LIVE
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a href="#recursos" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Recursos
            </a>
            <a href="#overlays" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Overlays OBS
            </a>
            <button
              onClick={() => onNavigate('/downloads')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Downloads
            </button>
            <button
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/auth')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Painel
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/auth')}
              className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Abrir Painel' : 'Entrar'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Windows</span>
                <span aria-hidden="true">·</span>
                <span>Android</span>
                <span aria-hidden="true">·</span>
                <span>OBS Studio</span>
                <span aria-hidden="true">·</span>
                <span>LivePix.gg</span>
              </div>

              <h1
                className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Controle total da sua transmissão em qualquer tela
              </h1>

              <p className="text-base text-slate-400 leading-relaxed max-w-xl">
                Centralize alertas LivePix, chat moderado, leitura por voz, pedidos de música e
                mixagem de áudio em um painel único sincronizado por WebSocket com o OBS Studio e seu celular.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/auth')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Ir para o Painel' : 'Começar Gratuitamente'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('/downloads')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#11131D] hover:bg-[#171A27] border border-slate-800 text-slate-200 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Apps Windows & Android</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-800 bg-[#0D0E14]">
                <img
                  src="/src/assets/images/hero_studio_console_1797516918932.jpg"
                  alt="Estúdio de transmissão DARKNESS LIVE com controle de áudio e monitores OBS"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07070B]/85 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-xs text-slate-300">
                  <span>Sincronização WebSocket em tempo real</span>
                  <span className="font-mono text-blue-400">OBS · Android · Windows</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column summary strip below hero */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-12 pt-8 border-t border-slate-800/80">
            <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800/80">
              <div className="text-xs text-slate-400">Fontes de Navegador</div>
              <div className="text-xl font-semibold font-mono text-white mt-1 tabular-nums">6 Widgets OBS</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800/80">
              <div className="text-xs text-slate-400">Integração Financeira</div>
              <div className="text-xl font-semibold font-mono text-white mt-1">LivePix.gg</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800/80">
              <div className="text-xs text-slate-400">Leitura de Mensagens</div>
              <div className="text-xl font-semibold font-mono text-white mt-1">Web Speech TTS</div>
            </div>
            <div className="p-4 rounded-xl bg-[#0D0E14] border border-slate-800/80">
              <div className="text-xs text-slate-400">Multiplataforma</div>
              <div className="text-xl font-semibold font-mono text-white mt-1">Web · APK · EXE</div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="recursos" className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-800/60">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white" style={{ textWrap: 'balance' }}>
              Arquitetura pensada para quem transmite ao vivo
            </h2>
            <p className="text-sm text-slate-400 mt-3">
              Cada módulo opera em tempo real entre o computador de transmissão, o celular na mesa e as cenas do OBS Studio.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.num}
                  className="p-6 rounded-xl bg-[#0D0E14] border border-slate-800/90 flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-mono text-blue-400">{cap.num}.</span>
                      <h3 className="text-lg font-semibold text-white mt-1">{cap.title}</h3>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#141724] border border-slate-800 flex items-center justify-center text-violet-400 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* OBS Browser Sources */}
        <section id="overlays" className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-800/60">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Integração nativa com OBS Studio
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Cada ferramenta gera uma URL individual com chave de canal exclusiva. Basta colar como Browser Source no OBS com fundo transparente e ajustar cores, fontes, posição e transparência ao vivo.
              </p>
              <div className="pt-2 space-y-3 text-sm text-slate-300">
                <div className="flex items-center gap-3">
                  <Tv className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>Renderização transparente sem bordas para cenas 1080p</span>
                </div>
                <div className="flex items-center gap-3">
                  <Volume2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Áudio de alertas e leitura TTS direto na fonte do OBS</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mic className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>Controle de ativação de widgets pelo painel ou celular</span>
                </div>
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Acesso somente leitura protegido por chave de overlay</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#0D0E14] border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Rotas de Browser Source</span>
                <span className="text-xs font-mono text-slate-500">WebSocket Sync</span>
              </div>
              <div className="divide-y divide-slate-800/70">
                {overlayEndpoints.map((item) => (
                  <div key={item.path} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-white">{item.label}</div>
                      <div className="text-xs text-slate-400">{item.desc}</div>
                    </div>
                    <code className="text-xs font-mono text-blue-400 bg-[#07070B] px-2.5 py-1 rounded border border-slate-800 shrink-0">
                      {item.path}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>DARKNESS LIVE — Plataforma de Gerenciamento de Transmissões</span>
          <div className="flex items-center gap-6">
            <button onClick={() => onNavigate('/downloads')} className="hover:text-slate-300 transition-colors cursor-pointer">
              Downloads
            </button>
            <button onClick={() => onNavigate('/auth')} className="hover:text-slate-300 transition-colors cursor-pointer">
              Acessar Conta
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
