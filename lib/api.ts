export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export const API_ENDPOINTS = {
  // Auth
  login: `${API_BASE_URL}/login`,
  logout: `${API_BASE_URL}/logout`,
  me: `${API_BASE_URL}/me`,
  gantiPassword: `${API_BASE_URL}/ganti-password`,

  // Profil Pengguna
  profile: `${API_BASE_URL}/profile`,
  profileAvatar: `${API_BASE_URL}/profile/avatar`,
  updateProfile: `${API_BASE_URL}/me`,

  // Master Data
  masterBidang: `${API_BASE_URL}/master/bidang`,
  daftarBidang: `${API_BASE_URL}/bidang`,
  masterProgram: `${API_BASE_URL}/master/program`,
  masterKegiatan: `${API_BASE_URL}/master/kegiatan`,
  masterSubkegiatan: `${API_BASE_URL}/master/subkegiatan`,
  masterIndikator: `${API_BASE_URL}/master/indikator`,

  // Endpoint Master Data Backend
  urusan: `${API_BASE_URL}/urusan`,
  program: `${API_BASE_URL}/program`,
  kegiatan: `${API_BASE_URL}/kegiatan`,
  subKegiatan: `${API_BASE_URL}/sub-kegiatan`,

  // Preview Master Data
  masterDataPreview: `${API_BASE_URL}/super-admin/master-data/preview-lkk`,

  // Manajemen Akun Admin Bidang
  adminBidang: `${API_BASE_URL}/super-admin/admin-bidang`,
  resetPasswordAdminBidang: (id: string) =>
    `${API_BASE_URL}/super-admin/admin-bidang/${encodeURIComponent(id)}/reset-password`,

  // Periode
  periode: `${API_BASE_URL}/super-admin/periode`,

  // Beranda Super Admin
  berandaSuperAdmin: `${API_BASE_URL}/super-admin/beranda`,
  superAdminRealisasi: `${API_BASE_URL}/super-admin/realisasi`,

    // API Admin Bidang
  targetKinerjaAdminBidang: `${API_BASE_URL}/admin-bidang/target-kinerja`,
  periodeAdminBidang: `${API_BASE_URL}/admin-bidang/periode`,
  realisasiAdminBidang: `${API_BASE_URL}/admin-bidang/realisasi`,
  realisasiTargetBulanan: `${API_BASE_URL}/admin-bidang/realisasi-target-bulanan`,

  // Realisasi
  realisasi: `${API_BASE_URL}/realisasi`,

  // Laporan LKK
  laporanLkk: `${API_BASE_URL}/super-admin/laporan-lkk`,
  laporanLkkPdf: `${API_BASE_URL}/super-admin/laporan-lkk/pdf`,
  laporanLkkExcel: `${API_BASE_URL}/super-admin/laporan-lkk/excel`,

  // Audit Log
  auditLog: `${API_BASE_URL}/audit-log`,
};