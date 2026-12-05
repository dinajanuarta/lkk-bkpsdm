"use client";

import { useState } from "react";
import { MasterData } from "@/types/lkk";
import { DAFTAR_BIDANG, DAFTAR_URUSAN, cocokUrusan } from "@/lib/constants";

// ---------- Tipe data yang dikirim ke halaman ----------
export interface ItemBaru {
  kode: string;
  nama: string;
  indikator: string;
}

export interface SubBaru extends ItemBaru {
  targetVolume: string;
  satuan: string;
  targetAnggaran: string;
}

export interface TambahPayload {
  bidang_id: string;
  urusan_id: string;
  programId: string | null;      // program yang sudah ada
  programBaru: ItemBaru | null;  // atau program baru
  kegiatanId: string | null;
  kegiatanBaru: ItemBaru | null;
  subBaru: SubBaru | null;
}

export interface EditPayload {
  kode: string;
  nama: string;
  indikator: string;
  targetVolume?: string;
  satuan?: string;
  targetAnggaran?: string;
}

interface MasterDataModalProps {
  mode: "tambah" | "edit";
  dataList: MasterData[];
  editItem?: MasterData | null;
  defaults?: { bidang_id: string; urusan_id: string; programId: string; kegiatanId: string };
  onClose: () => void;
  onSimpanTambah: (payload: TambahPayload) => void;
  onSimpanEdit: (id: string, payload: EditPayload) => void;
}

const BARU = "__baru__";

type Errors = Record<string, string>;

const inputClass =
  "w-full border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 outline-none bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed";

const NAMA_TIPE: Record<string, string> = {
  program: "Program",
  kegiatan: "Kegiatan",
  subkegiatan: "Sub Kegiatan",
};

// ============================================================
// MENGURAI SATU BARIS "kode - nama - indikator"
// ============================================================
// Pemisah antar bagian adalah " - " (spasi, strip, spasi).
// 1. Bagian pertama = kode (angka dan titik).
// 2. Bagian terakhir = indikator, bagian di antaranya = nama.
// 3. Bila hanya ada satu pemisah (nama dan indikator menyatu), indikator dicari mulai
//    dari kata "Jumlah" atau "Persentase" pertama setelah nama.
const uraiBaris = (teks: string): { hasil?: ItemBaru; error?: string } => {
  const bersih = teks.trim().replace(/\s+/g, " ");
  if (!bersih) return { error: "Wajib diisi." };

  const bagian = bersih.split(/\s[-–—]\s/);
  if (bagian.length < 2) {
    return { error: "Gunakan format: kode - nama - indikator." };
  }

  const kode = bagian[0].trim();
  if (!/^[\d.]+$/.test(kode)) {
    return { error: "Kode harus di awal dan berupa angka dan titik, mis. 5.03.01.2.06." };
  }

  let nama = "";
  let indikator = "";

  if (bagian.length >= 3) {
    indikator = bagian[bagian.length - 1].trim();
    nama = bagian.slice(1, -1).join(" - ").trim();
  } else {
    const sisa = bagian[1].trim();
    const posisi = sisa.search(/\s(?:Jumlah|Persentase)\s/);
    if (posisi > 0) {
      nama = sisa.slice(0, posisi).trim();
      indikator = sisa.slice(posisi).trim();
    } else {
      return { error: "Pisahkan nama dan indikator dengan \" - \"." };
    }
  }

  if (!nama || !indikator) return { error: "Nama dan indikator wajib ada." };
  return { hasil: { kode, nama, indikator } };
};

function Label({ children, wajib, opsional }: { children: React.ReactNode; wajib?: boolean; opsional?: boolean }) {
  return (
    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
      {children}
      {wajib && <span className="text-red-500"> *</span>}
      {opsional && <span className="text-xs font-normal text-slate-400"> (opsional)</span>}
    </label>
  );
}

function Pesan({ teks }: { teks?: string }) {
  return teks ? <p className="text-xs text-red-600 mt-1">{teks}</p> : null;
}

