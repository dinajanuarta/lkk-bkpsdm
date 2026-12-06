"use client";

import { CurrentUser } from "@/types/lkk";
import AdminNotifikasi from "./AdminNotifikasi";

interface AdminHeaderProps {
  user?: CurrentUser | null;
  onOpenProfile: () => void;
  onRequestLogout: () => void;
}

export default function AdminHeader({
  user,
  onOpenProfile,
  onRequestLogout,
}: AdminHeaderProps) {
  const displayName = user?.nama || user?.username || "admin_bidang1";
  const roleName = user?.role || "Admin Bidang";

  return (
    <header className="relative bg-[#0A3C55] text-white py-3 px-6 flex justify-between items-center shadow-md print:hidden">
      <div>
        <h1 className="text-xl font-bold tracking-wide">Sistem LKK BKPSDM Kabupaten Buleleng</h1>
        <p className="text-xs text-blue-200/70">Sistem Laporan Kinerja dan Keuangan</p>
      </div>

      <div className="flex items-center gap-4">
        <AdminNotifikasi />

        <button
          type="button"
          onClick={onOpenProfile}
          title="Buka Profil Saya"
          className="text-sm bg-white/10 hover:bg-white/20 px-3 py-1 rounded-lg border border-white/20 transition cursor-pointer inline-flex items-center gap-2"
        >
          <svg className="w-4 h-4 text-blue-200" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>
            {displayName} ({roleName})
          </span>
        </button>

        <button
          type="button"
          onClick={onRequestLogout}
          className="text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-1 rounded-lg transition font-medium cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </header>
  );
}
