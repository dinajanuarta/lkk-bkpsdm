"use client";

interface SuperAdminHeaderProps {
  activeTab: string;
  tahunAnggaran?: string;
  onOpenMenu?: () => void;
}

export default function SuperAdminHeader({
  activeTab,
  tahunAnggaran = "2026",
  onOpenMenu,
}: SuperAdminHeaderProps) {
  const getTabTitle = (tab: string) => {
    switch (tab) {
      case "beranda":
        return "Beranda";
      case "input":
        return "Master Data";
      case "rekap":
        return "Rekapitulasi Realisasi";
      case "periode":
        return "Pengaturan Kunci Periode";
      case "laporan":
        return "Laporan LKK";
      case "log":
        return "Log Aktivitas";
      case "manajemen":
        return "Manajemen Akun";
      case "profil":
        return "Profil Saya";
      default:
        return tab;
    }
  };

  return (
    <div className="flex flex-wrap justify-between items-center gap-3 mb-5 sm:mb-6 border-b pb-3 sm:pb-4 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Buka menu navigasi"
            className="lg:hidden p-2 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 shadow-xs transition cursor-pointer shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 capitalize truncate">
          {getTabTitle(activeTab)}
        </h2>
      </div>
      <span className="text-xs sm:text-sm text-gray-500 shrink-0">Tahun Anggaran {tahunAnggaran}</span>
    </div>
  );
}
