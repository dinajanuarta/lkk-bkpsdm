"use client";

import { useState } from "react";
import { MasterData, MasterDataKategori } from "@/types/lkk";
import { DAFTAR_URUSAN, cocokUrusan } from "@/lib/constants";

// ---------- Tipe data ----------
export interface ItemBaru {
  kode: string;
  nama: string;
  indikator: string;
  targetVolume: string;
  satuan: string;
  targetAnggaran: string; 
  realisasiAnggaran: string;
}

export interface SubBaru extends ItemBaru {}

export interface IndikatorBaru {
  subkegiatanId: string;
  kode: string;
  indikator: string;
  targetVolume: string;
  satuan: string;
  targetAnggaran: string;
  realisasiAnggaran: string;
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
  realisasiAnggaran?: string;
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
  "w-full border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-800 outline-none bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

const NAMA_TIPE: Record<string, string> = {
  program: "Program",
  kegiatan: "Kegiatan",
  subkegiatan: "Sub Kegiatan",
  indikator: "Indikator",
};

function Label({ children, wajib, opsional }: { children: React.ReactNode; wajib?: boolean; opsional?: boolean }) {
  return (
    <label className="block text-xs font-semibold text-slate-700 mb-1">
      {children}
      {wajib && <span className="text-red-500"> *</span>}
      {opsional && <span className="text-xs font-normal text-slate-400"> (opsional)</span>}
    </label>
  );
}

function Pesan({ teks }: { teks?: string }) {
  return teks ? <p className="text-[11px] text-red-600 mt-1">{teks}</p> : null;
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

  const [urusanId, setUrusanId] = useState(defaults?.urusan_id ?? "");
  const [programPilih, setProgramPilih] = useState(
    tambahTipe === "program" ? BARU : (defaults?.programId ?? "")
  );
  const [kegiatanPilih, setKegiatanPilih] = useState(
    tambahTipe === "kegiatan" ? BARU : (defaults?.kegiatanId ?? "")
  );

  // State Program
  const [pKode, setPKode] = useState("");
  const [pNama, setPNama] = useState("");
  const [pIndikator, setPIndikator] = useState("");

  // State Kegiatan
  const [kKode, setKKode] = useState("");
  const [kNama, setKNama] = useState("");
  const [kIndikator, setKIndikator] = useState("");

  // State Sub Kegiatan
  const [sKode, setSKode] = useState("");
  const [sNama, setSNama] = useState("");
  const [sIndikator, setSIndikator] = useState("");

  // State Indikator Tambahan
  const subInduk = defaults?.subkegiatanId
    ? dataList.find((d) => d.id === defaults.subkegiatanId)
    : undefined;
  const [indikatorForm, setIndikatorForm] = useState({
    kode: subInduk ? `${subInduk.kode}` : "",
    indikator: "",
  });

  const [formEdit, setFormEdit] = useState<EditPayload>({
    kode: editItem?.kode ?? "",
    nama: editItem?.nama ?? "",
    indikator: editItem?.indikator ?? "",
    targetVolume: editItem?.targetVolume ?? "",
    satuan: editItem?.satuan ?? "",
    targetAnggaran: editItem?.targetAnggaran ?? "",
    realisasiAnggaran: editItem?.realisasiAnggaran ?? "",
  });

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

  const handleSubmitTambahIndikator = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};
    if (!subInduk) err.umum = "Sub kegiatan induk tidak ditemukan.";
    if (!indikatorForm.kode.trim()) err.indKode = "Wajib diisi.";
    if (!indikatorForm.indikator.trim()) err.indNama = "Wajib diisi.";

    setErrors(err);
    if (Object.keys(err).length > 0 || !subInduk) return;

