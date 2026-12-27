"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_ENDPOINTS } from "../lib/api";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(API_ENDPOINTS.login, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const result = await response.json();

      console.log("LOGIN FE:", {
        email: result.user?.email,
        role: result.user?.role,
        tokenTersedia: !!result.token,
      });

      if (!response.ok) {
        const pesanError =
          result.errors?.email?.[0] ||
          result.message ||
          "Email atau password salah.";

        throw new Error(pesanError);
      }

      // Pastikan Laravel mengirim token dan data pengguna
      if (!result.token || !result.user) {
        throw new Error("Data login dari server tidak lengkap.");
      }

      // Simpan token dan informasi pengguna
      localStorage.setItem("lkk_token", result.token);
      localStorage.setItem("lkk_user", JSON.stringify(result.user));

      // Periksa apakah pengguna wajib mengganti password
      if (result.wajib_ganti_password) {
        router.push("/ganti-password");
        return;
      }

      // Arahkan berdasarkan role dari database Laravel
      if (result.user.role === "super_admin") {
        router.push("/superadmin/dashboard");
      } else if (result.user.role === "admin_bidang") {
        router.push("/admin/input");
      } else {
        localStorage.removeItem("lkk_token");
        localStorage.removeItem("lkk_user");

        throw new Error("Role pengguna tidak dikenali.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server."
      );
    } finally {
      setLoading(false);
    }
  };

  const isFormValid =
    email.trim() !== "" && password.trim() !== "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden font-sans px-4 py-6">

      {/* Dekorasi Background */}
      <div className="absolute top-[-10%] left-[-10%] w-72 h-72 sm:w-[500px] sm:h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-72 h-72 sm:w-[500px] sm:h-[500px] bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      {/* Card Login */}
      <div className="relative z-10 bg-white p-6 sm:p-10 rounded-2xl shadow-xl border border-gray-100 w-full max-w-md">

        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D4ED8] tracking-tight">
            Login Sistem LKK
          </h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            Silakan masuk dengan Email Anda
          </p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">

          {/* Input Email */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent transition-all"
              placeholder="Masukkan email Anda"
              required
            />
          </div>

          {/* Input Password */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent transition-all pr-12"
                placeholder="Masukkan password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-500 hover:text-gray-700 cursor-pointer"
                aria-label={
                  showPassword
                    ? "Sembunyikan password"
                    : "Lihat password"
                }
              >
                {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
              </button>
            </div>

            {/* TEKS KETERANGAN LUPA PASSWORD */}
            <p className="text-[11px] text-gray-500 mt-2 italic">
              * Lupa atau salah password? Silakan hubungi Super Admin untuk direset.
            </p>
          </div>

          {/* Tombol Login */}
          <button
            type="submit"
            disabled={!isFormValid || loading}
            className={`w-full font-bold py-3.5 rounded-lg shadow-md transition-all duration-200 mt-2 ${
              isFormValid && !loading
                ? "bg-[#1D4ED8] text-white hover:bg-[#2563EB] cursor-pointer"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>

        </form>
      </div>
    </div>
  );
}