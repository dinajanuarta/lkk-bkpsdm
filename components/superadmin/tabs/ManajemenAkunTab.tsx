"use client";

import { useState } from "react";
import { AdminAccount } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";

// Akun admin dengan data tambahan (nama, NIP, email, status password)
export type AkunAdmin = AdminAccount & {
  nama?: string;
  nip?: string;
  email?: string;
  role?: string;
  wajibGantiPassword?: boolean;
};

export interface FormAkun {
  nama: string;
  nip: string;
  email: string;
  bidang_id: string;
  passwordSementara: string;
}

interface ManajemenAkunTabProps {
  adminList: AkunAdmin[];
  onSimpanAkun: (form: FormAkun, editId: string | null) => void;
  onHapusAdmin: (id: string) => void;
  getNamaBidang: (id: string) => string;
}

type FormErrors = Partial<Record<keyof FormAkun, string>>;

const FORM_KOSONG: FormAkun = {
  nama: "",
  nip: "",
  email: "",
  bidang_id: "",
  passwordSementara: "",
};

// Password acak 8 karakter (tanpa huruf/angka yang mirip seperti O, 0, l, 1)
const buatPasswordAcak = () => {
  const karakter = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hasil = "";
  for (let i = 0; i < 8; i++) {
    hasil += karakter[Math.floor(Math.random() * karakter.length)];
  }
  return hasil;
};

const inputClass =
  "w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white";

export default function ManajemenAkunTab({
  adminList,
  onSimpanAkun,
  onHapusAdmin,
  getNamaBidang,
}: ManajemenAkunTabProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormAkun>(FORM_KOSONG);
  const [errors, setErrors] = useState<FormErrors>({});

  const ubahField = (field: keyof FormAkun, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const bukaTambah = () => {
    setEditId(null);
    setForm({
      ...FORM_KOSONG,
      bidang_id: DAFTAR_BIDANG[0]?.id ?? "",
      passwordSementara: buatPasswordAcak(),
    });
    setErrors({});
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
    setIsModalOpen(true);
  };

  const tutupModal = () => {
    setIsModalOpen(false);
    setEditId(null);
  };

  const validasi = (): FormErrors => {
    const e: FormErrors = {};
    const email = form.email.trim().toLowerCase();

    if (!form.nama.trim()) e.nama = "Nama lengkap wajib diisi.";
    if (!/^\d{18}$/.test(form.nip)) e.nip = "NIP harus 18 digit angka.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.email = "Format email tidak valid.";
    } else if (
      adminList.some(a => a.id !== editId && (a.email || a.username).toLowerCase() === email)
    ) {
      e.email = "Email sudah dipakai akun lain.";
    }

    if (!form.bidang_id) e.bidang_id = "Pilih bidang.";

    if (!editId && form.passwordSementara.length < 6) {
      e.passwordSementara = "Password sementara minimal 6 karakter.";
    }
    if (editId && form.passwordSementara && form.passwordSementara.length < 6) {
      e.passwordSementara = "Password sementara minimal 6 karakter.";
    }
    return e;
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const hasilValidasi = validasi();
    setErrors(hasilValidasi);
    if (Object.keys(hasilValidasi).length > 0) return;

    onSimpanAkun(
      { ...form, nama: form.nama.trim(), email: form.email.trim().toLowerCase() },
      editId
    );
    tutupModal();
  };

  const pesanError = (field: keyof FormAkun) =>
    errors[field] ? <p className="text-xs text-red-600 mt-1">{errors[field]}</p> : null;

  return (
    <div className="space-y-6">
      {/* DAFTAR AKUN */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 flex items-center justify-between gap-4 border-b border-gray-200 bg-gray-50">
          <div>
            <h3 className="font-bold text-lg text-gray-800">Daftar Akun Pengguna</h3>
            <p className="text-xs text-gray-500 mt-1">
              Admin bidang wajib mengganti password sementara saat login pertama.
            </p>
          </div>
          <button
            type="button"
            onClick={bukaTambah}
            className="bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-bold text-sm px-5 py-2.5 rounded-lg shadow transition cursor-pointer"
          >
            + Tambah Akun
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-[#1D4ED8] text-white">
                <th className="p-3 font-semibold">Nama</th>
                <th className="p-3 font-semibold">NIP</th>
                <th className="p-3 font-semibold">Email</th>
                <th className="p-3 font-semibold">Bidang</th>
                <th className="p-3 font-semibold text-center">Status Password</th>
                <th className="p-3 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {adminList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    Belum ada akun. Klik &quot;Tambah Akun&quot; untuk membuat akun admin bidang.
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
                      {adm.wajibGantiPassword ? (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                          Password Sementara
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="p-3 border-b border-gray-200 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => bukaEdit(adm)}
                          className="px-3 py-1.5 rounded bg-yellow-400 hover:bg-yellow-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onHapusAdmin(adm.id)}
                          className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Hapus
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center px-6 py-5 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-800">
                {editId ? "Edit Pengguna" : "Tambah Pengguna"}
              </h3>
              <button
                type="button"
                onClick={tutupModal}
                className="text-gray-400 hover:text-gray-700 text-2xl leading-none cursor-pointer"
                aria-label="Tutup"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                {/* Nama Lengkap */}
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
                  />
                  {pesanError("nama")}
                </div>

                {/* NIP */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    NIP <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={18}
                    value={form.nip}
                    onChange={(e) => ubahField("nip", e.target.value.replace(/\D/g, ""))}
                    placeholder="18 digit NIP"
                    className={inputClass}
                  />
                  {pesanError("nip")}
                </div>

                {/* Email */}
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
                  />
                  {pesanError("email")}
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <select className={`${inputClass} bg-gray-50 cursor-not-allowed`} value="Admin Bidang" disabled>
                    <option value="Admin Bidang">Admin Bidang</option>
                  </select>
                </div>

                {/* Bidang */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Bidang <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.bidang_id}
                    onChange={(e) => ubahField("bidang_id", e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="">-- Pilih Bidang --</option>
                    {DAFTAR_BIDANG.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama}
                      </option>
                    ))}
                  </select>
                  {pesanError("bidang_id")}
                </div>

                {/* Password Sementara */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-gray-700">
                      Password Sementara{editId ? " (opsional)" : ""}
                    </label>
                    <button
                      type="button"
                      onClick={() => ubahField("passwordSementara", buatPasswordAcak())}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Buat acak
                    </button>
                  </div>
                  <input
                    type="text"
                    value={form.passwordSementara}
                    onChange={(e) => ubahField("passwordSementara", e.target.value)}
                    placeholder={editId ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
                    className={inputClass}
                    autoComplete="off"
                  />
                  {pesanError("passwordSementara")}
                </div>

                {/* Info */}
                <div className="md:col-span-2 bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-sm text-gray-600 flex items-center gap-3">
                  <span className="text-[#1D4ED8] font-bold">ⓘ</span>
                  <span>
                    {editId
                      ? "Jika password sementara diisi, akun wajib mengganti password saat login berikutnya."
                      : "Akun baru wajib mengganti password saat login pertama."}
                  </span>
                </div>
              </div>

              <div className="px-6 py-5 border-t border-gray-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={tutupModal}
                  className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium text-sm cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-semibold text-sm shadow cursor-pointer"
                >
                  {editId ? "Simpan Perubahan" : "Simpan Pengguna"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
