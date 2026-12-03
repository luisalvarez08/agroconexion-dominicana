import React, {useState} from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sprout,
  Store,
  User,
} from 'lucide-react';
import {UserProfile, UserRole} from '../types';
import {PROVINCES} from '../data/initialData';
import {BRAND_LOGO_URL} from './BrandMark';
import {marketplaceApi} from '../services/marketplaceApi';

interface AuthScreenProps {
  existingProfile: UserProfile;
  onLoginSuccess: (profile: UserProfile, authenticatedViaApi?: boolean) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  existingProfile,
  onLoginSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState(
    existingProfile.email || 'carlos.jimenez@demanoenmano.do'
  );
  const [loginPassword, setLoginPassword] = useState('DeMano2026!');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register state
  const [regName, setRegName] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regRole, setRegRole] = useState<'comprador' | 'productor'>('comprador');
  const [regProvince, setRegProvince] = useState('Santo Domingo');
  const [regPhone, setRegPhone] = useState('+1 (809) ');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDocument, setRegDocument] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Ingresa tu correo y contraseña para continuar.');
      return;
    }
    setLoginError(null);
    setIsSubmitting(true);

    try {
      const backendOnline = await marketplaceApi.checkBackendAvailable();
      if (backendOnline) {
        const res = await marketplaceApi.login(loginEmail.trim(), loginPassword);
        onLoginSuccess(res.user, true);
        return;
      }
      onLoginSuccess(
        {
          ...existingProfile,
          email: loginEmail.trim(),
        },
        false
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No pudimos validar tus credenciales.';
      setLoginError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) return;
    setLoginError(null);
    setIsSubmitting(true);

    const org =
      regOrg.trim() ||
      (regRole === 'productor'
        ? `Finca ${regName.trim()}`
        : `Comercializadora ${regProvince}`);

    try {
      const backendOnline = await marketplaceApi.checkBackendAvailable();
      if (backendOnline) {
        const res = await marketplaceApi.register({
          email: regEmail.trim(),
          password: regPassword,
          name: regName.trim(),
          organization: org,
          role: regRole,
          province: regProvince,
          phone: regPhone.trim() || '+1 (809) 555-0190',
          documentId: regDocument.trim(),
        });
        onLoginSuccess(res.user, true);
        return;
      }

      onLoginSuccess(
        {
          name: regName.trim(),
          email: regEmail.trim(),
          organization: org,
          role: regRole,
          province: regProvince,
          phone: regPhone.trim() || '+1 (809) 555-0190',
          documentId: regDocument.trim(),
          jadCode: `DMM-${Math.floor(1000 + Math.random() * 8999)}`,
          verified: true,
          savedAddress: `Centro Comercial / Mercado Municipal · ${regProvince}`,
        },
        false
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No pudimos completar el registro.';
      setLoginError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    setLoginError(null);
    setIsSubmitting(true);
    const emailByRole: Record<UserRole, string> = {
      comprador: 'carlos.jimenez@demanoenmano.do',
      productor: 'productor@demanoenmano.do',
      admin: 'admin@demanoenmano.do',
    };

    try {
      const backendOnline = await marketplaceApi.checkBackendAvailable();
      if (backendOnline) {
        const res = await marketplaceApi.login(emailByRole[role], 'DeMano2026!');
        onLoginSuccess(res.user, true);
        return;
      }
    } catch {
      // Fallback to local session if demo backend isn't seeded with default password
    } finally {
      setIsSubmitting(false);
    }

    if (role === 'admin') {
      onLoginSuccess(
        {
          ...existingProfile,
          name: 'Administrador De Mano en Mano',
          email: 'admin@demanoenmano.do',
          organization: 'Operaciones Centrales RD',
          role: 'admin',
          province: 'Santo Domingo',
          phone: '+1 (809) 555-0001',
          jadCode: 'DMM-ADMIN-01',
          verified: true,
          savedAddress: 'Centro de Operaciones De Mano en Mano, Distrito Nacional',
        },
        false
      );
      return;
    }

    if (role === 'productor') {
      onLoginSuccess(
        {
          ...existingProfile,
          name: 'Finca Monte Alto',
          email: 'productor@demanoenmano.do',
          organization: 'Coop. Cafetalera Cordillera',
          role: 'productor',
          province: 'La Vega',
          phone: '+1 (809) 555-0284',
          jadCode: 'JAD-RD-7104',
          verified: true,
          savedAddress: 'Carretera Jarabacoa Km 8, La Vega',
        },
        false
      );
      return;
    }

    onLoginSuccess(
      {
        ...existingProfile,
        name: 'Carlos Manuel Jiménez',
        email: 'carlos.jimenez@demanoenmano.do',
        organization: 'Comercializadora Agrícola Cibao–Santo Domingo',
        role: 'comprador',
        province: 'Santo Domingo',
        phone: '+1 (809) 555-0148',
        jadCode: 'JAD-RD-4821',
        verified: true,
        savedAddress:
          'Av. Duarte esq. Nicolás de Ovando, Nave Mayorista #4, Santo Domingo',
      },
      false
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center py-8 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        {/* Brand Logo Header */}
        <div className="text-center space-y-3">
          <div className="inline-block rounded-2xl overflow-hidden shadow-agro-2 border border-[#E2E8F0] bg-[#FAF8F5]">
            <img
              src={BRAND_LOGO_URL}
              alt="De Mano en Mano Marketplace"
              className="w-64 sm:w-72 h-auto object-contain mx-auto"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#002452]">
              De Mano en Mano
            </h1>
            <p className="text-xs sm:text-sm text-[#44474F] mt-1">
              Comercio agrícola directo entre productores y comerciantes en RD
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-agro-2 p-6 sm:p-7 space-y-5">
          {/* Mode Tabs */}
          <div
            className="grid grid-cols-2 p-1 bg-[#F1F5F9] rounded-xl"
            role="tablist"
            aria-label="Acceso de cuenta"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setLoginError(null);
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1B3A6B] shadow-sm'
                  : 'text-[#44474F] hover:text-[#1B3A6B]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setLoginError(null);
              }}
              className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1B3A6B] shadow-sm'
                  : 'text-[#44474F] hover:text-[#1B3A6B]'
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          {loginError && (
            <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg px-3 py-2">
              {loginError}
            </p>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nombre@demanoenmano.do"
                    className="w-full h-12 pl-10 pr-3.5 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B] focus:ring-4 focus:ring-[#0284C7]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Tu contraseña"
                    className="w-full h-12 pl-10 pr-11 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B] focus:ring-4 focus:ring-[#0284C7]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Ver contraseña'
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center text-[#747780] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 active:scale-[0.98] text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>
                  {isSubmitting ? 'Verificando...' : 'Entrar a De Mano en Mano'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  ¿Cómo usarás la plataforma?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegRole('comprador')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      regRole === 'comprador'
                        ? 'border-[#1B3A6B] bg-[#EFF6FF] text-[#002452]'
                        : 'border-[#CBD5E1] bg-white text-[#44474F]'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    Comprador
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegRole('productor')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      regRole === 'productor'
                        ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#CBD5E1] bg-white text-[#44474F]'
                    }`}
                  >
                    <Sprout className="w-4 h-4" />
                    Productor
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Nombre completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#747780] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ej. Juan Pablo Ramírez"
                    className="w-full h-11 pl-9 pr-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Finca o Comercio
                  </label>
                  <input
                    type="text"
                    value={regOrg}
                    onChange={(e) => setRegOrg(e.target.value)}
                    placeholder="Ej. Mercado Modelo"
                    className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Provincia
                  </label>
                  <select
                    value={regProvince}
                    onChange={(e) => setRegProvince(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  >
                    {PROVINCES.filter((p) => p !== 'Todas las provincias').map(
                      (p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Cédula o RNC (documento de identidad)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={regDocument}
                  onChange={(e) => setRegDocument(e.target.value.replace(/[^0-9-]/g, ''))}
                  placeholder="Ej. 001-1234567-8 o RNC 1-31-12345-6"
                  maxLength={40}
                  className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="correo@ejemplo.do"
                    className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F172A] mb-1">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] rounded-lg bg-[#1B3A6B] hover:bg-[#002452] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {isSubmitting ? 'Registrando...' : 'Registrarme e Ingresar'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Quick Demo Access */}
          <div className="pt-4 border-t border-[#F1F5F9] space-y-2.5">
            <p className="text-[11px] font-bold text-[#44474F] text-center uppercase tracking-wider">
              Acceso rápido
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleQuickDemo('comprador')}
                className="min-h-[44px] px-2 py-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#1B3A6B] text-[#1B3A6B] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Store className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                <span>Comprador</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleQuickDemo('productor')}
                className="min-h-[44px] px-2 py-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#DCFCE7] hover:border-[#16A34A] text-[#14532D] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Sprout className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                <span>Productor</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleQuickDemo('admin')}
                className="min-h-[44px] px-2 py-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#002452] text-[#002452] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1B3A6B] shrink-0" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#44474F] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
          <span>De Mano en Mano Marketplace · República Dominicana</span>
        </p>
      </div>
    </div>
  );
};
