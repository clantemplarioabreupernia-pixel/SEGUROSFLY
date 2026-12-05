import React, { useState } from 'react';
import { Lock, ShieldCheck, KeyRound, Tv, Eye, EyeOff, Smartphone } from 'lucide-react';
import { SegurosFlyLogo } from './SegurosFlyLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface MasterAuthGateProps {
  needsSetup: boolean;
  onAuthenticated: (token: string) => void;
  onOpenViewerMode: () => void;
}

export const MasterAuthGate: React.FC<MasterAuthGateProps> = ({
  needsSetup,
  onAuthenticated,
  onOpenViewerMode,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (passcode.trim().length < 6) {
      setErrorMsg('La contraseña Master debe tener al menos 6 caracteres.');
      return;
    }

    if (needsSetup && passcode !== confirmPasscode) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    const computeSha256 = async (text: string) => {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    };
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('STATIC_HOST');
      const data = await res.json();
      if (!res.ok || !data.token) {
        setErrorMsg(data.error || 'No se pudo iniciar sesión.');
        setIsSubmitting(false);
        return;
      }
      onAuthenticated(data.token);
    } catch {
      const hash = await computeSha256(passcode.trim());
      if (needsSetup) {
        localStorage.setItem('segurosfly_local_pass_hash', hash);
        onAuthenticated('sf-cloud-' + hash.slice(0, 24));
      } else {
        const savedHash = localStorage.getItem('segurosfly_local_pass_hash');
        if (savedHash && savedHash === hash) {
          onAuthenticated('sf-cloud-' + hash.slice(0, 24));
        } else {
          setErrorMsg('Contraseña Master incorrecta.');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b2236] flex flex-col items-center justify-center p-4 sm:p-6 text-white">
      <div className="w-full max-w-md bg-[#123550] border-2 border-[#F8B133] rounded-2xl shadow-2xl p-6 sm:p-7">
        <div className="flex flex-col items-center text-center mb-5">
          <SegurosFlyLogo size="md" showText={true} />
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#0b2236] border border-[#35648c] text-[#F8B133] text-xs font-extrabold uppercase tracking-wider">
            {needsSetup ? (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Configuración Inicial de Seguridad</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Acceso Operador Master</span>
              </>
            )}
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-white">
            {needsSetup ? 'Crea tu Clave de Control Master' : 'Consola Protegida SEGUROSFLY TV'}
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-200 leading-relaxed">
            {needsSetup
              ? 'Define una contraseña única para proteger la transmisión, parrilla y cámaras en vivo desde PC, laptop, tablet o celular.'
              : 'Ingresa la clave de operador para tomar el control de emisión en vivo.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#F8B133] mb-1.5">
              {needsSetup ? 'Nueva Contraseña Master (mín. 6 caracteres)' : 'Contraseña Master'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                required
                className="w-full bg-white text-[#123550] font-bold text-sm px-4 py-3 pr-11 rounded-xl border border-slate-300 focus:border-[#F8B133] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#123550] p-1 cursor-pointer"
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#F8B133] mb-1.5">
                Confirmar Contraseña
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
                className="w-full bg-white text-[#123550] font-bold text-sm px-4 py-3 rounded-xl border border-slate-300 focus:border-[#F8B133] outline-none"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-900/60 border border-red-400 text-red-100 text-[13px] font-bold">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#F8B133] hover:bg-[#ffc352] disabled:opacity-60 text-[#123550] font-extrabold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'Verificando...'
                : needsSetup
                  ? 'Guardar Clave y Entrar al Estudio'
                  : 'Entrar al Estudio Master'}
            </span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#254e73] flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onOpenViewerMode}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b2236] hover:bg-[#1a496d] text-white border border-[#35648c] text-[13px] font-bold cursor-pointer"
          >
            <Tv className="w-4 h-4 text-[#F8B133]" />
            <span>Ver Canal Público</span>
          </button>

          <PWAInstallButton compact={true} />
        </div>
      </div>

      <div className="mt-4 text-center text-xs text-slate-300 inline-flex items-center gap-1.5">
        <Smartphone className="w-3.5 h-3.5 text-[#F8B133]" />
        <span>Compatible con PC, Laptop, Tablet y Celular • +190 Países</span>
      </div>
    </div>
  );
};