    onSimpanTambah({
      bidang_id: subInduk.bidang_id,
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
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
      },
    });
    onClose();
  };

  const handleSubmitTambah = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};
    if (!urusanId) err.urusan = "Pilih urusan.";

    // Program Baru
    let programHasil: ItemBaru | null = null;
    if (programIsBaru) {
      if (!pKode.trim()) err.pKode = "Wajib diisi.";
      else if (!pNama.trim()) err.pNama = "Wajib diisi.";
      else if (!pIndikator.trim()) err.pIndikator = "Wajib diisi.";
      else if (kodeSudahAda("program", pKode)) err.pKode = "Kode sudah dipakai.";
      else programHasil = {
        kode: pKode.trim(),
        nama: pNama.trim(),
        indikator: pIndikator.trim(),
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
      };
    }

    // Kegiatan Baru
    let kegiatanHasil: ItemBaru | null = null;
    if (tampilKegiatan && kegiatanIsBaru) {
      if (!kKode.trim()) err.kKode = "Wajib diisi.";
      else if (!kNama.trim()) err.kNama = "Wajib diisi.";
      else if (!kIndikator.trim()) err.kIndikator = "Wajib diisi.";
      else if (kodeSudahAda("kegiatan", kKode)) err.kKode = "Kode sudah dipakai.";
      else kegiatanHasil = {
        kode: kKode.trim(),
        nama: kNama.trim(),
        indikator: kIndikator.trim(),
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
      };
    }

    // Sub Kegiatan Baru
    const subTerisi = sKode.trim() !== "" || sNama.trim() !== "" || sIndikator.trim() !== "";
    const subWajib = !!kegiatanTerpilih || subTerisi;
    let subHasil: ItemBaru | null = null;
    
    if (tampilSub && subWajib) {
      if (!sKode.trim()) err.sKode = "Wajib diisi.";
      else if (!sNama.trim()) err.sNama = "Wajib diisi.";
      else if (!sIndikator.trim()) err.sIndikator = "Wajib diisi.";
      else if (kodeSudahAda("subkegiatan", sKode)) err.sKode = "Kode sudah dipakai.";
      else subHasil = {
        kode: sKode.trim(),
        nama: sNama.trim(),
        indikator: sIndikator.trim(),
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
      };
    }

    if (programTerpilih && !kegiatanIsBaru && !subTerisi && !kegiatanTerpilih) {
      err.umum = "Belum ada data baru. Pilih \"+ Tambah kegiatan baru\" atau isi form sub kegiatan.";
    }

    setErrors(err);
    if (Object.keys(err).length > 0) return;

    onSimpanTambah({
      bidang_id: "BID001",
      urusan_id: urusanId,
      programId: programTerpilih ? programTerpilih.id : null,
      programBaru: programHasil,
      kegiatanId: kegiatanTerpilih ? kegiatanTerpilih.id : null,
      kegiatanBaru: kegiatanHasil,
      subBaru: subHasil,
    });
    onClose();
  };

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

    // Validasi untuk semua tipe
    if (editItem.tipe === "subkegiatan" || editItem.tipe === "indikator" || editItem.tipe === "program" || editItem.tipe === "kegiatan") {
      if (!formEdit.targetVolume?.trim() || Number(formEdit.targetVolume) <= 0) err.targetVolume = "Target volume wajib diisi.";
      if (!formEdit.satuan?.trim()) err.satuan = "Satuan wajib diisi.";
      if (!formEdit.targetAnggaran?.trim() || Number(formEdit.targetAnggaran) < 0) err.targetAnggaran = "Pagu wajib diisi.";
      if (!formEdit.realisasiAnggaran?.trim() || Number(formEdit.realisasiAnggaran) < 0) err.realisasiAnggaran = "Realisasi wajib diisi.";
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
        : "Tambah Data Master";

  const subjudul = isEdit
    ? "Perbarui data master."
    : isTambahIndikator
      ? `Tambahkan indikator kinerja di bawah sub kegiatan ${subInduk?.nama || ""}.`
      : "Lengkapi form di bawah untuk menambahkan data.";

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{judul}</h3>
            <p className="text-xs text-slate-500 mt-1">{subjudul}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-2xl leading-none cursor-pointer">
            &times;
          </button>
        </div>

        {isEdit ? (
          <form onSubmit={handleSubmitEdit} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-4 overflow-y-auto">
              <div>
                <Label wajib>Kode {NAMA_TIPE[editItem!.tipe]}</Label>
                <input type="text" value={formEdit.kode} onChange={(e) => { setFormEdit({ ...formEdit, kode: e.target.value }); hapusError("kode"); }} className={inputClass} autoFocus />
                <Pesan teks={errors.kode} />
              </div>
              <div>
                <Label wajib>Nama {NAMA_TIPE[editItem!.tipe]}</Label>
                <input type="text" value={formEdit.nama} onChange={(e) => { setFormEdit({ ...formEdit, nama: e.target.value }); hapusError("nama"); }} className={inputClass} />
                <Pesan teks={errors.nama} />
              </div>
              <div>
                <Label wajib>Indikator / Tolok Ukur Kinerja</Label>
                <input type="text" value={formEdit.indikator} onChange={(e) => { setFormEdit({ ...formEdit, indikator: e.target.value }); hapusError("indikator"); }} className={inputClass} />
                <Pesan teks={errors.indikator} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label wajib>Target Volume</Label>
                  <input type="number" value={formEdit.targetVolume} onChange={(e) => { setFormEdit({ ...formEdit, targetVolume: e.target.value }); hapusError("targetVolume"); }} className={inputClass} />
                  <Pesan teks={errors.targetVolume} />
                </div>
                <div>
                  <Label wajib>Satuan</Label>
                  <input type="text" value={formEdit.satuan} onChange={(e) => { setFormEdit({ ...formEdit, satuan: e.target.value }); hapusError("satuan"); }} className={inputClass} />
                  <Pesan teks={errors.satuan} />
                </div>
              </div>

              {/* INPUT ANGGARAN MUNCUL UNTUK SEMUA TIPE */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label wajib>Target Anggaran (Rp)</Label>
                  <input type="number" value={formEdit.targetAnggaran} onChange={(e) => { setFormEdit({ ...formEdit, targetAnggaran: e.target.value }); hapusError("targetAnggaran"); }} className={inputClass} />
                  <Pesan teks={errors.targetAnggaran} />
                </div>
                <div>
                  <Label wajib>Realisasi Anggaran (Rp)</Label>
                  <input type="number" value={formEdit.realisasiAnggaran} onChange={(e) => { setFormEdit({ ...formEdit, realisasiAnggaran: e.target.value }); hapusError("realisasiAnggaran"); }} className={inputClass} />
                  <Pesan teks={errors.realisasiAnggaran} />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50 rounded-b-2xl">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer">Batal</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">Simpan</button>
            </div>
          </form>
        ) : isTambahIndikator ? (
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
                <input type="text" value={indikatorForm.kode} onChange={(e) => { setIndikatorForm({ ...indikatorForm, kode: e.target.value }); hapusError("indKode"); }} className={inputClass} />
                <Pesan teks={errors.indKode} />
              </div>
              <div>
                <Label wajib>Nama / Tolok Ukur Indikator</Label>
                <input type="text" value={indikatorForm.indikator} onChange={(e) => { setIndikatorForm({ ...indikatorForm, indikator: e.target.value }); hapusError("indNama"); }} className={inputClass} />
                <Pesan teks={errors.indNama} />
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
          <form onSubmit={handleSubmitTambah} noValidate className="flex flex-col min-h-0">
            <div className="px-6 py-5 space-y-5 overflow-y-auto">
              
              <div>
                <Label wajib>Urusan</Label>
                <select value={urusanId} onChange={(e) => { setUrusanId(e.target.value); setProgramPilih(""); setKegiatanPilih(""); hapusError("urusan", "program"); }} className={`${inputClass} cursor-pointer`}>
                  <option value="">Pilih urusan</option>
                  {DAFTAR_URUSAN.map((u) => (
                    <option key={u.id} value={u.id}>{u.id} - {u.nama}</option>
                  ))}
                </select>
                <Pesan teks={errors.urusan} />
              </div>

              {/* FORM PROGRAM (HANYA KODE, NAMA, INDIKATOR) */}
              <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                <Label wajib>Program</Label>
                <select value={programPilih} disabled={!urusanId} onChange={(e) => { setProgramPilih(e.target.value); setKegiatanPilih(""); hapusError("program"); }} className={`${inputClass} cursor-pointer mb-3`}>
                  <option value="">{!urusanId ? "Pilih urusan terlebih dahulu" : "Pilih program"}</option>
                  {programList.map((p) => (
                    <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
                  ))}
                  <option value={BARU}>+ Tambah program baru</option>
                </select>
                <Pesan teks={errors.program} />

                {programIsBaru && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div className="md:col-span-2">
                      <Label wajib>Kode & Nama Program</Label>
                      <div className="flex gap-2">
                        <input type="text" placeholder="Kode" value={pKode} onChange={(e) => { setPKode(e.target.value); hapusError("pKode"); }} className={`${inputClass} w-1/3`} />
                        <input type="text" placeholder="Nama Program" value={pNama} onChange={(e) => { setPNama(e.target.value); hapusError("pNama"); }} className={inputClass} />
                      </div>
                      <Pesan teks={errors.pKode || errors.pNama} />
                    </div>
                    <div className="md:col-span-2">
                      <Label wajib>Indikator Program</Label>
                      <input type="text" value={pIndikator} onChange={(e) => { setPIndikator(e.target.value); hapusError("pIndikator"); }} className={inputClass} />
                      <Pesan teks={errors.pIndikator} />
                    </div>
                  </div>
                )}
              </div>

              {/* FORM KEGIATAN (HANYA KODE, NAMA, INDIKATOR) */}
              {tampilKegiatan && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label wajib={!programIsBaru} opsional={programIsBaru}>Kegiatan</Label>
                  <select value={kegiatanPilih} onChange={(e) => { setKegiatanPilih(e.target.value); hapusError("kegiatan"); }} className={`${inputClass} cursor-pointer mb-3`}>
                    <option value="">{programIsBaru ? "Tidak menambah kegiatan" : "Pilih kegiatan"}</option>
                    {kegiatanList.map((k) => (
                      <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
                    ))}
                    <option value={BARU}>+ Tambah kegiatan baru</option>
                  </select>

                  {kegiatanIsBaru && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                      <div className="md:col-span-2">
                        <Label wajib>Kode & Nama Kegiatan</Label>
                        <div className="flex gap-2">
                          <input type="text" placeholder="Kode" value={kKode} onChange={(e) => { setKKode(e.target.value); hapusError("kKode"); }} className={`${inputClass} w-1/3`} />
                          <input type="text" placeholder="Nama Kegiatan" value={kNama} onChange={(e) => { setKNama(e.target.value); hapusError("kNama"); }} className={inputClass} />
                        </div>
                        <Pesan teks={errors.kKode || errors.kNama} />
                      </div>
                      <div className="md:col-span-2">
                        <Label wajib>Indikator Kegiatan</Label>
                        <input type="text" value={kIndikator} onChange={(e) => { setKIndikator(e.target.value); hapusError("kIndikator"); }} className={inputClass} />
                        <Pesan teks={errors.kIndikator} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* FORM SUB KEGIATAN (HANYA KODE, NAMA, INDIKATOR) */}
              {tampilSub && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label wajib={!kegiatanIsBaru} opsional={kegiatanIsBaru}>Sub Kegiatan</Label>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div className="md:col-span-2">
                      <Label wajib>Kode & Nama Sub Kegiatan</Label>
                      <div className="flex gap-2">
                        <input type="text" placeholder="Kode" value={sKode} onChange={(e) => { setSKode(e.target.value); hapusError("sKode"); }} className={`${inputClass} w-1/3`} />
                        <input type="text" placeholder="Nama Sub Kegiatan" value={sNama} onChange={(e) => { setSNama(e.target.value); hapusError("sNama"); }} className={inputClass} />
                      </div>
                      <Pesan teks={errors.sKode || errors.sNama} />
                    </div>
                    <div className="md:col-span-2">
                      <Label wajib>Indikator Sub Kegiatan</Label>
                      <input type="text" value={sIndikator} onChange={(e) => { setSIndikator(e.target.value); hapusError("sIndikator"); }} className={inputClass} />
                      <Pesan teks={errors.sIndikator} />
                    </div>
                  </div>
                </div>
              )}

              {errors.umum && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {errors.umum}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-400">* Wajib diisi</span>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer">Batal</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">✓ Simpan</button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}