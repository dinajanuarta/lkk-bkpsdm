"use client";

import { useState } from "react";
import { CurrentUser } from "@/types/lkk";
import { getNamaBidang } from "@/lib/auth";

interface ProfileViewProps {
  user: CurrentUser;
  onSaveProfile: (updates: {
    nama: string;
    nip: string;
    email: string;
  }) => Promise<void> | void;
  onResetPassword?: (newPassword: string) => Promise<void> | void;
  onChangePassword?: (
    oldPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }> | { ok: boolean; message: string };
}

export default function ProfileView({
  user,
  onSaveProfile,
  onResetPassword,
  onChangePassword,
}: ProfileViewProps) {
  const isSuperAdmin = user.role === "Super Admin";

  // State Edit Profil
  const [isEditing, setIsEditing] = useState(false);
  const [nama, setNama] = useState(user.nama);
  const [nip, setNip] = useState(user.nip || "");
  const [email, setEmail] = useState(user.email);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  // State Reset / Ganti Password
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [isSavingPw, setIsSavingPw] = useState(false);

  const handleResetForm = () => {
    setNama(user.nama);
    setNip(user.nip || "");
    setEmail(user.email);
    setErrors({});
    setIsEditing(false);
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};

    if (!nama.trim()) err.nama = "Nama lengkap wajib diisi.";
    if (!/^\d{18}$/.test(nip.trim())) err.nip = "NIP harus 18 digit angka.";
    if (!email.trim()) {
      err.email = "Email wajib diisi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      err.email = "Format email tidak valid.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setIsSaving(true);
    try {
      await onSaveProfile({
        nama: nama.trim(),
        nip: nip.trim(),
        email: email.trim().toLowerCase(),
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};

    if (!isSuperAdmin && !oldPassword) {
      err.oldPassword = "Password lama wajib diisi.";
    }
    if (!newPassword) {
      err.newPassword = "Password baru wajib diisi.";
    } else if (newPassword.length < 6) {
      err.newPassword = "Password baru minimal 6 karakter.";
    }
    if (confirmPassword !== newPassword) {
      err.confirmPassword = "Konfirmasi password tidak cocok.";
    }

    setPwErrors(err);
    if (Object.keys(err).length > 0) return;

    setIsSavingPw(true);
    try {
      if (isSuperAdmin && onResetPassword) {
        await onResetPassword(newPassword);
        setNewPassword("");
        setConfirmPassword("");
      } else if (!isSuperAdmin && onChangePassword) {
        const res = await onChangePassword(oldPassword, newPassword);
        if (!res.ok) {
          setPwErrors({ oldPassword: res.message });
          return;
        }
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setIsSavingPw(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 outline-none bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* FORM INFORMASI PROFIL */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-slate-800">Informasi Akun</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing
                ? "Perbarui data profil lalu klik Simpan Perubahan."
                : "Detail profil akun yang sedang login."}
            </p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold shadow-sm transition cursor-pointer self-start sm:self-auto"
            >
              Edit Profil
            </button>
          )}
        </div>

        <form onSubmit={handleSubmitProfile} noValidate className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={nama}
                onChange={(e) => {
                  setNama(e.target.value);
                  setErrors((prev) => ({ ...prev, nama: "" }));
                }}
                disabled={!isEditing || isSaving}
                className={inputClass}
              />
              {errors.nama && <p className="text-xs text-red-600 mt-1">{errors.nama}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                NIP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={18}
                value={nip}
                onChange={(e) => {
                  setNip(e.target.value.replace(/\D/g, ""));
                  setErrors((prev) => ({ ...prev, nip: "" }));
                }}
                disabled={!isEditing || isSaving}
                placeholder="18 digit NIP"
                className={inputClass}
              />
              {errors.nip && <p className="text-xs text-red-600 mt-1">{errors.nip}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: "" }));
                }}
                disabled={!isEditing || isSaving}
                className={inputClass}
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Role</label>
              <input
                type="text"
                value={user.role}
                disabled
                className={inputClass}
              />
            </div>

            {!isSuperAdmin && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Nama Bidang
                  </label>
                  <input
                    type="text"
                    value={getNamaBidang(user.bidang_id)}
                    disabled
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Status Akun
                  </label>
                  <div className="px-4 py-2.5 border border-slate-200 rounded-lg bg-slate-50 flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        user.isActive !== false ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    <span className="text-sm font-semibold text-slate-700">
                      {user.isActive !== false ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {isEditing && (
            <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleResetForm}
                disabled={isSaving}
                className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium transition cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* RESET PASSWORD (SUPER ADMIN) / GANTI PASSWORD (ADMIN BIDANG) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h4 className="font-bold text-slate-800">
            {isSuperAdmin ? "Reset Password" : "Ganti Password"}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSuperAdmin
              ? "Atur ulang password akun Super Admin Anda."
              : "Perbarui password akun Anda dengan memasukkan password lama terlebih dahulu."}
          </p>
        </div>

        <form onSubmit={handleSubmitPassword} noValidate className="p-6 space-y-4">
          <div className={`grid grid-cols-1 ${isSuperAdmin ? "md:grid-cols-2" : "md:grid-cols-3"} gap-4`}>
            {!isSuperAdmin && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Password Lama <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => {
                    setOldPassword(e.target.value);
                    setPwErrors((p) => ({ ...p, oldPassword: "" }));
                  }}
                  disabled={isSavingPw}
                  placeholder="Masukkan password lama"
                  className={inputClass}
                />
                {pwErrors.oldPassword && (
                  <p className="text-xs text-red-600 mt-1">{pwErrors.oldPassword}</p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password Baru <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPwErrors((p) => ({ ...p, newPassword: "" }));
                }}
                disabled={isSavingPw}
                placeholder="Minimal 6 karakter"
                className={inputClass}
              />
              {pwErrors.newPassword && (
                <p className="text-xs text-red-600 mt-1">{pwErrors.newPassword}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Konfirmasi Password Baru <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setPwErrors((p) => ({ ...p, confirmPassword: "" }));
                }}
                disabled={isSavingPw}
                placeholder="Ulangi password baru"
                className={inputClass}
              />
              {pwErrors.confirmPassword && (
                <p className="text-xs text-red-600 mt-1">{pwErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSavingPw}
              className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {isSavingPw
                ? "Memproses..."
                : isSuperAdmin
                  ? "Reset Password"
                  : "Ganti Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
