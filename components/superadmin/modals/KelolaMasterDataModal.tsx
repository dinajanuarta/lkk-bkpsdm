"use client";

import { useState, useMemo } from "react";
import { MasterData, MasterDataTipe } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";
import type { EditPayload } from "./MasterDataModal";

interface KelolaMasterDataModalProps {
  allData: MasterData[];
  onClose: () => void;
  onSimpanEdit: (id: string, payload: EditPayload) => Promise<void> | void;
  onRequestDelete: (item: MasterData) => void;
  onToggleActive: (item: MasterData) => void;
}

type FilterTipe = "semua" | MasterDataTipe;

const LABEL_TIPE: Record<MasterDataTipe, string> = {
  program: "Program",
  kegiatan: "Kegiatan",
  subkegiatan: "Sub Kegiatan",
  indikator: "Indikator",
};

const BADGE_TIPE: Record<MasterDataTipe, string> = {
  program: "bg-blue-100 text-[#1D4ED8]",
  kegiatan: "bg-emerald-100 text-emerald-800",
  subkegiatan: "bg-purple-100 text-purple-800",
  indikator: "bg-amber-100 text-amber-800",
};

const inputClass =
  "w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 outline-none bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

export default function KelolaMasterDataModal({
  allData,
  onClose,
  onSimpanEdit,
  onRequestDelete,
  onToggleActive,
}: KelolaMasterDataModalProps) {
  const [filterTipe, setFilterTipe] = useState<FilterTipe>("semua");
  const [filterBidang, setFilterBidang] = useState("");
  const [search, setSearch] = useState("");
  const [editingItem, setEditingItem] = useState<MasterData | null>(null);
  const [formEdit, setFormEdit] = useState<EditPayload>({
    kode: "",
    nama: "",
    indikator: "",
    targetVolume: "",
    satuan: "",
    targetAnggaran: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const namaBidang = (id: string) =>
    DAFTAR_BIDANG.find((b) => b.id === id)?.nama || id;

  const namaInduk = (item: MasterData): string | null => {
    if (!item.parent_id) return null;
    const parent = allData.find((d) => d.id === item.parent_id);
    return parent ? `${parent.kode} - ${parent.nama}` : null;
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...allData]
      .filter((item) => {
        if (filterTipe !== "semua" && item.tipe !== filterTipe) return false;
        if (filterBidang && item.bidang_id !== filterBidang) return false;
        if (!q) return true;
        return (
          item.kode.toLowerCase().includes(q) ||
          item.nama.toLowerCase().includes(q) ||
          item.indikator.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: "base" })
      );
  }, [allData, filterTipe, filterBidang, search]);

  const startEdit = (item: MasterData) => {
    setEditingItem(item);
    setFormEdit({
      kode: item.kode,
      nama: item.nama,
      indikator: item.indikator,
      targetVolume: item.targetVolume,
      satuan: item.satuan,
      targetAnggaran: item.targetAnggaran,
    });
    setErrors({});
  };

  const cancelEdit = () => {
    setEditingItem(null);
    setErrors({});
  };

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const err: Record<string, string> = {};
    const kodeTrim = formEdit.kode.trim();
    const namaTrim = formEdit.nama.trim();
    const indikatorTrim = formEdit.indikator.trim();

    if (!kodeTrim) {
      err.kode = "Kode wajib diisi.";
    } else if (
      editingItem.tipe !== "indikator" &&
      allData.some(
        (d) =>
          d.tipe === editingItem.tipe &&
          d.id !== editingItem.id &&
          d.kode.trim().toLowerCase() === kodeTrim.toLowerCase()
      )
    ) {
      err.kode = "Kode sudah dipakai.";
    }

    if (!namaTrim) err.nama = "Nama wajib diisi.";
    if (!indikatorTrim) err.indikator = "Indikator wajib diisi.";

    if (editingItem.tipe === "subkegiatan" || editingItem.tipe === "indikator") {
      if (!formEdit.targetVolume?.trim() || Number(formEdit.targetVolume) <= 0) {
        err.targetVolume = "Target volume wajib lebih dari 0.";
      }
      if (!formEdit.satuan?.trim()) err.satuan = "Satuan wajib diisi.";
      if (!formEdit.targetAnggaran?.trim() || Number(formEdit.targetAnggaran) < 0) {
        err.targetAnggaran = "Pagu anggaran wajib diisi.";
      }
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setIsSaving(true);
    try {
      await onSimpanEdit(editingItem.id, {
        ...formEdit,
        kode: kodeTrim,
        nama: namaTrim,
        indikator: indikatorTrim,
      });
      setEditingItem(null);
    } finally {
      setIsSaving(false);
    }
  };

  const tabs: { id: FilterTipe; label: string; count: number }[] = [
    { id: "semua", label: "Semua", count: allData.length },
    { id: "program", label: "Program", count: allData.filter((d) => d.tipe === "program").length },
    { id: "kegiatan", label: "Kegiatan", count: allData.filter((d) => d.tipe === "kegiatan").length },
    { id: "subkegiatan", label: "Sub Kegiatan", count: allData.filter((d) => d.tipe === "subkegiatan").length },
    { id: "indikator", label: "Indikator", count: allData.filter((d) => d.tipe === "indikator").length },
  ];

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-slate-200">
        {/* HEADER */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-200">
          <div className="min-w-0 pr-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingItem
                ? `Edit ${LABEL_TIPE[editingItem.tipe]}`
                : "Kelola Master Data"}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {editingItem
                ? "Perbarui kode, nama, dan indikator data master."
                : "Cari, edit, hapus, atau nonaktifkan data Program, Kegiatan, Sub Kegiatan, dan Indikator."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-2xl leading-none cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            &times;
          </button>
        </div>

        {editingItem ? (
          /* ======================= FORM EDIT ======================= */
          <form onSubmit={handleSubmitEdit} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Kode {LABEL_TIPE[editingItem.tipe]} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formEdit.kode}
                  onChange={(e) => {
                    setFormEdit({ ...formEdit, kode: e.target.value });
                    setErrors((p) => ({ ...p, kode: "" }));
                  }}
                  className={inputClass}
                  autoFocus
                />
                {errors.kode && <p className="text-xs text-red-600 mt-1">{errors.kode}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nama {LABEL_TIPE[editingItem.tipe]} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formEdit.nama}
                  onChange={(e) => {
                    setFormEdit({ ...formEdit, nama: e.target.value });
                    setErrors((p) => ({ ...p, nama: "" }));
                  }}
                  className={inputClass}
                />
                {errors.nama && <p className="text-xs text-red-600 mt-1">{errors.nama}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Indikator / Tolok Ukur Kinerja <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formEdit.indikator}
                  onChange={(e) => {
                    setFormEdit({ ...formEdit, indikator: e.target.value });
                    setErrors((p) => ({ ...p, indikator: "" }));
                  }}
                  className={inputClass}
                />
                {errors.indikator && (
                  <p className="text-xs text-red-600 mt-1">{errors.indikator}</p>
                )}
              </div>

              {(editingItem.tipe === "subkegiatan" || editingItem.tipe === "indikator") && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Target Volume <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formEdit.targetVolume}
                      onChange={(e) => {
                        setFormEdit({ ...formEdit, targetVolume: e.target.value });
                        setErrors((p) => ({ ...p, targetVolume: "" }));
                      }}
                      className={inputClass}
                    />
                    {errors.targetVolume && (
                      <p className="text-xs text-red-600 mt-1">{errors.targetVolume}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Satuan <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formEdit.satuan}
                      onChange={(e) => {
                        setFormEdit({ ...formEdit, satuan: e.target.value });
                        setErrors((p) => ({ ...p, satuan: "" }));
                      }}
                      className={inputClass}
                    />
                    {errors.satuan && (
                      <p className="text-xs text-red-600 mt-1">{errors.satuan}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Pagu (Rp) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formEdit.targetAnggaran}
                      onChange={(e) => {
                        setFormEdit({ ...formEdit, targetAnggaran: e.target.value });
                        setErrors((p) => ({ ...p, targetAnggaran: "" }));
                      }}
                      className={inputClass}
                    />
                    {errors.targetAnggaran && (
                      <p className="text-xs text-red-600 mt-1">{errors.targetAnggaran}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50 rounded-b-2xl">
              <button
                type="button"
                onClick={cancelEdit}
                disabled={isSaving}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {isSaving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        ) : (
          /* ======================= DAFTAR SEMUA DATA ======================= */
          <>
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 space-y-3">
              {/* Filter Kategori */}
              <div className="flex flex-wrap gap-1.5">
                {tabs.map((tab) => {
                  const active = filterTipe === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterTipe(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#1D4ED8] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>

              {/* Search & Filter Bidang */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <svg
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                  </svg>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari berdasarkan kode, nama, atau indikator..."
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 bg-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <select
                  value={filterBidang}
                  onChange={(e) => setFilterBidang(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white outline-none focus:border-blue-500 cursor-pointer sm:w-48"
                >
                  <option value="">Semua Bidang</option>
                  {DAFTAR_BIDANG.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2.5">
              {filteredItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  {search.trim() || filterBidang || filterTipe !== "semua"
                    ? "Tidak ada data yang cocok dengan filter atau pencarian."
                    : "Belum ada data master tersimpan."}
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isNonaktif = item.isActive === false;
                  const induk = namaInduk(item);
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isNonaktif
                          ? "bg-slate-50 border-slate-200 opacity-80"
                          : "bg-white border-slate-200 hover:border-blue-200"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${BADGE_TIPE[item.tipe]}`}
                          >
                            {LABEL_TIPE[item.tipe]}
                          </span>
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {item.kode}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {namaBidang(item.bidang_id)}
                          </span>
                          {isNonaktif ? (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                              Nonaktif
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-800 mt-1.5">
                          {item.nama}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Indikator: {item.indikator}
                        </p>
                        {induk && (
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            Induk: {induk}
                          </p>
                        )}
                        {(item.tipe === "subkegiatan" || item.tipe === "indikator") && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Target: {item.targetVolume} {item.satuan} · Pagu: Rp{" "}
                            {Number(item.targetAnggaran || 0).toLocaleString("id-ID")}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                        >
                          Edit
                        </button>
                        {isNonaktif ? (
                          <button
                            type="button"
                            onClick={() => onToggleActive(item)}
                            className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition cursor-pointer"
                          >
                            Aktifkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestDelete(item)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition cursor-pointer"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Menampilkan {filteredItems.length} dari {allData.length} data
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-sm font-medium cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
