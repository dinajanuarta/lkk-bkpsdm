"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS } from "../../lib/api";
import { Eye, EyeOff } from "lucide-react";

export default function GantiPasswordPage() {
  const router = useRouter();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // State ikon mata
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("lkk_token");

    if (!token) {
      router.replace("/");
    }
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    if (!oldPassword || !newPassword || !confirmPassword) {
      setMessage("Semua kolom password wajib diisi.");
      return;
    }

    if (newPassword.length < 8) {
      setMessage("Password baru minimal 8 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Password baru dan konfirmasi tidak cocok.");
      return;
    }

    const token = localStorage.getItem("lkk_token");
    const savedUser = localStorage.getItem("lkk_user");

    if (!token || !savedUser) {
      router.replace("/");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(API_ENDPOINTS.gantiPassword, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          password_lama: oldPassword,
          password_baru: newPassword,
          password_baru_confirmation: confirmPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const firstError = result.errors
          ? Object.values(result.errors).flat()[0]
          : null;

        setMessage(
          (firstError as string) ||
            result.message ||
            "Gagal mengganti password."
        );
        return;
      }

      localStorage.removeItem("temp_user_email");

      setMessage("Password berhasil diubah!");

      const user = JSON.parse(savedUser);

      setTimeout(() => {
        if (user.role === "super_admin") {
          router.replace("/superadmin/dashboard");
        } else if (user.role === "admin_bidang") {
          router.replace("/admin/input");
        } else {
          localStorage.removeItem("lkk_token");
          localStorage.removeItem("lkk_user");
          router.replace("/");
        }
      }, 1000);
    } catch {
      setMessage("Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden font-sans px-4 py-6">
      {/* Dekorasi Background */}
      <div className="absolute top-[-10%] left-[-10%] w-72 h-72 sm:w-[500px] sm:h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      <div className="absolute bottom-[-20%] right-[-10%] w-72 h-72 sm:w-[500px] sm:h-[500px] bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      {/* CSS Tambahan untuk Menyembunyikan Ikon Mata Bawaan Browser */}
      <style jsx global>{`
        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear {
          display: none;
        }
      `}</style>

      {/* Card Ganti Password */}
      <div className="relative z-10 bg-white p-6 sm:p-10 rounded-2xl shadow-xl border border-gray-100 w-full max-w-md">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1D4ED8] tracking-tight">
            Ganti Password
          </h1>

          <p className="text-sm text-gray-500 mt-2 font-medium">
            Anda menggunakan password sementara. Silakan buat password baru.
          </p>
        </div>

        {/* Pesan Validasi */}
        {message && (
          <div
            className={`p-3 rounded-lg mb-4 text-sm text-center ${
              message.includes("berhasil")
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Password Saat Ini */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Password Saat Ini
            </label>

            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] pr-12"
                placeholder="Masukkan password saat ini"
                required
              />

              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 cursor-pointer"
                aria-label={
                  showCurrent ? "Sembunyikan password" : "Lihat password"
                }
              >
                {showCurrent ? (
                  <Eye size={20} />
                ) : (
                  <EyeOff size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Password Baru */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Password Baru
            </label>

            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] pr-12"
                placeholder="Masukkan password baru"
                required
              />

              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 cursor-pointer"
                aria-label={
                  showNew ? "Sembunyikan password" : "Lihat password"
                }
              >
                {showNew ? (
                  <Eye size={20} />
                ) : (
                  <EyeOff size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Konfirmasi Password Baru */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Konfirmasi Password Baru
            </label>

            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] pr-12"
                placeholder="Ulangi password baru"
                required
              />

              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 cursor-pointer"
                aria-label={
                  showConfirm ? "Sembunyikan password" : "Lihat password"
                }
              >
                {showConfirm ? (
                  <Eye size={20} />
                ) : (
                  <EyeOff size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Tombol Simpan */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#1D4ED8] text-white font-bold py-3.5 rounded-lg shadow-md hover:bg-[#2563EB] transition-all duration-200 mt-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? "Menyimpan..." : "Simpan Password Baru"}
          </button>
        </form>
      </div>
    </div>
  );
}