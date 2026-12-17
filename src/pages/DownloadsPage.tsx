import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, Laptop, Smartphone, Terminal } from 'lucide-react';

interface DownloadsPageProps {
  onNavigate: (path: string) => void;
}

interface DownloadStatus {
  android: {
    available: boolean;
    fileName: string;
    downloadUrl: string | null;
    sizeBytes: number | null;
  };
  windows: {
    available: boolean;
    fileName: string;
    downloadUrl: string | null;
    sizeBytes: number | null;
  };
}

export function DownloadsPage({ onNavigate }: DownloadsPageProps) {
  const [status, setStatus] = useState<DownloadStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/downloads/status')
      .then((r) => r.json())
      .then((data) => setStatus(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const formatBytes = (bytes: number | null) => {
    if (!bytes) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-[#07070B] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#07070B]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => onNavigate('/')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            DARKNESS LIVE
          </button>
          <div className="flex items-center gap-4">
            <button
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
            <button
              onClick={() => onNavigate('/auth')}
              className="px-4 py-2 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Abrir Painel
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-14 space-y-12">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Downloads Oficiais</h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Baixe o aplicativo nativo para Windows (Electron) ou Android (Capacitor). Os instaladores ficam disponíveis para download direto assim que os pacotes compilados estiverem presentes em <code className="font-mono text-slate-300">public/releases/</code>.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 rounded-xl bg-[#0D0E14] border border-slate-800 animate-pulse" />
            <div className="h-64 rounded-xl bg-[#0D0E14] border border-slate-800 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Windows Card */}
            <div className="p-6 rounded-xl bg-[#0D0E14] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-lg bg-[#141724] border border-slate-800 flex items-center justify-center text-blue-400">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {status?.windows.available ? `Pronto · ${formatBytes(status.windows.sizeBytes)}` : 'Aguardando compilação'}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-white">DARKNESS LIVE para Windows</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Aplicativo desktop dedicado em janela própria com acesso rápido aos overlays, bandeja do sistema e sincronização com Android.
                  </p>
                </div>

                <div className="bg-[#07070B] border border-slate-800/80 rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <Terminal className="w-3.5 h-3.5 text-violet-400" />
                    <span>Script de compilação Windows (.exe)</span>
                  </div>
                  <code className="block text-xs font-mono text-slate-400 break-all">
                    powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1
                  </code>
                </div>
              </div>

              {status?.windows.available && status.windows.downloadUrl ? (
                <a
                  href={status.windows.downloadUrl}
                  download={status.windows.fileName}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Instalador Windows (.exe)</span>
                </a>
              ) : (
                <div className="space-y-2">
                  <button
                    disabled
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800/60 text-slate-400 text-sm font-medium rounded-lg cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>EXE ainda não compilado neste ambiente</span>
                  </button>
                  <p className="text-xs text-slate-500">
                    Execute o script acima em uma máquina Windows com Node.js para gerar <span className="font-mono">darkness-live-windows-setup.exe</span>.
                  </p>
                </div>
              )}
            </div>

            {/* Android Card */}
            <div className="p-6 rounded-xl bg-[#0D0E14] border border-slate-800 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-lg bg-[#141724] border border-slate-800 flex items-center justify-center text-violet-400">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {status?.android.available ? `Pronto · ${formatBytes(status.android.sizeBytes)}` : 'Aguardando compilação'}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-white">DARKNESS LIVE para Android</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Projeto configurado com Capacitor para gerar APK instalável e controlar sua live remotamente pelo celular.
                  </p>
                </div>

                <div className="bg-[#07070B] border border-slate-800/80 rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <Terminal className="w-3.5 h-3.5 text-blue-400" />
                    <span>Script de compilação Android (.apk)</span>
                  </div>
                  <code className="block text-xs font-mono text-slate-400 break-all">
                    bash scripts/build-android.sh
                  </code>
                </div>
              </div>

              {status?.android.available && status.android.downloadUrl ? (
                <a
                  href={status.android.downloadUrl}
                  download={status.android.fileName}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Aplicativo Android (.apk)</span>
                </a>
              ) : (
                <div className="space-y-2">
                  <button
                    disabled
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800/60 text-slate-400 text-sm font-medium rounded-lg cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>APK ainda não compilado neste ambiente</span>
                  </button>
                  <p className="text-xs text-slate-500">
                    Você também pode usar o <button onClick={() => onNavigate('/mobile')} className="text-blue-400 hover:underline cursor-pointer">Controle Mobile Web</button> imediatamente no navegador do celular.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="p-6 rounded-xl bg-[#0D0E14] border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Como publicar os binários compilados</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Após compilar localmente com o Android Studio / Gradle ou Electron Builder, coloque os arquivos gerados dentro de <code className="font-mono text-slate-200">public/releases/darkness-live-android.apk</code> e <code className="font-mono text-slate-200">public/releases/darkness-live-windows-setup.exe</code>. Esta página detecta automaticamente os arquivos e habilita o download direto.
          </p>
        </div>
      </main>
    </div>
  );
}
