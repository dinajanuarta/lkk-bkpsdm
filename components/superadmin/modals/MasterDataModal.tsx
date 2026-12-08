"use client";

import { useState } from "react";
import { MasterData, MasterDataKategori } from "@/types/lkk";
import { DAFTAR_URUSAN, cocokUrusan } from "@/lib/constants";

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

export interface IndikatorBaru {
  subkegiatanId: string;
  kode: string;
  indikator: string;
  targetVolume: string;
  satuan: string;
  targetAnggaran: string;
}

export interface TambahPayload {
  bidang_id: string;
  urusan_id: string;
  programId: string | null;
  programBaru: ItemBaru | null;
  kegiatanId: string | null;
  kegiatanBaru: ItemBaru | null;
  subBaru: SubBaru | null;
  indikatorBaru?: IndikatorBaru | null;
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
  tambahTipe?: MasterDataKategori;
  dataList: MasterData[];
  editItem?: MasterData | null;
  defaults?: {
    bidang_id: string;
    urusan_id: string;
    programId: string;
    kegiatanId: string;
    subkegiatanId?: string;
  };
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
  indikator: "Indikator",
};

function Label({ children, wajib, opsional }: { children: React.ReactNode; wajib?: boolean; opsional?: boolean }) {
  return (
    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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
  tambahTipe,
  dataList,
  editItem,
  defaults,
  onClose,
  onSimpanTambah,
  onSimpanEdit,
}: MasterDataModalProps) {
  const isEdit = mode === "edit" && !!editItem;
  const isTambahIndikator = mode === "tambah" && tambahTipe === "indikator";
  const [errors, setErrors] = useState<Errors>({});

  // ---------- State mode TAMBAH ----------
  const [urusanId, setUrusanId] = useState(defaults?.urusan_id ?? "");
  const [programPilih, setProgramPilih] = useState(
    tambahTipe === "program" ? BARU : (defaults?.programId ?? "")
  );
  const [kegiatanPilih, setKegiatanPilih] = useState(
    tambahTipe === "kegiatan" ? BARU : (defaults?.kegiatanId ?? "")
  );

  // State Terpisah: Program Baru
  const [pKode, setPKode] = useState("");
  const [pNama, setPNama] = useState("");
  const [pIndikator, setPIndikator] = useState("");

  // State Terpisah: Kegiatan Baru
  const [kKode, setKKode] = useState("");
  const [kNama, setKNama] = useState("");
  const [kIndikator, setKIndikator] = useState("");

  // State Terpisah: Sub Kegiatan Baru
  const [sKode, setSKode] = useState("");
  const [sNama, setSNama] = useState("");
  const [sIndikator, setSIndikator] = useState("");
  const [subTarget, setSubTarget] = useState({ targetVolume: "", satuan: "", targetAnggaran: "" });

  // ---------- State mode TAMBAH INDIKATOR ----------
  const subInduk = defaults?.subkegiatanId
    ? dataList.find((d) => d.id === defaults.subkegiatanId)
    : undefined;
  const [indikatorForm, setIndikatorForm] = useState({
    kode: subInduk ? `${subInduk.kode}` : "",
    indikator: "",
    targetVolume: "",
    satuan: "",
    targetAnggaran: "0",
  });

  // ---------- State mode EDIT ----------
  const [formEdit, setFormEdit] = useState<EditPayload>({
    kode: editItem?.kode ?? "",
    nama: editItem?.nama ?? "",
    indikator: editItem?.indikator ?? "",
    targetVolume: editItem?.targetVolume ?? "",
    satuan: editItem?.satuan ?? "",
    targetAnggaran: editItem?.targetAnggaran ?? "",
  });

  // ---------- Turunan data ----------
  const programList = dataList.filter(
    d => d.tipe === "program" && d.isActive !== false && cocokUrusan(d, urusanId)
  );
  const programIsBaru = programPilih === BARU;
  const programTerpilih = programPilih && !programIsBaru ? programList.find(p => p.id === programPilih) : undefined;

  const kegiatanList = programTerpilih
    ? dataList.filter(d => d.tipe === "kegiatan" && d.isActive !== false && d.parent_id === programTerpilih.id)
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

  // ---------- Simpan: TAMBAH INDIKATOR ----------
  const handleSubmitTambahIndikator = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};
    if (!subInduk) err.umum = "Sub kegiatan induk tidak ditemukan.";
    if (!indikatorForm.kode.trim()) err.indKode = "Kode indikator wajib diisi.";
    if (!indikatorForm.indikator.trim()) err.indNama = "Indikator wajib diisi.";
    if (!indikatorForm.targetVolume.trim() || Number(indikatorForm.targetVolume) <= 0) {
      err.indTargetVolume = "Target volume wajib lebih dari 0.";
    }
    if (!indikatorForm.satuan.trim()) err.indSatuan = "Satuan wajib diisi.";
    if (indikatorForm.targetAnggaran.trim() === "" || Number(indikatorForm.targetAnggaran) < 0) {
      err.indTargetAnggaran = "Pagu wajib diisi (minimal 0).";
    }

    setErrors(err);
    if (Object.keys(err).length > 0 || !subInduk) return;

    onSimpanTambah({
      bidang_id: subInduk.bidang_id, // Ambil dari induk
      urusan_id: defaults?.urusan_id ?? "",
      programId: defaults?.programId || null,
      programBaru: null,
      kegiatanId: subInduk.parent_id,
      kegiatanBaru: null,
      subBaru: null,
      indikatorBaru: {
        subkegiatanId: subInduk.id,
        kode: indikatorForm.kode.trim(),
        indikator: indikatorForm.indikator.trim(),
        targetVolume: indikatorForm.targetVolume.trim(),
        satuan: indikatorForm.satuan.trim(),
        targetAnggaran: indikatorForm.targetAnggaran.trim(),
      },
    });
    onClose();
  };

  // ---------- Simpan: TAMBAH ----------
  const handleSubmitTambah = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};

    if (!urusanId) err.urusan = "Pilih urusan.";

    // Program baru
    let programHasil: ItemBaru | null = null;
    if (programIsBaru) {
      if (!pKode.trim()) err.pKode = "Kode program wajib diisi.";
      else if (!pNama.trim()) err.pNama = "Nama program wajib diisi.";
      else if (!pIndikator.trim()) err.pIndikator = "Indikator program wajib diisi.";
      else if (kodeSudahAda("program", pKode)) err.pKode = "Kode program sudah dipakai.";
      else programHasil = { kode: pKode.trim(), nama: pNama.trim(), indikator: pIndikator.trim() };
    }

    // Kegiatan baru
    let kegiatanHasil: ItemBaru | null = null;
    if (tampilKegiatan && kegiatanIsBaru) {
      if (!kKode.trim()) err.kKode = "Kode kegiatan wajib diisi.";
      else if (!kNama.trim()) err.kNama = "Nama kegiatan wajib diisi.";
      else if (!kIndikator.trim()) err.kIndikator = "Indikator kegiatan wajib diisi.";
      else if (kodeSudahAda("kegiatan", kKode)) err.kKode = "Kode kegiatan sudah dipakai.";
      else kegiatanHasil = { kode: kKode.trim(), nama: kNama.trim(), indikator: kIndikator.trim() };
    }

    // Sub kegiatan baru
    const subTerisi = sKode.trim() !== "" || sNama.trim() !== "" || sIndikator.trim() !== "";
    const subWajib = !!kegiatanTerpilih || subTerisi;
    let subHasil: ItemBaru | null = null;
    
    if (tampilSub && subWajib) {
      if (!sKode.trim()) err.sKode = "Kode sub kegiatan wajib diisi.";
      else if (!sNama.trim()) err.sNama = "Nama sub kegiatan wajib diisi.";
      else if (!sIndikator.trim()) err.sIndikator = "Indikator sub kegiatan wajib diisi.";
      else if (kodeSudahAda("subkegiatan", sKode)) err.sKode = "Kode sub kegiatan sudah dipakai.";
      else subHasil = { kode: sKode.trim(), nama: sNama.trim(), indikator: sIndikator.trim() };

      if (!subTarget.targetVolume.trim() || Number(subTarget.targetVolume) <= 0) err.subTargetVolume = "Target volume wajib diisi.";
      if (!subTarget.satuan.trim()) err.subSatuan = "Satuan wajib diisi.";
      if (!subTarget.targetAnggaran.trim() || Number(subTarget.targetAnggaran) < 0) err.subTargetAnggaran = "Pagu wajib diisi.";
    }

    if (programTerpilih && !kegiatanIsBaru && !subTerisi && !kegiatanTerpilih) {
      err.umum = "Belum ada data baru. Pilih \"+ Tambah kegiatan baru\" atau isi sub kegiatan.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    onSimpanTambah({
      bidang_id: "BID001", // Hardcode Bidang Sekretariat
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
    else if (editItem.tipe !== "indikator" && kodeSudahAda(editItem.tipe, formEdit.kode, editItem.id)) {
      err.kode = "Kode sudah dipakai.";
    }
    if (!formEdit.nama.trim()) err.nama = "Nama wajib diisi.";
    if (!formEdit.indikator.trim()) err.indikator = "Indikator wajib diisi.";

    if (editItem.tipe === "subkegiatan" || editItem.tipe === "indikator") {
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

  const judul = isEdit
    ? `Edit ${NAMA_TIPE[editItem!.tipe]}`
    : isTambahIndikator
      ? "Tambah Indikator"
      : tambahTipe
        ? `Tambah ${NAMA_TIPE[tambahTipe]}`
        : "Tambah program & indikator";

  const subjudul = isEdit
    ? "Perbarui kode, nama, dan indikator."
    : isTambahIndikator
      ? `Tambahkan indikator kinerja di bawah sub kegiatan ${subInduk?.nama || ""}.`
      : "Lengkapi form di bawah untuk menambahkan data.";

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

              {(editItem!.tipe === "subkegiatan" || editItem!.tipe === "indikator") && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label wajib>Target Vol</Label>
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
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50 rounded-b-2xl">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">
                Simpan
              </button>
            </div>
          </form>
        ) : isTambahIndikator ? (
          /* ======================= FORM TAMBAH INDIKATOR ======================= */
          <form onSubmit={handleSubmitTambahIndikator} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              {subInduk && (
                <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-slate-700">
                  <span className="font-semibold text-[#1D4ED8]">Sub Kegiatan Induk:</span>{" "}
                  {subInduk.kode} - {subInduk.nama}
                </div>
              )}
              <div>
                <Label wajib>Kode Indikator</Label>
                <input
                  type="text"
                  value={indikatorForm.kode}
                  onChange={(e) => { setIndikatorForm({ ...indikatorForm, kode: e.target.value }); hapusError("indKode"); }}
                  className={inputClass}
                />
                <Pesan teks={errors.indKode} />
              </div>
              <div>
                <Label wajib>Nama / Tolok Ukur Indikator</Label>
                <input
                  type="text"
                  value={indikatorForm.indikator}
                  onChange={(e) => { setIndikatorForm({ ...indikatorForm, indikator: e.target.value }); hapusError("indNama"); }}
                  className={inputClass}
                />
                <Pesan teks={errors.indNama} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label wajib>Target Vol</Label>
                  <input type="number" value={indikatorForm.targetVolume} onChange={(e) => { setIndikatorForm({ ...indikatorForm, targetVolume: e.target.value }); hapusError("indTargetVolume"); }} className={inputClass} />
                  <Pesan teks={errors.indTargetVolume} />
                </div>
                <div>
                  <Label wajib>Satuan</Label>
                  <input type="text" value={indikatorForm.satuan} onChange={(e) => { setIndikatorForm({ ...indikatorForm, satuan: e.target.value }); hapusError("indSatuan"); }} className={inputClass} />
                  <Pesan teks={errors.indSatuan} />
                </div>
                <div>
                  <Label wajib>Pagu (Rp)</Label>
                  <input type="number" value={indikatorForm.targetAnggaran} onChange={(e) => { setIndikatorForm({ ...indikatorForm, targetAnggaran: e.target.value }); hapusError("indTargetAnggaran"); }} className={inputClass} />
                  <Pesan teks={errors.indTargetAnggaran} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-400">* Wajib diisi</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">Simpan</button>
              </div>
            </div>
          </form>
        ) : (
          /* ======================= FORM TAMBAH HIERARKI ======================= */
          <form onSubmit={handleSubmitTambah} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-5 overflow-y-auto">
              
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
              <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                <Label wajib>Program</Label>
                <select
                  value={programPilih}
                  disabled={!urusanId}
                  onChange={(e) => {
                    setProgramPilih(e.target.value);
                    setKegiatanPilih("");
                    hapusError("program");
                  }}
                  className={`${inputClass} cursor-pointer mb-3`}
                >
                  <option value="">
                    {!urusanId ? "Pilih urusan terlebih dahulu" : "Pilih program"}
                  </option>
                  {programList.map((p) => (
                    <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
                  ))}
                  <option value={BARU}>+ Tambah program baru</option>
                </select>
                <Pesan teks={errors.program} />

                {programIsBaru && (
                  <div className="space-y-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div>
                      <Label wajib>Kode Program</Label>
                      <input type="text" value={pKode} onChange={(e) => { setPKode(e.target.value); hapusError("pKode"); }} placeholder="Contoh: 5.03.01" className={inputClass} />
                      <Pesan teks={errors.pKode} />
                    </div>
                    <div>
                      <Label wajib>Nama Program</Label>
                      <input type="text" value={pNama} onChange={(e) => { setPNama(e.target.value); hapusError("pNama"); }} placeholder="Contoh: PROGRAM PENUNJANG..." className={inputClass} />
                      <Pesan teks={errors.pNama} />
                    </div>
                    <div>
                      <Label wajib>Indikator Program</Label>
                      <input type="text" value={pIndikator} onChange={(e) => { setPIndikator(e.target.value); hapusError("pIndikator"); }} placeholder="Contoh: Persentase capaian..." className={inputClass} />
                      <Pesan teks={errors.pIndikator} />
                    </div>
                  </div>
                )}
              </div>

              {/* Kegiatan */}
              {tampilKegiatan && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label wajib={!programIsBaru} opsional={programIsBaru}>Kegiatan</Label>
                  <select
                    value={kegiatanPilih}
                    onChange={(e) => {
                      setKegiatanPilih(e.target.value);
                      hapusError("kegiatan");
                    }}
                    className={`${inputClass} cursor-pointer mb-3`}
                  >
                    <option value="">{programIsBaru ? "Tidak menambah kegiatan" : "Pilih kegiatan"}</option>
                    {kegiatanList.map((k) => (
                      <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
                    ))}
                    <option value={BARU}>+ Tambah kegiatan baru</option>
                  </select>

                  {kegiatanIsBaru && (
                    <div className="space-y-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                      <div>
                        <Label wajib>Kode Kegiatan</Label>
                        <input type="text" value={kKode} onChange={(e) => { setKKode(e.target.value); hapusError("kKode"); }} placeholder="Contoh: 5.03.01.2.01" className={inputClass} />
                        <Pesan teks={errors.kKode} />
                      </div>
                      <div>
                        <Label wajib>Nama Kegiatan</Label>
                        <input type="text" value={kNama} onChange={(e) => { setKNama(e.target.value); hapusError("kNama"); }} placeholder="Contoh: Perencanaan, Penganggaran..." className={inputClass} />
                        <Pesan teks={errors.kNama} />
                      </div>
                      <div>
                        <Label wajib>Indikator Kegiatan</Label>
                        <input type="text" value={kIndikator} onChange={(e) => { setKIndikator(e.target.value); hapusError("kIndikator"); }} placeholder="Contoh: Persentase Perencanaan..." className={inputClass} />
                        <Pesan teks={errors.kIndikator} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sub Kegiatan */}
              {tampilSub && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label wajib={!kegiatanIsBaru} opsional={kegiatanIsBaru}>Sub Kegiatan</Label>
                  
                  <div className="space-y-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div>
                      <Label wajib>Kode Sub Kegiatan</Label>
                      <input type="text" value={sKode} onChange={(e) => { setSKode(e.target.value); hapusError("sKode"); }} placeholder="Contoh: 5.03.01.2.01.0001" className={inputClass} />
                      <Pesan teks={errors.sKode} />
                    </div>
                    <div>
                      <Label wajib>Nama Sub Kegiatan</Label>
                      <input type="text" value={sNama} onChange={(e) => { setSNama(e.target.value); hapusError("sNama"); }} placeholder="Contoh: Penyusunan Dokumen..." className={inputClass} />
                      <Pesan teks={errors.sNama} />
                    </div>
                    <div>
                      <Label wajib>Indikator Sub Kegiatan</Label>
                      <input type="text" value={sIndikator} onChange={(e) => { setSIndikator(e.target.value); hapusError("sIndikator"); }} placeholder="Contoh: Jumlah Dokumen..." className={inputClass} />
                      <Pesan teks={errors.sIndikator} />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-2 pt-3 border-t border-slate-100">
                      <div>
                        <Label wajib>Target Vol</Label>
                        <input type="number" value={subTarget.targetVolume} onChange={(e) => { setSubTarget({ ...subTarget, targetVolume: e.target.value }); hapusError("subTargetVolume"); }} placeholder="Contoh: 4" className={inputClass} />
                        <Pesan teks={errors.subTargetVolume} />
                      </div>
                      <div>
                        <Label wajib>Satuan</Label>
                        <input type="text" value={subTarget.satuan} onChange={(e) => { setSubTarget({ ...subTarget, satuan: e.target.value }); hapusError("subSatuan"); }} placeholder="Dokumen / Laporan" className={inputClass} />
                        <Pesan teks={errors.subSatuan} />
                      </div>
                      <div>
                        <Label wajib>Pagu (Rp)</Label>
                        <input type="number" value={subTarget.targetAnggaran} onChange={(e) => { setSubTarget({ ...subTarget, targetAnggaran: e.target.value }); hapusError("subTargetAnggaran"); }} placeholder="0" className={inputClass} />
                        <Pesan teks={errors.subTargetAnggaran} />
                      </div>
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
                  Pilih urusan terlebih dahulu. Kolom Bidang sudah dihapus dan otomatis diset ke **Sekretariat**.
                </span>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-400">* Wajib diisi</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100 cursor-pointer">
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