export default function MasterDataModal({
  mode,
  dataList,
  editItem,
  defaults,
  onClose,
  onSimpanTambah,
  onSimpanEdit,
}: MasterDataModalProps) {
  const isEdit = mode === "edit" && !!editItem;
  const [errors, setErrors] = useState<Errors>({});

  // ---------- State mode TAMBAH ----------
  const [bidangId, setBidangId] = useState(defaults?.bidang_id ?? "");
  const [urusanId, setUrusanId] = useState(defaults?.urusan_id ?? "");
  const [programPilih, setProgramPilih] = useState(defaults?.programId ?? "");
  const [kegiatanPilih, setKegiatanPilih] = useState(defaults?.kegiatanId ?? "");
  const [programTeks, setProgramTeks] = useState("");
  const [kegiatanTeks, setKegiatanTeks] = useState("");
  const [subTeks, setSubTeks] = useState("");
  const [subTarget, setSubTarget] = useState({ targetVolume: "", satuan: "", targetAnggaran: "" });

  // ---------- State mode EDIT ----------
  const [formEdit, setFormEdit] = useState<EditPayload>({
    kode: editItem?.kode ?? "",
    nama: editItem?.nama ?? "",
    indikator: editItem?.indikator ?? "",
    targetVolume: editItem?.targetVolume ?? "",
    satuan: editItem?.satuan ?? "",
    targetAnggaran: editItem?.targetAnggaran ?? "",
  });

  // ---------- Turunan data untuk pilihan dropdown ----------
  const programList = dataList.filter(
    d => d.tipe === "program" && d.bidang_id === bidangId && cocokUrusan(d, urusanId)
  );
  const programIsBaru = programPilih === BARU;
  const programTerpilih = programPilih && !programIsBaru ? programList.find(p => p.id === programPilih) : undefined;

  const kegiatanList = programTerpilih
    ? dataList.filter(d => d.tipe === "kegiatan" && d.parent_id === programTerpilih.id)
    : [];
  const kegiatanIsBaru = kegiatanPilih === BARU;
  const kegiatanTerpilih = kegiatanPilih && !kegiatanIsBaru ? kegiatanList.find(k => k.id === kegiatanPilih) : undefined;

  const tampilKegiatan = !!programTerpilih || programIsBaru;
  const tampilSub = !!kegiatanTerpilih || kegiatanIsBaru;

  const hapusError = (...kunci: string[]) =>
    setErrors(prev => {
      const next = { ...prev };
      kunci.forEach(k => delete next[k]);
      delete next.umum;
      return next;
    });

  const kodeSudahAda = (tipe: string, kode: string, kecualiId?: string) =>
    dataList.some(d => d.tipe === tipe && d.id !== kecualiId && d.kode.trim().toLowerCase() === kode.trim().toLowerCase());

  // ---------- Simpan: TAMBAH ----------
  const handleSubmitTambah = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};

    if (!bidangId) err.bidang = "Pilih bidang.";
    if (!urusanId) err.urusan = "Pilih urusan.";
    if (!programPilih) err.program = "Pilih program yang ada atau tambah program baru.";

    // Program baru
    let programHasil: ItemBaru | null = null;
    if (programIsBaru) {
      const u = uraiBaris(programTeks);
      if (u.error || !u.hasil) err.programTeks = u.error ?? "Format tidak valid.";
      else if (kodeSudahAda("program", u.hasil.kode)) err.programTeks = "Kode program sudah dipakai.";
      else programHasil = u.hasil;
    }

    // Kegiatan baru
    let kegiatanHasil: ItemBaru | null = null;
    if (tampilKegiatan && kegiatanIsBaru) {
      const u = uraiBaris(kegiatanTeks);
      if (u.error || !u.hasil) err.kegiatanTeks = u.error ?? "Format tidak valid.";
      else if (kodeSudahAda("kegiatan", u.hasil.kode)) err.kegiatanTeks = "Kode kegiatan sudah dipakai.";
      else kegiatanHasil = u.hasil;
    }

    // Sub kegiatan baru (wajib bila kegiatan yang dipilih sudah ada, karena kalau tidak tidak ada yang ditambahkan)
    const subTerisi = subTeks.trim() !== "" || Object.values(subTarget).some(v => v.trim() !== "");
    const subWajib = !!kegiatanTerpilih || subTerisi;
    let subHasil: ItemBaru | null = null;
    if (tampilSub && subWajib) {
      const u = uraiBaris(subTeks);
      if (u.error || !u.hasil) err.subTeks = u.error ?? "Format tidak valid.";
      else if (kodeSudahAda("subkegiatan", u.hasil.kode)) err.subTeks = "Kode sub kegiatan sudah dipakai.";
      else subHasil = u.hasil;

      if (!subTarget.targetVolume.trim() || Number(subTarget.targetVolume) <= 0) err.subTargetVolume = "Target volume wajib diisi.";
      if (!subTarget.satuan.trim()) err.subSatuan = "Satuan wajib diisi.";
      if (!subTarget.targetAnggaran.trim() || Number(subTarget.targetAnggaran) < 0) err.subTargetAnggaran = "Pagu wajib diisi.";
    }

    // Program yang sudah ada tapi tidak ada yang baru ditambahkan
    if (programTerpilih && !kegiatanIsBaru && !subTerisi && !kegiatanTerpilih) {
      err.umum = "Belum ada data baru. Pilih \"+ Tambah kegiatan baru\" atau isi sub kegiatan pada kegiatan yang ada.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    onSimpanTambah({
      bidang_id: bidangId,
      urusan_id: urusanId,
      programId: programTerpilih ? programTerpilih.id : null,
      programBaru: programHasil,
      kegiatanId: kegiatanTerpilih ? kegiatanTerpilih.id : null,
      kegiatanBaru: kegiatanHasil,
      subBaru: subHasil
        ? {
            ...subHasil,
            targetVolume: subTarget.targetVolume.trim(),
            satuan: subTarget.satuan.trim(),
            targetAnggaran: subTarget.targetAnggaran.trim(),
          }
        : null,
    });
    onClose();
  };

  // ---------- Simpan: EDIT ----------
  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    const err: Errors = {};

    if (!formEdit.kode.trim()) err.kode = "Kode wajib diisi.";
    else if (kodeSudahAda(editItem.tipe, formEdit.kode, editItem.id)) err.kode = "Kode sudah dipakai.";
    if (!formEdit.nama.trim()) err.nama = "Nama wajib diisi.";
    if (!formEdit.indikator.trim()) err.indikator = "Indikator wajib diisi.";

    if (editItem.tipe === "subkegiatan") {
      if (!formEdit.targetVolume?.trim() || Number(formEdit.targetVolume) <= 0) err.targetVolume = "Target volume wajib diisi.";
      if (!formEdit.satuan?.trim()) err.satuan = "Satuan wajib diisi.";
      if (!formEdit.targetAnggaran?.trim() || Number(formEdit.targetAnggaran) < 0) err.targetAnggaran = "Pagu wajib diisi.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    onSimpanEdit(editItem.id, {
      ...formEdit,
      kode: formEdit.kode.trim(),
      nama: formEdit.nama.trim(),
      indikator: formEdit.indikator.trim(),
    });
    onClose();
  };

  // ---------- Kolom isian gabungan "kode - nama - indikator" ----------
  const renderInputGabungan = (
    nilai: string,
    ubah: (v: string) => void,
    kunciError: string,
    placeholder: string
  ) => {
    const hasilUrai = nilai.trim() ? uraiBaris(nilai) : null;
    return (
      <div className="mt-3">
        <textarea
          rows={2}
          value={nilai}
          onChange={(e) => { ubah(e.target.value); hapusError(kunciError); }}
          placeholder={placeholder}
          className={`${inputClass} resize-none`}
        />
        <Pesan teks={errors[kunciError]} />
        {hasilUrai && !errors[kunciError] && (
          hasilUrai.hasil ? (
            <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-600">Kode:</span> {hasilUrai.hasil.kode}
              {" · "}
              <span className="font-semibold text-slate-600">Nama:</span> {hasilUrai.hasil.nama}
              {" · "}
              <span className="font-semibold text-slate-600">Indikator:</span> {hasilUrai.hasil.indikator}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-amber-600">{hasilUrai.error}</p>
          )
        )}
      </div>
    );
  };

  const judul = isEdit ? `Edit ${NAMA_TIPE[editItem!.tipe]}` : "Tambah program & indikator";
  const subjudul = isEdit
    ? "Perbarui kode, nama, dan indikator."
    : "Lengkapi hierarki perencanaan dan indikator yang akan ditambahkan.";

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col">
        {/* HEADER */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{judul}</h3>
            <p className="text-xs text-slate-500 mt-1">{subjudul}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-2xl leading-none cursor-pointer"
            aria-label="Tutup"
          >
            &times;
          </button>
        </div>

        {isEdit ? (
          /* ======================= FORM EDIT ======================= */
          <form onSubmit={handleSubmitEdit} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              <div>
                <Label wajib>Kode {NAMA_TIPE[editItem!.tipe]}</Label>
                <input
                  type="text"
                  value={formEdit.kode}
                  onChange={(e) => { setFormEdit({ ...formEdit, kode: e.target.value }); hapusError("kode"); }}
                  className={inputClass}
                  autoFocus
                />
                <Pesan teks={errors.kode} />
              </div>
              <div>
                <Label wajib>Nama {NAMA_TIPE[editItem!.tipe]}</Label>
                <input
                  type="text"
                  value={formEdit.nama}
                  onChange={(e) => { setFormEdit({ ...formEdit, nama: e.target.value }); hapusError("nama"); }}
                  className={inputClass}
                />
                <Pesan teks={errors.nama} />
              </div>
              <div>
                <Label wajib>Indikator / Tolok Ukur Kinerja</Label>
                <input
                  type="text"
                  value={formEdit.indikator}
                  onChange={(e) => { setFormEdit({ ...formEdit, indikator: e.target.value }); hapusError("indikator"); }}
                  className={inputClass}
                />
                <Pesan teks={errors.indikator} />
              </div>

              {editItem!.tipe === "subkegiatan" && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label wajib>Target Volume</Label>
                    <input
                      type="number"
                      value={formEdit.targetVolume}
                      onChange={(e) => { setFormEdit({ ...formEdit, targetVolume: e.target.value }); hapusError("targetVolume"); }}
                      className={inputClass}
                    />
                    <Pesan teks={errors.targetVolume} />
                  </div>
                  <div>
                    <Label wajib>Satuan</Label>
                    <input
                      type="text"
                      value={formEdit.satuan}
                      onChange={(e) => { setFormEdit({ ...formEdit, satuan: e.target.value }); hapusError("satuan"); }}
                      className={inputClass}
                    />
                    <Pesan teks={errors.satuan} />
                  </div>
                  <div>
                    <Label wajib>Pagu (Rp)</Label>
                    <input
                      type="number"
                      value={formEdit.targetAnggaran}
                      onChange={(e) => { setFormEdit({ ...formEdit, targetAnggaran: e.target.value }); hapusError("targetAnggaran"); }}
                      className={inputClass}
                    />
                    <Pesan teks={errors.targetAnggaran} />
                  </div>
                </div>
              )}

              {editItem!.tipe !== "subkegiatan" && (
                <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-slate-600">
                  Anggaran {NAMA_TIPE[editItem!.tipe].toLowerCase()} dihitung otomatis dari jumlah sub kegiatan di bawahnya.
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">* Wajib diisi</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">
                  ✓ Simpan
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* ======================= FORM TAMBAH ======================= */
          <form onSubmit={handleSubmitTambah} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-5 overflow-y-auto">
              {/* Bidang */}
              <div>
                <Label wajib>Bidang</Label>
                <select
                  value={bidangId}
                  onChange={(e) => {
                    setBidangId(e.target.value);
                    setProgramPilih("");
                    setKegiatanPilih("");
                    hapusError("bidang", "program");
                  }}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">Pilih bidang</option>
                  {DAFTAR_BIDANG.map((b) => (
                    <option key={b.id} value={b.id}>{b.nama}</option>
                  ))}
                </select>
                <Pesan teks={errors.bidang} />
              </div>

              {/* Urusan */}
              <div>
                <Label wajib>Urusan</Label>
                <select
                  value={urusanId}
                  onChange={(e) => {
                    setUrusanId(e.target.value);
                    setProgramPilih("");
                    setKegiatanPilih("");
                    hapusError("urusan", "program");
                  }}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">Pilih urusan</option>
                  {DAFTAR_URUSAN.map((u) => (
                    <option key={u.id} value={u.id}>{u.id} - {u.nama}</option>
                  ))}
                </select>
                <Pesan teks={errors.urusan} />
              </div>

              {/* Program */}
              <div>
                <Label wajib>Program dan indikator</Label>
                <select
                  value={programPilih}
                  disabled={!bidangId || !urusanId}
                  onChange={(e) => {
                    setProgramPilih(e.target.value);
                    setKegiatanPilih("");
                    hapusError("program");
                  }}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">
                    {!bidangId || !urusanId ? "Pilih bidang dan urusan terlebih dahulu" : "Pilih program"}
                  </option>
                  {programList.map((p) => (
                    <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
                  ))}
                  <option value={BARU}>+ Tambah program baru</option>
                </select>
                <Pesan teks={errors.program} />
                {programIsBaru &&
                  renderInputGabungan(
                    programTeks,
                    setProgramTeks,
                    "programTeks",
                    "kode - nama program - indikator program"
                  )}
              </div>

              {/* Kegiatan */}
              {tampilKegiatan && (
                <div>
                  <Label wajib={!programIsBaru} opsional={programIsBaru}>Kegiatan dan indikator</Label>
                  <select
                    value={kegiatanPilih}
                    onChange={(e) => {
                      setKegiatanPilih(e.target.value);
                      hapusError("kegiatan");
                    }}
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="">{programIsBaru ? "Tidak menambah kegiatan" : "Pilih kegiatan"}</option>
                    {kegiatanList.map((k) => (
                      <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
                    ))}
                    <option value={BARU}>+ Tambah kegiatan baru</option>
                  </select>
                  {kegiatanIsBaru &&
                    renderInputGabungan(
                      kegiatanTeks,
                      setKegiatanTeks,
                      "kegiatanTeks",
                      "kode - nama kegiatan - indikator kegiatan"
                    )}
                </div>
              )}

              {/* Sub Kegiatan */}
              {tampilSub && (
                <div>
                  <Label wajib={!kegiatanIsBaru} opsional={kegiatanIsBaru}>Sub Kegiatan dan indikator</Label>
                  {renderInputGabungan(
                    subTeks,
                    setSubTeks,
                    "subTeks",
                    "kode - nama sub kegiatan - indikator sub kegiatan"
                  )}
                  <div className="grid grid-cols-3 gap-3 mt-3">
                    <div>
                      <input
                        type="number"
                        value={subTarget.targetVolume}
                        onChange={(e) => { setSubTarget({ ...subTarget, targetVolume: e.target.value }); hapusError("subTargetVolume"); }}
                        placeholder="Target volume"
                        className={inputClass}
                      />
                      <Pesan teks={errors.subTargetVolume} />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={subTarget.satuan}
                        onChange={(e) => { setSubTarget({ ...subTarget, satuan: e.target.value }); hapusError("subSatuan"); }}
                        placeholder="Satuan"
                        className={inputClass}
                      />
                      <Pesan teks={errors.subSatuan} />
                    </div>
                    <div>
                      <input
                        type="number"
                        value={subTarget.targetAnggaran}
                        onChange={(e) => { setSubTarget({ ...subTarget, targetAnggaran: e.target.value }); hapusError("subTargetAnggaran"); }}
                        placeholder="Pagu (Rp)"
                        className={inputClass}
                      />
                      <Pesan teks={errors.subTargetAnggaran} />
                    </div>
                  </div>
                </div>
              )}

              {errors.umum && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {errors.umum}
                </div>
              )}

              <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-slate-600 flex gap-2">
                <span className="text-[#1D4ED8] font-bold">ⓘ</span>
                <span>
                  Pilih bidang dan urusan terlebih dahulu untuk menyesuaikan pilihan berikutnya.
                  Isi program, kegiatan, dan sub kegiatan baru dalam satu baris dengan format
                  {" "}<span className="font-semibold">kode - nama - indikator</span>.
                </span>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">* Wajib diisi</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-5 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">
                  ✓ Simpan
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}