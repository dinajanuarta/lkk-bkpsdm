"use client";

import { CurrentUser } from "@/types/lkk";
import { getNamaBidang } from "@/lib/auth";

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
  const displayBidang =
    user?.bidang_nama ||
    (user?.bidang_id ? getNamaBidang(user.bidang_id) : "Bidang");

  const namaAdmin = `Admin ${displayBidang}`;
  const emailAdmin = user?.email || "-";

  return (
    <header className="relative bg-[#1D4ED8] text-white py-3 px-4 sm:px-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 shadow-md print:hidden">
      <div className="min-w-0">
        <h1 className="text-base sm:text-xl font-bold tracking-wide leading-snug">
          Sistem LKK BKPSDM Kabupaten Buleleng
        </h1>
        <p className="text-xs text-blue-200/70">
          Sistem Laporan Kinerja dan Keuangan
        </p>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
        <button
          type="button"
          onClick={onOpenProfile}
          title="Buka Profil Saya"
          className="text-sm hover:bg-white/10 px-2 py-1 rounded-lg transition cursor-pointer inline-flex items-center gap-2 text-left min-w-0 flex-1 sm:flex-initial"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6 text-[#0A3C55]"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 21a8 8 0 00-16 0M12 13a5 5 0 100-10 5 5 0 000 10z"
              />
            </svg>
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-white truncate">
              {namaAdmin}
            </span>
            <span className="text-xs text-blue-200 truncate">
              {emailAdmin}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onRequestLogout}
          className="text-sm bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 sm:py-1 rounded-lg transition font-medium cursor-pointer shrink-0"
        >
          Keluar
        </button>
      </div>
    </header>
  );
}