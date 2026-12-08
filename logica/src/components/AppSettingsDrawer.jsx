import React, { useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Cloud,
  RefreshCw,
  Database,
  Smartphone,
  ArrowLeft,
  Wrench,
  Wifi,
  WifiOff,
  Type,
  ChevronRight,
  SlidersHorizontal,
  Globe,
  Sun,
  Moon,
} from 'lucide-react';

const TEXT_SCALE_ITEMS = [
  { id: 'compact', short: 'A-', label: 'Chica' },
  { id: 'normal', short: 'A', label: 'Normal' },
  { id: 'large', short: 'A+', label: 'Grande' },
  { id: 'xlarge', short: 'A++', label: 'Extra' },
];

export default function AppSettingsDrawer({
  isOpen,
  onClose,
  textScale,
  onSelectTextScale,
  themeMode = 'dark',
  onSelectThemeMode,
  voiceEnabled,
  onToggleVoice,
  isOnline,
  isCloudSyncing,
  onInstantCloudSync,
  dbStats,
  cloudSyncStatus,
  onOpenAdminModal,
  missingDemandedCount = 0,
  onViewMissingDemanded,
  isStandalone,
  onOpenInstallModal,
  onRepairCache,
}) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unsyncedCount = cloudSyncStatus?.unsyncedCount || 0;
  const pendingCount = dbStats?.pendingCount || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes de la aplicación"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm h-full drawer-surface border-l border-emerald-500/30 shadow-2xl flex flex-col animate-drawer-in safe-drawer-pad overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera de Ajustes */}
        <div className="px-4 pb-3.5 border-b border-emerald-500/20 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-[#3FD86A] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-white text-base leading-tight truncate">
                Ajustes y Nube
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs font-mono">
                {isOnline ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                    <Wifi className="w-3 h-3" /> En línea
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                    <WifiOff className="w-3 h-3" /> Offline
                  </span>
                )}
                <span className="text-emerald-200/50">·</span>
                <span className="text-emerald-200/80">
                  {(dbStats?.totalOfflineCount || 0).toLocaleString()} chips
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="touch-target p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Organizado (Cero enlaces duplicados con la barra de pestañas) */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* 1. TEMA VISUAL (MODO OSCURO / MODO CLARO ALTO CONTRASTE) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300/85 flex items-center gap-1.5">
                {themeMode === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>Apariencia</span>
              </h2>
              <span className="text-xs font-mono text-emerald-200/75">
                {themeMode === 'light' ? 'Claro (Día)' : 'Oscuro'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl pro-inset">
              <button
                type="button"
                onClick={() => onSelectThemeMode?.('dark')}
                aria-pressed={themeMode === 'dark'}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                  themeMode === 'dark'
                    ? 'bg-[#3FD86A] text-black shadow'
                    : 'text-emerald-100/80 hover:bg-white/5'
                }`}
              >
                <Moon className="w-4 h-4 shrink-0" />
                <span>Oscuro</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectThemeMode?.('light')}
                aria-pressed={themeMode === 'light'}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                  themeMode === 'light'
                    ? 'bg-[#3FD86A] text-black shadow'
                    : 'text-emerald-100/80 hover:bg-white/5'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0" />
                <span>Claro (Luz)</span>
              </button>
            </div>
            <p className="text-xs text-emerald-200/65 px-1 leading-relaxed">
              Usa <strong>Claro</strong> en mostradores con mucha luz o sol directo.
            </p>
          </section>

          {/* 2. TAMAÑO DE LETRA */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300/85 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                <span>Tamaño de letra</span>
              </h2>
              <span className="text-xs font-mono text-emerald-200/75">
                {TEXT_SCALE_ITEMS.find((i) => i.id === textScale)?.label || 'Normal'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl pro-inset">
              {TEXT_SCALE_ITEMS.map((opt) => {
                const active = textScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTextScale(opt.id)}
                    aria-pressed={active}
                    className={`py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition ${
                      active
                        ? 'bg-[#3FD86A] text-black shadow'
                        : 'text-emerald-100/80 hover:bg-white/5'
                    }`}
                  >
                    <span className="font-mono font-black text-sm leading-none">{opt.short}</span>
                    <span className="text-[11px] font-bold leading-none">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-emerald-200/65 px-1 leading-relaxed">
              Las tarjetas se acomodan automáticamente para que nada se corte en Android ni iPhone.
            </p>
          </section>

          {/* 2. AUDIO Y VOZ */}
          <section className="space-y-2">
            <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300/85 px-1">
              Audio al escanear
            </h2>
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={voiceEnabled}
              className="w-full px-3.5 py-3 rounded-2xl pro-inset hover:border-emerald-400/45 flex items-center justify-between gap-3 text-left transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    voiceEnabled
                      ? 'bg-emerald-500/20 text-[#3FD86A] border border-emerald-400/40'
                      : 'bg-white/5 text-gray-400 border border-white/10'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white">Voz y sonido</div>
                  <div className="text-xs text-emerald-200/70">
                    {voiceEnabled ? 'Dicta GB y tipo al detectar chip' : 'Silenciado'}
                  </div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-mono font-black text-xs shrink-0 ${
                  voiceEnabled ? 'bg-[#3FD86A] text-black' : 'bg-white/10 text-gray-300'
                }`}
              >
                {voiceEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </section>

          {/* 3. BASE DE DATOS Y NUBE */}
          <section className="space-y-2">
            <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300/85 px-1">
              Base de Datos y Nube
            </h2>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminModal();
                }}
                className="w-full px-3.5 py-3 rounded-2xl bg-[#3FD86A] hover:bg-emerald-300 text-black flex items-center justify-between gap-3 text-left font-black transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Database className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm leading-tight">Agregar o Editar Chip (+Chip)</div>
                    <div className="text-xs font-semibold text-black/75 mt-0.5">
                      Sugerir chips o entrar con NIP Admin
                    </div>
                  </div>
                </div>
                {pendingCount + unsyncedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-black text-amber-300 font-mono font-black text-xs shrink-0">
                    {pendingCount + unsyncedCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={isCloudSyncing}
                onClick={onInstantCloudSync}
                className="w-full px-3.5 py-3 rounded-2xl pro-inset hover:border-emerald-400/50 disabled:opacity-60 flex items-center justify-between gap-3 text-left transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                    {isCloudSyncing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Cloud className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white">
                      {isCloudSyncing
                        ? 'Sincronizando nube...'
                        : unsyncedCount > 0
                          ? `Subir ${unsyncedCount} cambio(s)`
                          : 'Sincronizar Base Global'}
                    </div>
                    <div className="text-xs text-emerald-200/70">
                      {dbStats?.customCount > 0
                        ? `${dbStats.customCount} chips personalizados activos`
                        : 'Base offline lista en tu equipo'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-300/60 shrink-0" />
              </button>

              {missingDemandedCount > 0 && onViewMissingDemanded && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewMissingDemanded();
                  }}
                  className="w-full px-3.5 py-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 flex items-center justify-between gap-3 text-left transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white">
                        Buscados sin registrar ({missingDemandedCount})
                      </div>
                      <div className="text-xs text-amber-200/80">
                        Ver qué códigos piden otros equipos para agregarlos
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
                </button>
              )}
            </div>
          </section>

          {/* 4. APLICACIÓN Y SOPORTE */}
          <section className="space-y-2 pb-2">
            <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-300/85 px-1">
              Aplicación y Soporte
            </h2>
            <div className="space-y-1.5">
              {!isStandalone && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInstallModal();
                  }}
                  className="w-full px-3.5 py-3 rounded-2xl pro-inset hover:border-emerald-400/45 flex items-center justify-between gap-3 text-left transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Smartphone className="w-4 h-4 text-[#3FD86A] shrink-0" />
                    <span className="font-bold text-sm text-white">
                      Instalar en Android / iPhone / PC
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-300/60 shrink-0" />
                </button>
              )}

              <a
                href="../index.html#app-logica"
                className="w-full px-3.5 py-3 rounded-2xl pro-inset hover:border-emerald-400/45 flex items-center justify-between gap-3 text-left transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ArrowLeft className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="font-bold text-sm text-emerald-100">
                    Ir a ecologicagarcia.com
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-300/60 shrink-0" />
              </a>

              <button
                type="button"
                onClick={onRepairCache}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 flex items-center justify-between gap-3 text-left transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Wrench className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="font-semibold text-xs text-emerald-100/80">
                    Actualizar / Limpiar caché visual
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
