"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Ambil daftar admin dari localStorage
    const savedAdmins = localStorage.getItem("admin_list");
    const adminList = savedAdmins ? JSON.parse(savedAdmins) : [];

    // Cek apakah ada akun dengan email & password yang cocok
    const foundAdmin = adminList.find(
      (adm: any) => (adm.email === email || adm.username === email) && adm.password === password
    );

    if (email === "superadmin@gmail.com" && password === "admin123") {
      // Login sebagai Super Admin
      router.push("/superadmin/dashboard"); 
    } else if (foundAdmin) {
      // Login sebagai Admin Bidang
      if (foundAdmin.wajibGantiPassword) {
        // Jika wajib ganti password, arahkan ke halaman ganti password
        localStorage.setItem("temp_user_email", foundAdmin.email);
        router.push("/ganti-password");
      } else {
        // Jika sudah ganti password, arahkan ke halaman admin
        router.push("/admin/input");
      }
    } else {
      setError("Email atau password salah!");
    }
  };

  // Cek apakah kedua kolom sudah terisi
  const isFormValid = email.trim() !== "" && password.trim() !== "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden font-sans">
      
      {/* Dekorasi Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      {/* Card Login */}
      <div className="relative z-10 bg-white p-10 rounded-2xl shadow-xl border border-gray-100 w-full max-w-md">
        
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-[#1D4ED8] tracking-tight">Login Sistem LKK</h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">Silakan masuk dengan Email Anda</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Input Email */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Email</label>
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
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent transition-all"
              placeholder="Masukkan password"
              required
            />
          </div>

          {/* Tombol Login */}
          <button
            type="submit"
            disabled={!isFormValid}
            className={`w-full font-bold py-3.5 rounded-lg shadow-md transition-all duration-200 mt-2 ${
              isFormValid 
                ? "bg-[#1D4ED8] text-white hover:bg-[#2563EB] cursor-pointer" 
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            Masuk
          </button>
        </form>

      </div>
    </div>
  );
}