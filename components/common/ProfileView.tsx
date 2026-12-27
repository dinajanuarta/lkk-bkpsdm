"use client";

import { useState } from "react";
import { CurrentUser } from "@/types/lkk";
import { Eye, EyeOff } from "lucide-react";

interface ProfileViewProps {
  user: CurrentUser;
  onSaveProfile: (updates: { nama: string; nip: string; email: string }) => void;
  onChangePassword?: (
    oldPass: string,
    newPass: string
  ) => Promise<{
    ok: boolean;
    message: string;
  }>;
  onResetPassword?: (newPass: string) => void;
}

export default function ProfileView({
  user,
  onSaveProfile,
  onChangePassword,
  onResetPassword,
}: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [nama, setNama] = useState(user.nama || "");
  const [nip, setNip] = useState(user.nip || "");
  const [email, setEmail] = useState(user.email || "");

  // State untuk form ganti password
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // State untuk ikon mata
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({ nama, nip, email });
    setIsEditing(false);
  };

  const handleGantiPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (newPassword !== confirmPassword) {
      return setMessage("Password baru dan konfirmasi tidak cocok.");
    }

    if (newPassword.length < 8) {
      return setMessage("Password minimal 8 karakter.");
    }

    if (isChangingPassword) return;

    if (onChangePassword) {
      setIsChangingPassword(true);

      try {
        const res = await onChangePassword(oldPassword, newPassword);

      if (res.ok) {
        setMessage("");
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setMessage(res.message);
      }

      } catch {
        setMessage("Terjadi kesalahan saat mengganti password.");
      } finally {
        setIsChangingPassword(false);
      }
    } else if (onResetPassword) {
      onResetPassword(newPassword);
      setMessage("✅ Password berhasil direset!");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const isSuperAdmin = user.role === "Super Admin";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* KARTU INFORMASI AKUN */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 border-b pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Informasi Akun</h3>
            <p className="text-xs text-slate-500 mt-1">Detail profil akun yang sedang login.</p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="self-start sm:self-auto px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#2563EB] transition cursor-pointer"
            >
              Edit Profil
            </button>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              disabled={!isEditing}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 disabled:text-slate-500 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">NIP</label>
            <input
              type="text"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              disabled={!isEditing}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 disabled:text-slate-500 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!isEditing}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 disabled:text-slate-500 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Role</label>
            <input
              type="text"
              value={user.role}
              disabled
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-100 text-slate-500 cursor-not-allowed"
            />
          </div>
          {user.role === "Admin Bidang" && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Nama Bidang</label>
              <input
                type="text"
                value={user.bidang_id || "-"}
                disabled
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Status Akun</label>
            <div className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-100 text-slate-500 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500"></span> Aktif
            </div>
          </div>

          {isEditing && (
            <div className="md:col-span-2 flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="w-full sm:w-auto px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#2563EB] transition cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          )}
        </form>
      </div>

      {/* KARTU GANTI PASSWORD */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-1">Ganti Password</h3>
        <p className="text-xs text-slate-500 mb-6">
          {isSuperAdmin ? "Perbarui password Super Admin." : "Perbarui password akun Anda dengan memasukkan password lama terlebih dahulu."}
        </p>

        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.includes("✅") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleGantiPassword} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* PASSWORD LAMA */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Password Lama
            </label>
            <div className="relative">
              <input
                type={showOld ? "text" : "password"}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Masukkan password lama"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowOld(!showOld)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showOld ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            </div>
          </div>

            {/* PASSWORD BARU */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Password Baru</label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNew ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </div>

            {/* KONFIRMASI PASSWORD BARU */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Konfirmasi Password Baru</label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirm ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </div>

          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full sm:w-auto px-5 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#2563EB] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isChangingPassword ? "Memproses..." : "Ganti Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}