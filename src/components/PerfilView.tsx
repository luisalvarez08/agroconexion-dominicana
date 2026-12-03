import React, {useRef, useState} from 'react';
import {
  Bell,
  Camera,
  CheckCircle2,
  LogOut,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {UserProfile, UserRole} from '../types';
import {PROVINCES, REFERENCE_PRICES, formatRD} from '../data/initialData';
import {PWAInstallButton} from './PWAInstallButton';
import {marketplaceApi} from '../services/marketplaceApi';

interface PerfilViewProps {
  profile: UserProfile;
  ordersCount: number;
  myLotsCount: number;
  unreadNotifications: number;
  onUpdateProfile: (next: UserProfile) => void;
  onNavigateToTab: (tab: 'mercado' | 'pedidos' | 'vender' | 'admin') => void;
  onOpenNotifications: () => void;
  onResetDemoData: () => void;
  onLogout: () => void;
}

export const PerfilView: React.FC<PerfilViewProps> = ({
  profile,
  ordersCount,
  myLotsCount,
  unreadNotifications,
  onUpdateProfile,
  onNavigateToTab,
  onOpenNotifications,
  onResetDemoData,
  onLogout,
}) => {
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [orgDraft, setOrgDraft] = useState(profile.organization);
  const [provinceDraft, setProvinceDraft] = useState(profile.province);
  const [phoneDraft, setPhoneDraft] = useState(profile.phone);
  const [addressDraft, setAddressDraft] = useState(profile.savedAddress);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [documentDraft, setDocumentDraft] = useState(profile.documentId || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Solo se permiten imágenes JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('La imagen no debe superar los 5 MB.');
      return;
    }
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const updated = await marketplaceApi.uploadProfileImage(file);
      onUpdateProfile({...profile, profileImageUrl: updated.profileImageUrl});
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'No pudimos subir la foto.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRoleSwitch = (role: UserRole) => {
    onUpdateProfile({...profile, role});
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      name: nameDraft.trim() || profile.name,
      organization: orgDraft.trim() || profile.organization,
      province: provinceDraft,
      phone: phoneDraft.trim() || profile.phone,
      savedAddress: addressDraft.trim() || profile.savedAddress,
      documentId: documentDraft.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-8 pb-24 md:pb-12">
      {/* Identity Header Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-agro-1 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            {profile.profileImageUrl ? (
              <img
                src={profile.profileImageUrl}
                alt={`Foto de perfil de ${profile.name}`}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#1B3A6B]"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#1B3A6B] text-white font-display text-2xl font-extrabold flex items-center justify-center">
                {profile.name
                  .split(' ')
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join('')}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              aria-label="Cambiar foto de perfil"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white flex items-center justify-center border-2 border-white shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoSelected}
            />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#002452]">
                {profile.name}
              </h1>
              {profile.verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Cuenta Verificada
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-[#44474F] mt-1">
              {profile.organization}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#44474F]">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                {profile.province}, República Dominicana
              </span>
              <span className="flex items-center gap-1 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#0284C7]" />
                {profile.phone}
              </span>
              <span className="flex items-center gap-1 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                Registro: {profile.jadCode}
              </span>
            </div>
          </div>
        </div>

        {/* Role Switcher & Logout */}
        <div className="space-y-3 shrink-0">
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#44474F] block">
              Modo de operación activo
            </span>
            <div className="inline-flex flex-wrap p-1 bg-[#F1F5F9] rounded-xl gap-1">
              <button
                type="button"
                onClick={() => handleRoleSwitch('comprador')}
                className={`min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  profile.role === 'comprador'
                    ? 'bg-[#1B3A6B] text-white'
                    : 'text-[#44474F]'
                }`}
              >
                Comerciante / Comprador
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('productor')}
                className={`min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  profile.role === 'productor'
                    ? 'bg-[#1B3A6B] text-white'
                    : 'text-[#44474F]'
                }`}
              >
                Productor / Cooperativa
              </button>
              {profile.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('admin')}
                  className="min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer bg-[#002452] text-[#93CCFF]"
                >
                  Panel Admin
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 flex-wrap">
            {profile.email && (
              <span className="text-xs text-[#44474F] truncate">
                {profile.email}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenNotifications}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#1B3A6B] flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Bell className="w-3.5 h-3.5 text-[#0284C7]" />
              Notificaciones ({unreadNotifications})
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#FECACA] text-[#BA1A1A] hover:bg-[#FEE2E2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Account Stats & Full Profile Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigateToTab('pedidos')}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 text-left shadow-agro-1 hover:border-[#0284C7] transition-colors cursor-pointer"
            >
              <span className="text-xs font-semibold text-[#44474F] block">
                Pedidos Realizados
              </span>
              <span className="font-display text-3xl font-extrabold text-[#002452] tabular-nums mt-1 block">
                {ordersCount}
              </span>
              <span className="text-xs font-semibold text-[#0284C7] mt-2 block">
                Ver seguimiento →
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToTab('vender')}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 text-left shadow-agro-1 hover:border-[#0284C7] transition-colors cursor-pointer"
            >
              <span className="text-xs font-semibold text-[#44474F] block">
                Lotes Publicados
              </span>
              <span className="font-display text-3xl font-extrabold text-[#002452] tabular-nums mt-1 block">
                {myLotsCount}
              </span>
              <span className="text-xs font-semibold text-[#EA580C] mt-2 block">
                Administrar lotes →
              </span>
            </button>
          </div>

          <PWAInstallButton variant="card" />

          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#002452]">
              Datos de Cuenta y Entrega
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#44474F] mb-1">
                Cédula o RNC
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={documentDraft}
                onChange={(e) => setDocumentDraft(e.target.value.replace(/[^0-9-]/g, ''))}
                placeholder="Ej. 001-1234567-8"
                maxLength={40}
                className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44474F] mb-1">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44474F] mb-1">
                Comercio o Cooperativa
              </label>
              <input
                type="text"
                required
                value={orgDraft}
                onChange={(e) => setOrgDraft(e.target.value)}
                className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#44474F] mb-1">
                  Provincia
                </label>
                <select
                  value={provinceDraft}
                  onChange={(e) => setProvinceDraft(e.target.value)}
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
              <div>
                <label className="block text-xs font-semibold text-[#44474F] mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm tabular-nums text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44474F] mb-1">
                Dirección de almacén o puesto de mercado
              </label>
              <textarea
                rows={2}
                value={addressDraft}
                onChange={(e) => setAddressDraft(e.target.value)}
                className="w-full p-3 rounded-lg bg-white border-[1.5px] border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1B3A6B]"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-lg bg-[#1B3A6B] hover:bg-[#002452] text-white text-sm font-semibold cursor-pointer"
              >
                Guardar Cambios
              </button>
              {savedNotice && (
                <span className="text-xs font-bold text-[#15803D]">
                  Perfil actualizado
                </span>
              )}
              {uploadingPhoto && (
                <span className="text-xs font-semibold text-[#0284C7]">
                  Subiendo foto...
                </span>
              )}
              {photoError && (
                <span className="text-xs font-bold text-[#DC2626]">
                  {photoError}
                </span>
              )}
            </div>
          </form>

          {/* Reset Demo Data */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between gap-3">
            <span className="text-xs text-[#44474F]">
              ¿Deseas restaurar el catálogo y pedidos iniciales?
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] px-2.5 text-xs font-semibold text-[#44474F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#BA1A1A] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#1B3A6B] flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restablecer
              </button>
            )}
          </div>
        </div>

        {/* Right: Dominican Daily Reference Prices */}
        <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-agro-1 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#002452]">
                Precios de Referencia en Finca (Hoy)
              </h2>
              <p className="text-xs text-[#44474F] mt-0.5">
                Promedios mayoristas reportados por cooperativas aliadas en RD$.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('mercado')}
              className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer shrink-0"
            >
              Ir al Mercado
            </button>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {REFERENCE_PRICES.map((row) => {
              const isUp = row.deltaPercent >= 0;
              return (
                <div
                  key={row.product}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">
                      {row.product}
                    </p>
                    <p className="text-xs text-[#44474F]">
                      {row.region} · {row.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-base font-extrabold text-[#002452] tabular-nums">
                      {formatRD(row.priceRD)}
                    </p>
                    <p
                      className={`text-xs font-bold tabular-nums inline-flex items-center gap-1 ${
                        isUp ? 'text-[#15803D]' : 'text-[#EA580C]'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {isUp ? `+${row.deltaPercent}%` : `${row.deltaPercent}%`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
