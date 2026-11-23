"use client";

import AdminNotifikasi from "./AdminNotifikasi";

interface AdminHeaderProps {
  username?: string;
  roleName?: string;
  onLogout: () => void;
}

export default function AdminHeader({
  username = "admin_bidang1",
  roleName = "Admin Bidang",
  onLogout,
}: AdminHeaderProps) {
  return (
    // Tambahkan class "relative" di sini
    <header className="relative bg-[#0A3C55] text-white py-3 px-6 flex justify-between items-center shadow-md print:hidden">
      <div>
        <h1 className="text-xl font-bold tracking-wide">Sistem LKK BKPSDM Kabupaten Buleleng</h1>
        <p className="text-xs text-blue-200/70">Sistem Laporan Kinerja dan Keuangan</p>
      </div>
      
      <div className="flex items-center gap-4">
        <AdminNotifikasi />
        
        <span className="text-sm bg-white/10 px-3 py-1 rounded-lg border border-white/20">
          {username} ({roleName})
        </span>
        <button 
          onClick={onLogout} 
          className="text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-1 rounded-lg transition font-medium cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </header>
  );
}