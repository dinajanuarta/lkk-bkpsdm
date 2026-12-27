"use client";

import { useState } from "react";
import { AdminAccount } from "@/types/lkk";
import { API_BASE_URL } from "@/lib/api";

export type AkunAdmin = AdminAccount & {
  nama?: string;
  nip?: string;
  email?: string;
  role?: string;
  wajibGantiPassword?: boolean;
  isActive?: boolean;
};

export interface FormAkun {
  nama: string;
  nip: string;
  email: string;
  bidang_id: string;
  passwordSementara: string;
}

interface Bidang {
  id: number;
  nama_bidang: string;
}

interface ManajemenAkunTabProps {
  adminList: AkunAdmin[];
  bidangList: Bidang[];
  isLoading: boolean;
  onSimpanAkun: (
    form: FormAkun,
    editId: string | null
  ) => Promise<string | null>;
  onToggleStatus: (adm: AkunAdmin) => void;
  onDeleteAccount: (adm: AkunAdmin) => void;
  getNamaBidang: (id: string) => string;
}

type FormErrors = Partial<Record<keyof FormAkun, string>>;

type ToastNotification = {
  type: "success" | "error";
  message: string;
};

const FORM_KOSONG: FormAkun = {
  nama: "",
  nip: "",
  email: "",
  bidang_id: "",
  passwordSementara: "",
};

const inputClass =
  "w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-[#1D4ED8] bg-white transition";

