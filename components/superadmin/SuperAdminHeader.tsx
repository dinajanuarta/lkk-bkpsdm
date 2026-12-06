"use client";

interface SuperAdminHeaderProps {
  activeTab: string;
  tahunAnggaran?: string;
}

export default function SuperAdminHeader({
  activeTab,
  tahunAnggaran = "2026",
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
    <div className="flex justify-between items-center mb-6 border-b pb-4 print:hidden">
      <h2 className="text-2xl font-bold text-gray-800 capitalize">
        {getTabTitle(activeTab)}
      </h2>
      <span className="text-sm text-gray-500">Tahun Anggaran {tahunAnggaran}</span>
    </div>
  );
}
