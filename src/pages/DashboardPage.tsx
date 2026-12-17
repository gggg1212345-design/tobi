import React, { useState } from 'react';
import {
  Bell,
  Download,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Music2,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { logoutUser, resendVerificationEmail } from '../lib/firebase';
import { OverviewPanel } from '../components/dashboard/OverviewPanel';
import { OverlaysPanel } from '../components/dashboard/OverlaysPanel';
import { AlertsLivePixPanel } from '../components/dashboard/AlertsLivePixPanel';
import { ChatVoicePanel } from '../components/dashboard/ChatVoicePanel';
import { MobileSyncPanel, MusicPanel } from '../components/dashboard/MusicMobilePanel';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

type SectionId = 'overview' | 'overlays' | 'alerts' | 'chat' | 'music' | 'mobile' | 'account';

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Painel Geral', icon: LayoutDashboard },
  { id: 'overlays', label: 'Overlays OBS', icon: Layers },
  { id: 'alerts', label: 'Alertas & LivePix', icon: Bell },
  { id: 'chat', label: 'Chat & Voice TTS', icon: MessageSquare },
  { id: 'music', label: 'Darkness Music', icon: Music2 },
  { id: 'mobile', label: 'Controle Celular', icon: Smartphone },
  { id: 'account', label: 'Perfil e Conta', icon: UserIcon },
];

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user, isVerified, state, session, wsConnected } = useStudio();
  const [section, setSection] = useState<SectionId>('overview');
  const [verificationSent, setVerificationSent] = useState(false);

  if (!user && !session) {
    return (
      <div className="min-h-screen bg-[#07070B] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-xl bg-[#0D0E14] border border-slate-800 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">Sessão necessária</h1>
          <p className="text-sm text-slate-400">
            Entre com sua conta para acessar o painel de transmissão do DARKNESS LIVE.
          </p>
          <button
            onClick={() => onNavigate('/auth')}
            className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Ir para Login
          </button>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutUser();
    onNavigate('/');
  };

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100 flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop) */}
      <aside className="w-full lg:w-64 bg-[#0B0C12] border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col shrink-0">
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
          <button
            onClick={() => onNavigate('/')}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
          >
            DARKNESS LIVE
          </button>
          <button
            onClick={() => onNavigate('/mobile')}
            className="lg:hidden px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg cursor-pointer"
          >
            Modo Mobile
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-[#141724]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-slate-800/80 space-y-2">
          <button
            onClick={() => onNavigate('/downloads')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-[#141724] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Apps Windows & Android</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-red-300 hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da Conta</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-slate-800/80 bg-[#07070B] flex items-center justify-between gap-4">
          <div className="text-sm text-slate-400 truncate">
            <span>DARKNESS LIVE</span>
            <span className="mx-2">/</span>
            <span className="text-white font-medium">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span
                className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}
                aria-hidden="true"
              />
              <span>{wsConnected ? 'Sincronizado' : 'Reconectando'}</span>
            </div>
            <button
              onClick={() => onNavigate('/mobile')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 rounded-lg text-xs text-slate-200 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-blue-400" />
              <span>Controle Mobile</span>
            </button>
            <img
              src={user?.photoURL || '/src/assets/images/streamer_crest_avatar_1797516918706.jpg'}
              alt={state?.displayName || 'Avatar do Streamer'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-slate-800"
            />
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {user && !isVerified && (
            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
              <span>
                Confirme seu e-mail ({user.email}) para ativar a sincronização permanente no banco de dados em nuvem.
              </span>
              <button
                onClick={async () => {
                  await resendVerificationEmail();
                  setVerificationSent(true);
                }}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-lg shrink-0 cursor-pointer"
              >
                {verificationSent ? 'Link reenviado!' : 'Reenviar verificação'}
              </button>
            </div>
          )}

          {!state ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-32 rounded-xl bg-[#0D0E14] border border-slate-800 animate-pulse" />
              <div className="h-32 rounded-xl bg-[#0D0E14] border border-slate-800 animate-pulse" />
              <div className="h-32 rounded-xl bg-[#0D0E14] border border-slate-800 animate-pulse" />
            </div>
          ) : (
            <>
              {section === 'overview' && <OverviewPanel onSelectSection={(s) => setSection(s as SectionId)} />}
              {section === 'overlays' && <OverlaysPanel />}
              {section === 'alerts' && <AlertsLivePixPanel />}
              {section === 'chat' && <ChatVoicePanel />}
              {section === 'music' && <MusicPanel />}
              {section === 'mobile' && <MobileSyncPanel onNavigate={onNavigate} />}
              {section === 'account' && (
                <div className="max-w-2xl p-6 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-5">
                  <div className="flex items-center gap-4">
                    <img
                      src={user?.photoURL || '/src/assets/images/streamer_crest_avatar_1797516918706.jpg'}
                      alt={state.displayName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover border border-slate-800"
                    />
                    <div>
                      <h2 className="text-lg font-bold text-white">{state.displayName}</h2>
                      <p className="text-xs text-slate-400">{user?.email || 'Sessão Pareada'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-lg bg-[#07070B] border border-slate-800">
                      <div className="text-slate-400">ID do Canal</div>
                      <div className="font-mono text-slate-200 mt-1 break-all">{session?.channelId}</div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#07070B] border border-slate-800">
                      <div className="text-slate-400">Status de Sincronização</div>
                      <div className="text-slate-200 mt-1">
                        {isVerified ? 'Nuvem (Firestore) + WebSocket ativos' : 'WebSocket em tempo real ativo'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={() => onNavigate('/downloads')}
                      className="px-4 py-2 bg-[#141724] hover:bg-[#1B1F30] border border-slate-800 text-xs font-medium text-white rounded-lg cursor-pointer"
                    >
                      Baixar App Windows / Android
                    </button>
                    <button
                      onClick={handleLogout}
                      className="px-4 py-2 bg-red-950/60 hover:bg-red-900/60 border border-red-800 text-xs font-medium text-red-200 rounded-lg cursor-pointer"
                    >
                      Encerrar Sessão (Logout)
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
