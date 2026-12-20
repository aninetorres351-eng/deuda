import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  AlertCircle,
  Bell,
  Check,
  Copy,
  DollarSign,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthErrorInfo {
  message: string;
  code: string;
  hostname: string;
}

function formatAuthError(code?: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de inicio de sesión antes de completar el acceso.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente. Permite pop-ups para iniciar sesión con Google.';
    case 'auth/cancelled-popup-request':
      return 'Se canceló la solicitud anterior de inicio de sesión. Intenta nuevamente.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Authentication > Settings > Authorized domains.';
    case 'auth/network-request-failed':
      return 'Error de conexión. Verifica tu acceso a internet e intenta de nuevo.';
    default:
      return 'No se pudo iniciar sesión con Google. Revisa la configuración de autenticación en tu proyecto de Firebase.';
  }
}

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AuthErrorInfo | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setCopiedDomain(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      const hostname = window.location.hostname || '(sin hostname)';
      setError({
        message: formatAuthError(code),
        code,
        hostname,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyHostname = async () => {
    if (!error) return;
    try {
      await navigator.clipboard.writeText(error.hostname);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Ignore clipboard failures; text remains selectable via select-all
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0F172A] px-4 py-12 text-white">
      {/* Subtle atmospheric executive glow */}
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-emerald-500/12 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 right-0 h-[360px] w-[520px] rounded-full bg-blue-600/15 blur-[110px]"
        aria-hidden="true"
      />

      <main className="relative z-10 w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900/85 p-8 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-10">
        {/* Modern Dollar / Finance Emblem */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#34D399]/35 bg-gradient-to-br from-[#10B981] to-[#059669] text-[#0F172A] shadow-lg shadow-emerald-950/50">
          <DollarSign className="h-9 w-9 stroke-[2.5]" aria-hidden="true" />
        </div>

        <div className="mt-6 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            Cuentas Claras
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Control ejecutivo de tus ingresos, cuotas y deudas personales en Soles (S/),
            sincronizado en tiempo real en la nube.
          </p>
        </div>

        {/* Google Sign-In Button */}
        <div className="mt-8">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-[#0F172A] shadow-md transition-all duration-150 hover:bg-slate-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#0F172A]" aria-hidden="true" />
            ) : (
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>{loading ? 'Conectando...' : 'Iniciar sesión con Google'}</span>
          </button>

          <PWAInstallButton variant="login" />

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-3 text-xs text-rose-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span className="leading-relaxed">{error.message}</span>
              </div>

              <div className="mt-2.5 space-y-1.5 border-t border-rose-500/25 pt-2.5 text-[11px] text-rose-100/95">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-rose-300">Código:</span>
                  <code className="select-all rounded bg-rose-900/60 px-1.5 py-0.5 font-mono text-rose-100">
                    {error.code}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-rose-300">Dominio:</span>
                    <code className="select-all break-all rounded bg-rose-900/60 px-1.5 py-0.5 font-mono text-rose-100">
                      {error.hostname}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyHostname}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-400/35 bg-rose-900/50 px-2 py-1 text-[10px] font-semibold text-rose-100 transition hover:bg-rose-800/70 cursor-pointer"
                    title="Copiar dominio"
                  >
                    {copiedDomain ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quiet capability highlights */}
        <ul className="mt-8 space-y-2.5 border-t border-slate-800 pt-6 text-xs text-slate-300">
          <li className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
            <span>Datos privados por usuario en Cloud Firestore</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>Alertas de vencimiento por WhatsApp, Calendar y correo</span>
          </li>
          <li className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
            <span>Dashboard analítico e informes descargables en Excel</span>
          </li>
        </ul>
      </main>
    </div>
  );
}
