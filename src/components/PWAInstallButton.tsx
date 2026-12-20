import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'login';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'login'
      ? 'mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-[#34D399] transition-colors hover:bg-emerald-900/60 cursor-pointer'
      : 'inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/70 px-2.5 py-2 text-xs font-medium text-[#34D399] transition-colors hover:bg-emerald-900/80 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        aria-label="Instalar Cuentas Claras"
        title="Instalar en este dispositivo"
        className={buttonClass}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className={variant === 'login' ? '' : 'hidden xl:inline'}>Instalar App</span>
        {variant === 'header' && <span className="xl:hidden">Instalar</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Instalar en iPhone o iPad"
          title="Instalar en iPhone o iPad"
          className={buttonClass}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className={variant === 'login' ? '' : 'hidden xl:inline'}>Instalar App</span>
          {variant === 'header' && <span className="xl:hidden">Instalar</span>}
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="Ícono de Cuentas Claras"
                    className="h-11 w-11 rounded-xl shadow-sm"
                  />
                  <div>
                    <h3 id="ios-install-title" className="font-display text-base font-bold text-[#0F172A]">
                      Instalar Cuentas Claras
                    </h3>
                    <p className="text-xs text-slate-500">En iPhone o iPad (Safari)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                    1
                  </span>
                  <span className="leading-snug">
                    Toca el botón{' '}
                    <strong className="inline-flex items-center gap-1 text-[#0F172A]">
                      Compartir <Share className="inline h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    </strong>{' '}
                    en la barra de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                    2
                  </span>
                  <span className="leading-snug">
                    Desliza hacia abajo y elige{' '}
                    <strong className="inline-flex items-center gap-1 text-[#0F172A]">
                      Agregar a pantalla de inicio{' '}
                      <PlusSquare className="inline h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                    3
                  </span>
                  <span className="leading-snug">
                    Confirma pulsando <strong>Agregar</strong> en la esquina superior derecha.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-[#0F172A] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
