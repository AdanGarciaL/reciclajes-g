import React from 'react';
import { RefreshCw, AlertTriangle, Wrench, ChevronDown } from 'lucide-react';
import { DEFAULT_LANG, LANG_STORAGE_KEY, translate } from '../i18n/translations';

function getSavedLangSafe() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) || DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, showDetails: false, isRepairing: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Detector IC] Error capturado por ErrorBoundary:', error, errorInfo);
  }

  handleSimpleReload = () => {
    this.setState({ hasError: false, error: null });
    try {
      window.location.reload();
    } catch {
      window.location.href = window.location.pathname;
    }
  };

  handleRepairCacheAndReload = async () => {
    this.setState({ isRepairing: true });
    try {
      // Limpia solo preferencias de UI y caché de archivos; conserva chips y lotes del usuario
      try {
        localStorage.removeItem('eco_text_scale_v1');
        localStorage.removeItem('eco_hud_mode_v1');
      } catch {
        // ignore
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.allSettled(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(regs.map((r) => r.unregister()));
      }
    } catch (err) {
      console.warn('Error reparando caché:', err);
    } finally {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      const lang = getSavedLangSafe();
      const errMsg = this.state.error?.message || String(this.state.error || 'Unknown error');
      return (
        <div className="min-h-dvh bg-[#030906] text-white flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-[#081910] border border-emerald-500/35 p-5 sm:p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/35 text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-white">{translate(lang, 'errRecoveryTitle')}</h2>
              <p className="text-sm text-emerald-100/80 leading-relaxed">
                {translate(lang, 'errRecoveryDesc')}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={this.handleSimpleReload}
                className="w-full py-3 rounded-2xl bg-[#3FD86A] hover:bg-emerald-300 text-black font-black text-sm flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{translate(lang, 'errReloadApp')}</span>
              </button>

              <button
                type="button"
                disabled={this.state.isRepairing}
                onClick={this.handleRepairCacheAndReload}
                className="w-full py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-emerald-500/25 text-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>
                  {this.state.isRepairing
                    ? translate(lang, 'errRepairing')
                    : translate(lang, 'errRepairCache')}
                </span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 text-left">
              <button
                type="button"
                onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
                className="w-full flex items-center justify-between text-xs font-mono text-emerald-300/75 hover:text-emerald-200"
              >
                <span>{translate(lang, 'errTechDetail')}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${this.state.showDetails ? 'rotate-180' : ''}`}
                />
              </button>
              {this.state.showDetails && (
                <pre className="mt-2 p-2.5 rounded-xl bg-black/60 border border-white/10 text-[11px] font-mono text-rose-300 overflow-x-auto whitespace-pre-wrap break-words max-h-36">
                  {errMsg}
                </pre>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