export default function ManajemenAkunTab({
  adminList,
  bidangList,
  isLoading,
  onSimpanAkun,
  onToggleStatus,
  onDeleteAccount,
  getNamaBidang,
}: ManajemenAkunTabProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormAkun>(FORM_KOSONG);
  const [errors, setErrors] = useState<FormErrors>({});
  const [akunTersimpan, setAkunTersimpan] = useState(false);
  const [passwordDisalin, setPasswordDisalin] = useState(false);

  const [isKonfirmasiResetOpen, setIsKonfirmasiResetOpen] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const ubahField = (field: keyof FormAkun, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const tampilkanNotifikasi = (
    type: "success" | "error",
    message: string
  ) => {
    setToast({ type, message });
  };

  const bukaTambah = () => {
    setEditId(null);
    setForm({
      ...FORM_KOSONG,
      bidang_id: bidangList[0] ? String(bidangList[0].id) : "",
    });
    setErrors({});
    setAkunTersimpan(false);
    setPasswordDisalin(false);
    setIsKonfirmasiResetOpen(false);
    setToast(null);
    setIsModalOpen(true);
  };

  const bukaEdit = (adm: AkunAdmin) => {
    setEditId(adm.id);
    setForm({
      nama: adm.nama || "",
      nip: adm.nip || "",
      email: adm.email || "",
      bidang_id: adm.bidang_id,
      passwordSementara: "",
    });
    setErrors({});
    setAkunTersimpan(false);
    setPasswordDisalin(false);
    setIsKonfirmasiResetOpen(false);
    setToast(null);
    setIsModalOpen(true);
  };

  const tutupModal = () => {
    if (isResettingPassword) return;

    setIsModalOpen(false);
    setEditId(null);
    setAkunTersimpan(false);
    setPasswordDisalin(false);
    setIsKonfirmasiResetOpen(false);
  };

  const salinPassword = async () => {
    if (!form.passwordSementara) return;

    try {
      await navigator.clipboard.writeText(form.passwordSementara);
      setPasswordDisalin(true);
      tampilkanNotifikasi("success", "Password berhasil disalin.");
    } catch (error) {
      console.error("Gagal menyalin password:", error);
      tampilkanNotifikasi(
        "error",
        "Password gagal disalin. Silakan salin secara manual."
      );
    }
  };

  const buatPasswordSementara = async () => {
    if (!editId || isResettingPassword) return;

    const token = localStorage.getItem("lkk_token");

    if (!token) {
      tampilkanNotifikasi(
        "error",
        "Sesi login tidak ditemukan. Silakan login kembali."
      );
      return;
    }

    setIsResettingPassword(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/super-admin/admin-bidang/${editId}/reset-password`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal membuat password sementara."
        );
      }

      if (!result.password_sementara) {
        throw new Error(
          "Password sementara tidak ditemukan pada respons server."
        );
      }

      setForm(prev => ({
        ...prev,
        passwordSementara: result.password_sementara,
      }));

      setPasswordDisalin(false);
      setIsKonfirmasiResetOpen(false);

      tampilkanNotifikasi(
        "success",
        result.message ||
          "Password berhasil direset. Silakan salin dan sampaikan kepada Admin Bidang."
      );
    } catch (error) {
      console.error("Gagal mereset password Admin Bidang:", error);

      tampilkanNotifikasi(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mereset password."
      );
    } finally {
      setIsResettingPassword(false);
    }
  };

  const validasi = (): FormErrors => {
    const e: FormErrors = {};
    const email = form.email.trim().toLowerCase();

    if (!form.nama.trim()) e.nama = "Nama lengkap wajib diisi.";

    if (!/^\d{18}$/.test(form.nip)) {
      e.nip = "NIP harus 18 digit angka.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.email = "Format email tidak valid.";
    } else if (
      adminList.some(
        a => a.id !== editId && (a.email || a.username).toLowerCase() === email
      )
    ) {
      e.email = "Email sudah dipakai akun lain.";
    }

    if (!form.bidang_id) e.bidang_id = "Pilih bidang.";

    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();

    if (akunTersimpan) return;

    const hasilValidasi = validasi();
    setErrors(hasilValidasi);

    if (Object.keys(hasilValidasi).length > 0) return;

    try {
      const passwordDariBE = await onSimpanAkun(
        {
          ...form,
          nama: form.nama.trim(),
          email: form.email.trim().toLowerCase(),
        },
        editId
      );

      if (!editId) {
        if (!passwordDariBE) {
          throw new Error(
            "Akun berhasil diproses, tetapi password sementara tidak ditemukan. Silakan periksa kembali."
          );
        }

        setForm(prev => ({
          ...prev,
          passwordSementara: passwordDariBE,
        }));

        setAkunTersimpan(true);
        return;
      }

      tutupModal();
    } catch (error) {
      console.error("Gagal menyimpan akun:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan akun."
      );
    }
  };

  const pesanError = (field: keyof FormAkun) =>
    errors[field] ? (
      <p className="text-xs text-red-600 mt-1">{errors[field]}</p>
    ) : null;

  return (
    <div className="space-y-6">
      {/* NOTIFIKASI */}
      {toast && (
        <div className="fixed top-5 right-5 z-[100] w-[calc(100%-2.5rem)] max-w-md animate-in slide-in-from-top-2 duration-300">
          <div
            className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-xl ${
              toast.type === "success"
                ? "border-emerald-200"
                : "border-red-200"
            }`}
          >
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                toast.type === "success"
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-red-100 text-red-600"
              }`}
            >
              {toast.type === "success" ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="m15 9-6 6" />
                  <path d="m9 9 6 6" />
                </svg>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-semibold ${
                  toast.type === "success"
                    ? "text-emerald-800"
                    : "text-red-800"
                }`}
              >
                {toast.type === "success" ? "Berhasil" : "Gagal"}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="shrink-0 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-gray-200 bg-gray-50">
          <div>
            <h3 className="font-bold text-lg text-gray-800">
              Daftar Akun Pengguna
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Admin bidang wajib mengganti password sementara saat login pertama.
            </p>
          </div>
          <button
            type="button"
            onClick={bukaTambah}
            className="w-full sm:w-auto bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-bold text-sm px-5 py-2.5 rounded-lg shadow transition cursor-pointer"
          >
            + Tambah Akun
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm text-left border-collapse">
            <thead>
              <tr className="bg-[#1D4ED8] text-white">
                <th className="p-3 font-semibold">Nama</th>
                <th className="p-3 font-semibold">NIP</th>
                <th className="p-3 font-semibold">Email</th>
                <th className="p-3 font-semibold">Bidang</th>
                <th className="p-3 font-semibold text-center">Status Akun</th>
                <th className="p-3 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    Memuat data Admin Bidang, silakan tunggu...
                  </td>
                </tr>
              ) : adminList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    Belum ada akun. Klik "Tambah Akun" untuk membuat akun admin bidang.
                  </td>
                </tr>
              ) : (
                adminList.map((adm, index) => (
                  <tr
                    key={adm.id}
                    className={`hover:bg-[#FBCFE8]/30 transition-colors ${
                      index % 2 === 0 ? "bg-white" : "bg-gray-50"
                    }`}
                  >
                    <td className="p-3 border-b border-gray-200 font-semibold text-gray-800">
                      {adm.nama || adm.username}
                    </td>
                    <td className="p-3 border-b border-gray-200 font-mono text-xs text-gray-600">
                      {adm.nip || "-"}
                    </td>
                    <td className="p-3 border-b border-gray-200 text-[#1D4ED8]">
                      {adm.email || "-"}
                    </td>
                    <td className="p-3 border-b border-gray-200 text-gray-700">
                      {getNamaBidang(adm.bidang_id)}
                    </td>
                    <td className="p-3 border-b border-gray-200 text-center">
                      {adm.isActive === false ? (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                          Nonaktif
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="p-3 border-b border-gray-200 text-center">
                      <div className="flex justify-center items-center gap-2">
                        <button
                          type="button"
                          onClick={() => bukaEdit(adm)}
                          title="Edit akun"
                          aria-label="Edit akun"
                          className="w-8 h-8 flex items-center justify-center rounded-md bg-yellow-100 hover:bg-yellow-200 text-yellow-700 transition cursor-pointer"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleStatus(adm)}
                          title={
                            adm.isActive === false
                              ? "Aktifkan akun"
                              : "Nonaktifkan akun"
                          }
                          aria-label={
                            adm.isActive === false
                              ? "Aktifkan akun"
                              : "Nonaktifkan akun"
                          }
                          className={`w-8 h-8 flex items-center justify-center rounded-md transition cursor-pointer ${
                            adm.isActive === false
                              ? "bg-emerald-100 hover:bg-emerald-200 text-emerald-700"
                              : "bg-blue-100 hover:bg-blue-200 text-blue-700"
                          }`}
                        >
                          {adm.isActive === false ? (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect x="3" y="11" width="18" height="11" rx="2" />
                              <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                            </svg>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect x="3" y="11" width="18" height="11" rx="2" />
                              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteAccount(adm)}
                          title="Hapus akun"
                          aria-label="Hapus akun"
                          className="w-8 h-8 flex items-center justify-center rounded-md bg-red-100 hover:bg-red-200 text-red-600 transition cursor-pointer"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="m19 6-1 14H6L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POPUP TAMBAH / EDIT PENGGUNA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-800">
                {editId ? "Edit Pengguna" : "Tambah Pengguna"}
              </h3>
              <button
                type="button"
                onClick={tutupModal}
                disabled={isResettingPassword}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 text-2xl leading-none transition cursor-pointer disabled:opacity-50"
                aria-label="Tutup"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 sm:gap-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Nama Lengkap <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.nama}
                    onChange={(e) => ubahField("nama", e.target.value)}
                    placeholder="Nama dan gelar"
                    className={inputClass}
                    autoFocus
                    disabled={akunTersimpan}
                  />
                  {pesanError("nama")}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    NIP <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    value={form.nip}
                    onChange={(e) =>
                      ubahField("nip", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="18 digit NIP"
                    className={inputClass}
                    disabled={akunTersimpan}
                  />
                  {pesanError("nip")}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => ubahField("email", e.target.value)}
                    placeholder="nama@bulelengkab.go.id"
                    className={inputClass}
                    disabled={akunTersimpan}
                  />
                  {pesanError("email")}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <select
                    className={`${inputClass} bg-gray-50 cursor-not-allowed`}
                    value="Admin Bidang"
                    disabled
                  >
                    <option value="Admin Bidang">Admin Bidang</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Bidang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.bidang_id}
                    onChange={(e) => ubahField("bidang_id", e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                    disabled={akunTersimpan}
                  >
                    <option value="">-- Pilih Bidang --</option>
                    {bidangList.map((b) => (
                      <option key={b.id} value={String(b.id)}>
                        {b.nama_bidang}
                      </option>
                    ))}
                  </select>
                  {pesanError("bidang_id")}
                </div>

                {/* PASSWORD SEMENTARA */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Password Sementara
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={form.passwordSementara}
                      placeholder={
                        editId
                          ? "Belum ada password baru"
                          : akunTersimpan
                          ? "Password sementara"
                          : "Tersedia setelah akun berhasil dibuat"
                      }
                      className={`${inputClass} min-w-0 ${
                        form.passwordSementara ? "font-mono bg-gray-50" : ""
                      }`}
                      autoComplete="off"
                      readOnly
                    />

                    {editId && !akunTersimpan && (
                      <button
                        type="button"
                        onClick={() => setIsKonfirmasiResetOpen(true)}
                        disabled={isResettingPassword}
                        title="Reset password"
                        aria-label="Reset password"
                        className="w-12 h-12 shrink-0 rounded-lg flex items-center justify-center border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20 7v5h-5" />
                          <path d="M4 17v-5h5" />
                          <path d="M5.64 9A8 8 0 0 1 19 7l1 5" />
                          <path d="M4 12l1 5a8 8 0 0 0 13.36-2" />
                        </svg>
                      </button>
                    )}

                    {(akunTersimpan || (editId && form.passwordSementara)) && (
                      <button
                        type="button"
                        onClick={salinPassword}
                        title={passwordDisalin ? "Password tersalin" : "Salin password"}
                        aria-label={passwordDisalin ? "Password tersalin" : "Salin password"}
                        className={`w-12 h-12 shrink-0 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer ${
                          passwordDisalin
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                        }`}
                      >
                        {passwordDisalin ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="m5 12 4 4L19 6" />
                          </svg>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="19"
                            height="19"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="8" y="8" width="13" height="13" rx="2" />
                            <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* INFORMASI PASSWORD */}
                <div className="md:col-span-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2.5 text-xs text-gray-600 flex items-start gap-2">
                  <span className="text-[#1D4ED8] font-bold shrink-0">ⓘ</span>
                  <span>
                    {akunTersimpan
                      ? "Akun berhasil dibuat. Salin password sementara dan berikan kepada Admin Bidang. Password wajib diganti saat login pertama."
                      : editId && form.passwordSementara
                      ? "Password berhasil direset. Berikan password baru kepada Admin Bidang. Password sebelumnya sudah tidak berlaku dan wajib diganti saat login berikutnya."
                      : editId
                      ? "Perubahan data akun tidak mengubah password. Gunakan tombol di samping untuk mereset password jika Admin Bidang lupa password.": "Password sementara akan ditampilkan setelah akun berhasil dibuat dan wajib diganti oleh Admin Bidang saat login pertama."}
                  </span>
                </div>
              </div>

              <div className="px-4 sm:px-6 py-4 sm:py-5 border-t border-gray-200 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={tutupModal}
                  disabled={isResettingPassword}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium text-sm cursor-pointer disabled:opacity-50"
                >
                  {akunTersimpan ? "Selesai" : "Batal"}
                </button>
                {!akunTersimpan && (
                  <button
                    type="submit"
                    disabled={isResettingPassword}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-semibold text-sm shadow cursor-pointer disabled:opacity-50"
                  >
                    {editId ? "Simpan Perubahan" : "Simpan Pengguna"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KONFIRMASI RESET PASSWORD */}
      {isKonfirmasiResetOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-md overflow-hidden">
            <div className="p-6">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                  </svg>
                </div>

                <div className="min-w-0 pt-0.5">
                  <h3 className="text-lg font-bold text-gray-900">
                    Konfirmasi Reset Password
                  </h3>
                  <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
                    Apakah kamu yakin ingin membuat password sementara baru
                    untuk Admin Bidang ini?
                  </p>
                </div>
              </div>

              <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-4 text-sm text-gray-700">
                <p className="font-semibold text-amber-800 mb-2">
                  Perhatian:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                  <li>Password lama tidak dapat digunakan kembali.</li>
                  <li>Sesi login Admin Bidang sebelumnya akan dicabut.</li>
                  <li>
                    Admin Bidang wajib mengganti password saat login berikutnya.
                  </li>
                </ul>
                <p className="mt-3 leading-relaxed">
                  Pastikan password sementara yang baru disampaikan kepada
                  Admin Bidang setelah reset berhasil.
                </p>
              </div>
            </div>

            <div className="px-4 sm:px-6 py-4 bg-gray-50 border-t border-gray-100 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsKonfirmasiResetOpen(false)}
                disabled={isResettingPassword}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 font-medium text-sm transition cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={buatPasswordSementara}
                disabled={isResettingPassword}
                className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isResettingPassword ? (
                  <>
                    <svg
                      className="animate-spin"
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="9"
                        stroke="currentColor"
                        strokeWidth="3"
                        opacity="0.25"
                      />
                      <path
                        d="M21 12a9 9 0 0 0-9-9"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                    Memproses...
                  </>
                ) : (
                  "Ya, Reset Password"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}