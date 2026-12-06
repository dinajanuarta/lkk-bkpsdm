// Konfigurasi endpoint API untuk integrasi dengan backend Laravel
// Ganti NEXT_PUBLIC_API_URL pada .env.local jika backend Laravel sudah aktif
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

export const API_ENDPOINTS = {
  // Auth
  login: `${API_BASE_URL}/auth/login`,
  logout: `${API_BASE_URL}/auth/logout`,

  // Profil Pengguna
  profile: `${API_BASE_URL}/profile`,
  profileAvatar: `${API_BASE_URL}/profile/avatar`,

  // Master Data
  masterBidang: `${API_BASE_URL}/master/bidang`,
  masterProgram: `${API_BASE_URL}/master/program`,
  masterKegiatan: `${API_BASE_URL}/master/kegiatan`,
  masterSubkegiatan: `${API_BASE_URL}/master/subkegiatan`,
  masterIndikator: `${API_BASE_URL}/master/indikator`,

  // Realisasi
  realisasi: `${API_BASE_URL}/realisasi`,
};
