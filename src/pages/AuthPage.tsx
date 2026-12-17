import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Mail, Smartphone, UserPlus } from 'lucide-react';
import {
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import { useStudio } from '../context/StudioContext';

interface AuthPageProps {
  onNavigate: (path: string) => void;
}

type AuthTab = 'login' | 'register' | 'reset' | 'mobile-pair';

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { pairMobileWithCode } = useStudio();
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pairCode, setPairCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'O provedor E-mail/Senha precisa ser ativado no Firebase Console (Authentication -> Sign-in method) ou use Entrar com Google abaixo.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'E-mail ou senha incorretos.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Este e-mail já está cadastrado.';
    }
    if (code === 'auth/weak-password') {
      return 'A senha deve ter pelo menos 6 caracteres.';
    }
    return err instanceof Error ? err.message : 'Erro ao autenticar.';
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onNavigate('/dashboard');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (tab === 'login') {
        await signInWithEmail(email, password);
        onNavigate('/dashboard');
      } else if (tab === 'register') {
        await signUpWithEmail(email, password, displayName);
        setInfo('Conta criada! Enviamos um link de verificação para seu e-mail.');
        onNavigate('/dashboard');
      } else if (tab === 'reset') {
        await resetPassword(email);
        setInfo('Link de recuperação de senha enviado para seu e-mail.');
      } else if (tab === 'mobile-pair') {
        const res = await pairMobileWithCode(pairCode.trim().toUpperCase());
        if (!res.ok) {
          setError(res.error || 'Código inválido.');
        } else {
          onNavigate('/mobile');
        }
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 px-6 h-16 flex items-center justify-between">
        <button
          onClick={() => onNavigate('/')}
          className="text-lg font-bold tracking-tight text-white cursor-pointer"
        >
          DARKNESS LIVE
        </button>
        <button
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Início</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#0D0E14] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-white">Acessar DARKNESS LIVE</h1>
            <p className="text-sm text-slate-400">
              Mesma conta sincronizada entre PC, navegador, Android e OBS Studio.
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 bg-[#07070B] border border-slate-800/80 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => { setTab('login'); setError(null); setInfo(null); }}
              className={`py-2 rounded-md font-medium transition-colors cursor-pointer ${tab === 'login' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => { setTab('register'); setError(null); setInfo(null); }}
              className={`py-2 rounded-md font-medium transition-colors cursor-pointer ${tab === 'register' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Cadastro
            </button>
            <button
              type="button"
              onClick={() => { setTab('reset'); setError(null); setInfo(null); }}
              className={`py-2 rounded-md font-medium transition-colors cursor-pointer ${tab === 'reset' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Recuperar
            </button>
            <button
              type="button"
              onClick={() => { setTab('mobile-pair'); setError(null); setInfo(null); }}
              className={`py-2 rounded-md font-medium transition-colors cursor-pointer ${tab === 'mobile-pair' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Celular
            </button>
          </div>

          {tab !== 'mobile-pair' && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                <span>Continuar com Google</span>
              </button>

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-slate-800" />
                <span className="px-3 text-xs text-slate-500">ou use seu e-mail</span>
                <div className="flex-grow border-t border-slate-800" />
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-300">
              {error}
            </div>
          )}

          {info && (
            <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800/70 text-xs text-emerald-300">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Nome do Canal / Streamer</label>
                <div className="relative">
                  <UserPlus className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex: DarknessGamer"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>
            )}

            {tab === 'mobile-pair' ? (
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-300">Código de Pareamento (6 dígitos)</label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={pairCode}
                    onChange={(e) => setPairCode(e.target.value.toUpperCase())}
                    placeholder="Ex: A7K9P2"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm font-mono tracking-widest text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Encontre o código de pareamento na aba “Celular” do painel aberto no computador.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">E-mail</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@exemplo.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                {tab !== 'reset' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Senha</label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2.5 bg-[#07070B] border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Processando...'
                : tab === 'login'
                ? 'Entrar com E-mail'
                : tab === 'register'
                ? 'Criar Conta'
                : tab === 'reset'
                ? 'Enviar Link de Recuperação'
                : 'Parear Celular Agora'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
