"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminAccount } from "@/types/lkk";

export default function GantiPasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const tempEmail = localStorage.getItem("temp_user_email");
    if (!tempEmail) {
      router.push("/");
    } else {
      setEmail(tempEmail);
    }
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (!newPassword || !confirmPassword) {
      return setMessage("Password baru dan konfirmasi wajib diisi.");
    }
    if (newPassword !== confirmPassword) {
      return setMessage("Password baru dan konfirmasi tidak cocok.");
    }
    if (newPassword.length < 6) {
      return setMessage("Password minimal 6 karakter.");
    }

    const savedAdmins = localStorage.getItem("admin_list");
    if (savedAdmins) {
      const admins: AdminAccount[] = JSON.parse(savedAdmins);
      const updatedAdmins = admins.map((adm) => 
        (adm.email === email || adm.username === email) 
          ? { ...adm, password: newPassword, wajibGantiPassword: false } 
          : adm
      );
      localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
      localStorage.removeItem("temp_user_email");
      
      alert("✅ Password berhasil diubah! Silakan login kembali.");
      router.push("/");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden font-sans">
      
      {/* Dekorasi Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      {/* Card Ganti Password */}
      <div className="relative z-10 bg-white p-10 rounded-2xl shadow-xl border border-gray-100 w-full max-w-md">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold text-[#1D4ED8] tracking-tight">Ganti Password</h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            Anda menggunakan password sementara. Silakan buat password baru.
          </p>
        </div>

        {message && (
          <div className={`p-3 rounded-lg mb-4 text-sm text-center ${message.includes("berhasil") ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Password Baru</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent transition-all"
              placeholder="Masukkan password baru"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Konfirmasi Password Baru</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent transition-all"
              placeholder="Ulangi password baru"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#1D4ED8] text-white font-bold py-3.5 rounded-lg shadow-md hover:bg-[#2563EB] transition-all duration-200 mt-2 cursor-pointer"
          >
            Simpan Password Baru
          </button>
        </form>

      </div>
    </div>
  );
}