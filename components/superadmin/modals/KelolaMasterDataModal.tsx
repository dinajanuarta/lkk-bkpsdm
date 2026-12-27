"use client";

import { useState, useMemo } from "react";
import { MasterData, MasterDataTipe, Urusan } from "@/types/lkk";
import type { EditPayload } from "./MasterDataModal";

interface KelolaMasterDataModalProps {
  allData: MasterData[];
  urusans: Urusan[];
  onClose: () => void;
  onSimpanEdit: (id: string, payload: EditPayload) => Promise<void> | void;
  onRequestDelete: (item: MasterData) => void;
  onSimpanEditUrusan: (
    id: string,
    payload: { kode_urusan: string; nama_urusan: string }
  ) => Promise<void> | void;
  onRequestDeleteUrusan: (urusan: Urusan) => void;
}

type FilterTipe = "semua" | "urusan" | MasterDataTipe;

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
  urusans,
  onClose,
  onSimpanEdit,
  onRequestDelete,
  onSimpanEditUrusan,
  onRequestDeleteUrusan,
}: KelolaMasterDataModalProps) {
  const [filterTipe, setFilterTipe] = useState<FilterTipe>("semua");
  const [search, setSearch] = useState("");

  const [editingItem, setEditingItem] = useState<MasterData | null>(null);
  const [editingUrusan, setEditingUrusan] = useState<Urusan | null>(null);

  const [formEdit, setFormEdit] = useState<EditPayload>({
    kode: "",
    nama: "",
    indikator: "",
    targetVolume: "",
    satuan: "",
    targetAnggaran: "",
    realisasiAnggaran: "",
  });

  const [formEditUrusan, setFormEditUrusan] = useState({
    kode_urusan: "",
    nama_urusan: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const namaInduk = (item: MasterData): string | null => {
    if (!item.parent_id) return null;
    const parent = allData.find((d) => d.id === item.parent_id);
    return parent ? `${parent.kode} - ${parent.nama}` : null;
  };

  // Data Master selain Urusan.
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return [...allData]
      .filter((item) => {
        if (
          filterTipe !== "semua" &&
          filterTipe !== "urusan" &&
          item.tipe !== filterTipe
        ) {
          return false;
        }

        if (!q) return true;

        return (
          item.kode.toLowerCase().includes(q) ||
          item.nama.toLowerCase().includes(q) ||
          item.indikator.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.kode.localeCompare(b.kode, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [allData, filterTipe, search]);

  // Data Urusan diambil langsung dari props backend.
  const filteredUrusans = useMemo(() => {
    const q = search.trim().toLowerCase();

    return [...urusans]
      .filter((urusan) => {
        if (!q) return true;

        return (
          (urusan.kode ?? "").toLowerCase().includes(q) ||
          urusan.nama.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        (a.kode ?? "").localeCompare(b.kode ?? "", undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [urusans, search]);

  const startEdit = (item: MasterData) => {
    setEditingItem(item);
    setEditingUrusan(null);

    setFormEdit({
      kode: item.kode,
      nama: item.nama,
      indikator: item.indikator,
      targetVolume: item.targetVolume,
      satuan: item.satuan,
      targetAnggaran: item.targetAnggaran,
      realisasiAnggaran: item.realisasiAnggaran || "",
    });

    setErrors({});
  };

  const startEditUrusan = (urusan: Urusan) => {
    setEditingUrusan(urusan);
    setEditingItem(null);

    setFormEditUrusan({
      kode_urusan: urusan.kode ?? "",
      nama_urusan: urusan.nama,
    });

    setErrors({});
  };

  const cancelEdit = () => {
    setEditingItem(null);
    setEditingUrusan(null);
    setErrors({});
  };

 const handleSubmitEdit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!editingItem) return;

  const err: Record<string, string> = {};

  const perluDataMaster =
    editingItem.tipe !== "program" &&
    editingItem.tipe !== "kegiatan" &&
    editingItem.tipe !== "subkegiatan";

  const kodeTrim = (formEdit.kode ?? "").trim();
  const namaTrim = (formEdit.nama ?? "").trim();
  const indikatorTrim = (formEdit.indikator ?? "").trim();

  if (perluDataMaster) {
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
  }

  setErrors(err);
  if (Object.keys(err).length > 0) return;

  setIsSaving(true);

  try {
    await onSimpanEdit(editingItem.id, {
      ...formEdit,
      ...(perluDataMaster
        ? {
            kode: kodeTrim,
            nama: namaTrim,
            indikator: indikatorTrim,
          }
        : {}),
    });

    setEditingItem(null);
  } finally {
    setIsSaving(false);
  }
};

  const handleSubmitEditUrusan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUrusan) return;

    const err: Record<string, string> = {};
    const kodeTrim = formEditUrusan.kode_urusan.trim();
    const namaTrim = formEditUrusan.nama_urusan.trim();

    if (!kodeTrim) {
      err.kode_urusan = "Kode Urusan wajib diisi.";
    } else if (
      urusans.some(
        (u) =>
          u.id !== editingUrusan.id &&
          (u.kode ?? "").trim().toLowerCase() === kodeTrim.toLowerCase()
      )
    ) {
      err.kode_urusan = "Kode Urusan sudah dipakai.";
    }

    if (!namaTrim) {
      err.nama_urusan = "Nama Urusan wajib diisi.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setIsSaving(true);

    try {
      await onSimpanEditUrusan(editingUrusan.id, {
        kode_urusan: kodeTrim,
        nama_urusan: namaTrim,
      });

      setEditingUrusan(null);
    } finally {
      setIsSaving(false);
    }
  };

  const tabs: { id: FilterTipe; label: string; count: number }[] = [
    { id: "semua", label: "Semua", count: allData.length },
    { id: "urusan", label: "Urusan", count: urusans.length },
    {
      id: "program",
      label: "Program",
      count: allData.filter((d) => d.tipe === "program").length,
    },
    {
      id: "kegiatan",
      label: "Kegiatan",
      count: allData.filter((d) => d.tipe === "kegiatan").length,
    },
    {
      id: "subkegiatan",
      label: "Sub Kegiatan",
      count: allData.filter((d) => d.tipe === "subkegiatan").length,
    },
  ];

  const isEditing = Boolean(editingItem || editingUrusan);
  const totalFiltered =
    filterTipe === "urusan"
      ? filteredUrusans.length
      : filteredItems.length;

  const totalData =
    filterTipe === "urusan" ? urusans.length : allData.length;

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-slate-200">
        <div className="flex items-start justify-between px-4 sm:px-6 pt-5 pb-4 border-b border-slate-200">
          <div className="min-w-0 pr-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingUrusan
                ? "Edit Urusan"
                : editingItem
                  ? `Edit ${LABEL_TIPE[editingItem.tipe]}`
                  : "Kelola Master Data"}
            </h3>

            <p className="text-xs text-slate-500 mt-1">
              {editingUrusan
                ? "Perbarui kode dan nama Urusan."
                : editingItem
                  ? "Perbarui kode, nama, dan indikator data master."
                  : "Cari, edit, atau hapus data master."}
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

        {editingUrusan ? (
          <form
            onSubmit={handleSubmitEditUrusan}
            noValidate
            className="flex flex-col min-h-0"
          >
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Kode Urusan <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formEditUrusan.kode_urusan}
                  onChange={(e) => {
                    setFormEditUrusan({
                      ...formEditUrusan,
                      kode_urusan: e.target.value,
                    });
                    setErrors((p) => ({ ...p, kode_urusan: "" }));
                  }}
                  className={inputClass}
                  autoFocus
                />

                {errors.kode_urusan && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.kode_urusan}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nama Urusan <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formEditUrusan.nama_urusan}
                  onChange={(e) => {
                    setFormEditUrusan({
                      ...formEditUrusan,
                      nama_urusan: e.target.value,
                    });
                    setErrors((p) => ({ ...p, nama_urusan: "" }));
                  }}
                  className={inputClass}
                />

                {errors.nama_urusan && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.nama_urusan}
                  </p>
                )}
              </div>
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
        ) : editingItem ? (
          <form
            onSubmit={handleSubmitEdit}
            noValidate
            className="flex flex-col min-h-0"
          >
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Kode {LABEL_TIPE[editingItem.tipe]}{" "}
                  <span className="text-red-500">*</span>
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

                {errors.kode && (
                  <p className="text-xs text-red-600 mt-1">{errors.kode}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nama {LABEL_TIPE[editingItem.tipe]}{" "}
                  <span className="text-red-500">*</span>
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

                {errors.nama && (
                  <p className="text-xs text-red-600 mt-1">{errors.nama}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Indikator / Tolok Ukur Kinerja{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={formEdit.indikator}
                  onChange={(e) => {
                    setFormEdit({
                      ...formEdit,
                      indikator: e.target.value,
                    });
                    setErrors((p) => ({ ...p, indikator: "" }));
                  }}
                  className={inputClass}
                />

                {errors.indikator && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.indikator}
                  </p>
                )}
              </div>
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
          <>
            <div className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/70 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {tabs.map((tab) => {
                  const active = filterTipe === tab.id;

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setFilterTipe(tab.id);
                      }}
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
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-2.5">
              {totalFiltered === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  {search.trim() || filterTipe !== "semua"
                    ? "Tidak ada data yang cocok dengan filter atau pencarian."
                    : "Belum ada data master tersimpan."}
                </div>
              ) : filterTipe === "urusan" ? (
                filteredUrusans.map((urusan) => (
                  <div
                    key={urusan.id}
                    className="p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border-slate-200 hover:border-blue-200"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
                          Urusan
                        </span>

                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {urusan.kode || "-"}
                        </span>

                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                          Aktif
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 mt-1.5">
                        {urusan.nama}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditUrusan(urusan)}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => onRequestDeleteUrusan(urusan)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                filteredItems.map((item) => {
                  const induk = namaInduk(item);

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border-slate-200 hover:border-blue-200"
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

                          {item.isActive === false ? (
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
                        {/* TEKS TARGET/PAGU SUDAH DIHAPUS DARI SINI */}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Menampilkan {totalFiltered} dari {totalData} data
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