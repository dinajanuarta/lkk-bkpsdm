export type MasterDataTipe = "program" | "kegiatan" | "subkegiatan" | "indikator";

export type MasterDataKategori = "program" | "kegiatan" | "subkegiatan" | "indikator";

export interface MasterData {
  id: string;
  parent_id: string | null;
  bidang_id: string;
  // Urusan hanya diisi pada program (kegiatan & sub kegiatan mengikuti programnya)
  urusan_id?: string;
  tipe: MasterDataTipe;
  kode: string;
  nama: string;
  indikator: string;
  targetAnggaran: string;
  targetVolume: string;
  satuan: string;
  realisasiAnggaran: string;
  isLocked: boolean;
  // Soft delete / status aktif: default true jika undefined
  isActive?: boolean;
  kode_rekening?: string;
  nama_subkegiatan?: string;
  nama_program?: string;
}

export interface Bidang {
  id: string;
  nama: string;
}

export interface Urusan {
  id: string;
  nama: string;
  kode?: string;
}

export interface RealisasiItem {
  id: string;
  target_id: string;
  nama_indikator?: string;
  bulan: string;
  volume: string;
  timestamp?: string;
}

export interface CatatanEvaluasi {
  permasalahan: string;
  upaya: string;
}

export type UserRole = "Super Admin" | "Admin Bidang";

export interface AdminAccount {
  id: string;
  username: string;
  password?: string;
  bidang_id: string;
  nama?: string;
  nip?: string;
  email?: string;
  role?: string;
  wajibGantiPassword?: boolean;
  isActive?: boolean;
  avatar?: string;
}

export interface CurrentUser {
  id: string;
  nama: string;
  username: string;
  email: string;
  nip?: string;
  role: UserRole;
  bidang_id: string;
  bidang_nama?: string;
  avatar?: string;
  isActive: boolean;
}

export interface ActivityLog {
  id: string;
  waktu: string;
  user: string;
  role: string;
  aksi: string;
  detail: string;
}

export type TriwulanFilter = "Semua" | "TW1" | "TW2" | "TW3" | "TW4";

export interface MasterFormData {
  bidang_id: string;
  program_id: string;
  kegiatan_id: string;
  kode: string;
  nama: string;
  indikator: string;
  targetVol: string;
  satuan: string;
  targetAnggaran: string;
}
