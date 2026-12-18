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
        <header className="relative bg-[#1D4ED8] text-white py-3 px-6 flex justify-between items-center shadow-md print:hidden">      <div>
        <h1 className="text-xl font-bold tracking-wide">
          Sistem LKK BKPSDM Kabupaten Buleleng
        </h1>
        <p className="text-xs text-blue-200/70">
          Sistem Laporan Kinerja dan Keuangan
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenProfile}
          title="Buka Profil Saya"
          className="text-sm hover:bg-white/10 px-2 py-1 rounded-lg transition cursor-pointer inline-flex items-center gap-2 text-left"
        >
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <svg
              className="w-6 h-6 text-[#0A3C55]"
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

          <div className="flex flex-col">
            <span className="text-sm font-semibold text-white">
              {namaAdmin}
            </span>
            <span className="text-xs text-blue-200">
              {emailAdmin}
            </span>
          </div>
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