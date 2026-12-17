import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Erro inesperado na aplicação.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07070B] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#0F111A] border border-slate-800 rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-semibold text-white">Algo interrompeu a sessão</h1>
            <p className="text-sm text-slate-400 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Recarregar DARKNESS LIVE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
