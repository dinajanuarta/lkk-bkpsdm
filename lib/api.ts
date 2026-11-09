// src/lib/api.ts

// GANTI URL INI NANTI DENGAN URL BACKEND DARI TEMANMU
// Contoh: "http://localhost:8080/api" atau "https://api.lkk-buleleng.com"
export const API_BASE_URL = "/api"; // <-- Pakai ini dulu selama development

// Kumpulan endpoint (untuk memudahkan temanmu)
export const API_ENDPOINTS = {
  // Auth
  login: `${API_BASE_URL}/auth/login`,
  
  // Master Data
  masterBidang: `${API_BASE_URL}/master/bidang`,
  masterProgram: `${API_BASE_URL}/master/program`,
  masterSubkegiatan: `${API_BASE_URL}/master/subkegiatan`,
  masterIndikator: `${API_BASE_URL}/master/indikator`,
  
  // Realisasi
  realisasi: `${API_BASE_URL}/realisasi`,
};