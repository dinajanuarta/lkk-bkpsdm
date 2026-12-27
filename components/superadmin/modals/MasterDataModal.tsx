"use client";

import { useState } from "react";
import { MasterData, MasterDataKategori, Urusan } from "@/types/lkk";

// ---------- Tipe data ----------
export interface ItemBaru {
  kode: string;
  nama: string;
  indikator: string;
}

export interface UrusanBaru {
  kode: string;
  nama: string;
}

export interface SubBaru extends ItemBaru {
  targetVolume?: string;
  satuan?: string;
  targetAnggaran?: string;
}

export interface IndikatorBaru {
  subkegiatanId: string;
  kode: string;
  indikator: string;
  targetVolume?: string;
  satuan?: string;
  targetAnggaran?: string;
  realisasiAnggaran?: string;
}

export interface TambahPayload {
  bidang_id?: string;
  urusan_id: string;
  urusanBaru?: UrusanBaru | null;
  programId: string | null;
  programBaru: ItemBaru | null;
  kegiatanId: string | null;
  kegiatanBaru: ItemBaru | null;
  subBaru: SubBaru | null;
  indikatorBaru?: IndikatorBaru | null;
}

export interface EditPayload {
  kode?: string;
  nama?: string;
  indikator?: string;
  targetVolume?: string;
  satuan?: string;
  targetAnggaran?: string;
  realisasiAnggaran?: string;
}

interface EditForm {
  kode: string;
  nama: string;
  indikator: string;
  targetVolume: string;
  satuan: string;
  targetAnggaran: string;
  realisasiAnggaran: string;
}

interface SatuanOption {
  id_satuan: string;
  nama_satuan: string;
}

interface MasterDataModalProps {
  mode: "tambah" | "edit";
  tambahTipe?: MasterDataKategori;
  dataList: MasterData[];
  urusans: Urusan[];
  satuanList: SatuanOption[];
  editItem?: MasterData | null;
  defaults?: {
    bidang_id: string;
    urusan_id: string;
    programId: string;
    kegiatanId: string;
    subkegiatanId?: string;
  };
  onClose: () => void;
  onSimpanTambah: (payload: TambahPayload) => Promise<void> | void;
  onSimpanEdit: (
    id: string,
    payload: EditPayload
  ) => Promise<void> | void;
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

function Label({
  children,
  wajib,
  opsional,
}: {
  children: React.ReactNode;
  wajib?: boolean;
  opsional?: boolean;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-700 mb-1">
      {children}
      {wajib && <span className="text-red-500"> *</span>}
      {opsional && (
        <span className="text-xs font-normal text-slate-400">
          {" "}
          (opsional)
        </span>
      )}
    </label>
  );
}

function Pesan({ teks }: { teks?: string }) {
  return teks ? (
    <p className="text-[11px] text-red-600 mt-1">{teks}</p>
  ) : null;
}

export default function MasterDataModal({
  mode,
  tambahTipe,
  dataList,
  urusans,
  satuanList,
  editItem,
  defaults,
  onClose,
  onSimpanTambah,
  onSimpanEdit,
}: MasterDataModalProps) {
  const isEdit = mode === "edit" && !!editItem;
  const isTambahIndikator =
    mode === "tambah" && tambahTipe === "indikator";

  const [errors, setErrors] = useState<Errors>({});

  // ---------- State mode TAMBAH ----------
  const [urusanId, setUrusanId] = useState(
    defaults?.urusan_id ?? ""
  );

  const [urusanBaruKode, setUrusanBaruKode] = useState("");
  const [urusanBaruNama, setUrusanBaruNama] = useState("");

  const [programPilih, setProgramPilih] = useState(
    tambahTipe === "program"
      ? BARU
      : defaults?.programId ?? ""
  );

  const [kegiatanPilih, setKegiatanPilih] = useState(
    tambahTipe === "kegiatan"
      ? BARU
      : defaults?.kegiatanId ?? ""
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

  // ---------- Reset Form Tambah setelah berhasil disimpan ----------
  const resetFormTambah = () => {
    setErrors({});

    setUrusanId(defaults?.urusan_id ?? "");

    setUrusanBaruKode("");
    setUrusanBaruNama("");

    setProgramPilih(
      tambahTipe === "program"
        ? BARU
        : defaults?.programId ?? ""
    );

    setKegiatanPilih(
      tambahTipe === "kegiatan"
        ? BARU
        : defaults?.kegiatanId ?? ""
    );

    setPKode("");
    setPNama("");
    setPIndikator("");

    setKKode("");
    setKNama("");
    setKIndikator("");

    setSKode("");
    setSNama("");
    setSIndikator("");
  };

  // State Indikator Tambahan
  const subInduk = defaults?.subkegiatanId
    ? dataList.find((d) => d.id === defaults.subkegiatanId)
    : undefined;

  const [indikatorForm, setIndikatorForm] = useState({
    kode: subInduk ? `${subInduk.kode}` : "",
    indikator: "",
  });

  // ---------- State mode EDIT ----------
  const [formEdit, setFormEdit] = useState<EditForm>({
    kode: editItem?.kode ?? "",
    nama: editItem?.nama ?? "",
    indikator: editItem?.indikator ?? "",
    targetVolume: editItem?.targetVolume ?? "",
    satuan: editItem?.satuan ?? "",
    targetAnggaran: editItem?.targetAnggaran ?? "",
    realisasiAnggaran: editItem?.realisasiAnggaran ?? "",
  });

  // ---------- Turunan data ----------
  const urusanIsBaru = urusanId === BARU;

  const programList = dataList.filter(
    (d) =>
      d.tipe === "program" &&
      d.isActive !== false &&
      d.urusan_id === urusanId
  );

  const programIsBaru = programPilih === BARU;

  const programTerpilih =
    programPilih && !programIsBaru
      ? programList.find((p) => p.id === programPilih)
      : undefined;

  const kegiatanList = programTerpilih
    ? dataList.filter(
        (d) =>
          d.tipe === "kegiatan" &&
          d.isActive !== false &&
          d.parent_id === programTerpilih.id
      )
    : [];

  const kegiatanIsBaru = kegiatanPilih === BARU;

  const kegiatanTerpilih =
    kegiatanPilih && !kegiatanIsBaru
      ? kegiatanList.find((k) => k.id === kegiatanPilih)
      : undefined;

  const tampilKegiatan = !!programTerpilih || programIsBaru;
  const tampilSub = !!kegiatanTerpilih || kegiatanIsBaru;

  const hapusError = (...kunci: string[]) =>
    setErrors((prev) => {
      const next = { ...prev };
      kunci.forEach((k) => delete next[k]);
      delete next.umum;
      return next;
    });

  const kodeSudahAda = (
    tipe: string,
    kode: string,
    kecualiId?: string
  ) =>
    dataList.some(
      (d) =>
        d.tipe === tipe &&
        d.id !== kecualiId &&
        d.kode.trim().toLowerCase() ===
          kode.trim().toLowerCase()
    );

  // ---------- Simpan: TAMBAH INDIKATOR ----------
  const handleSubmitTambahIndikator = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    const err: Errors = {};

    if (!subInduk) {
      err.umum = "Sub kegiatan induk tidak ditemukan.";
    }

    if (!indikatorForm.kode.trim()) {
      err.indKode = "Kode indikator wajib diisi.";
    }

    if (!indikatorForm.indikator.trim()) {
      err.indNama = "Indikator wajib diisi.";
    }

    setErrors(err);

    if (Object.keys(err).length > 0 || !subInduk) return;

    try {
      await onSimpanTambah({
      ...(defaults?.bidang_id
        ? { bidang_id: defaults.bidang_id }
        : {}),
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
    } catch {
      // Modal tetap terbuka jika penyimpanan gagal.
    }
  };

  // ---------- Simpan: TAMBAH ----------
  const handleSubmitTambah = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    console.log("SUBMIT TAMBAH TERPANGGIL");

    const err: Errors = {};

    if (!urusanId) {
      err.urusan = "Pilih urusan.";
    }

    // Urusan baru
    let urusanHasil: UrusanBaru | null = null;

    if (urusanIsBaru) {
      if (!urusanBaruKode.trim()) {
        err.urusanKode = "Kode urusan wajib diisi.";
      } else if (
        urusans.some(
          (u) =>
            (u.kode ?? "").trim().toLowerCase() ===
            urusanBaruKode.trim().toLowerCase()
        )
      ) {
        err.urusanKode = "Kode urusan sudah dipakai.";
      }

      if (!urusanBaruNama.trim()) {
        err.urusanNama = "Nama urusan wajib diisi.";
      }

      if (
        urusanBaruKode.trim() &&
        urusanBaruNama.trim() &&
        !err.urusanKode
      ) {
        urusanHasil = {
          kode: urusanBaruKode.trim(),
          nama: urusanBaruNama.trim(),
        };
      }
    }

    // Program Baru
    let programHasil: ItemBaru | null = null;

    if (programIsBaru) {
      if (!pKode.trim()) {
        err.pKode = "Kode program wajib diisi.";
      } else if (!pNama.trim()) {
        err.pNama = "Nama program wajib diisi.";
      } else if (!pIndikator.trim()) {
        err.pIndikator = "Indikator program wajib diisi.";
      } else if (kodeSudahAda("program", pKode)) {
        err.pKode = "Kode program sudah dipakai.";
      } else {
        programHasil = {
          kode: pKode.trim(),
          nama: pNama.trim(),
          indikator: pIndikator.trim(),
        };
      }
    }

    // Kegiatan Baru
    let kegiatanHasil: ItemBaru | null = null;

    if (tampilKegiatan && kegiatanIsBaru) {
      if (!kKode.trim()) {
        err.kKode = "Kode kegiatan wajib diisi.";
      } else if (!kNama.trim()) {
        err.kNama = "Nama kegiatan wajib diisi.";
      } else if (!kIndikator.trim()) {
        err.kIndikator = "Indikator kegiatan wajib diisi.";
      } else if (kodeSudahAda("kegiatan", kKode)) {
        err.kKode = "Kode kegiatan sudah dipakai.";
      } else {
        kegiatanHasil = {
          kode: kKode.trim(),
          nama: kNama.trim(),
          indikator: kIndikator.trim(),
        };
      }
    }

    // Sub kegiatan baru
    const subTerisi =
      sKode.trim() !== "" ||
      sNama.trim() !== "" ||
      sIndikator.trim() !== "";

    const subWajib = !!kegiatanTerpilih || subTerisi;
    let subHasil: ItemBaru | null = null;

    if (tampilSub && subWajib) {
      if (!sKode.trim()) {
        err.sKode = "Kode sub kegiatan wajib diisi.";
      } else if (!sNama.trim()) {
        err.sNama = "Nama sub kegiatan wajib diisi.";
      } else if (!sIndikator.trim()) {
        err.sIndikator = "Indikator sub kegiatan wajib diisi.";
      } else if (kodeSudahAda("subkegiatan", sKode)) {
        err.sKode = "Kode sub kegiatan sudah dipakai.";
      } else {
        subHasil = {
          kode: sKode.trim(),
          nama: sNama.trim(),
          indikator: sIndikator.trim(),
        };
      }
    }

    // Validasi jika tidak ada data baru
    const adaDataBaru =
      !!urusanHasil ||
      !!programHasil ||
      !!kegiatanHasil ||
      !!subHasil;

    if (!adaDataBaru) {
      err.umum =
        "Belum ada data baru. Pilih data yang akan ditambahkan.";
    }

console.log("HASIL VALIDASI:", err);

    setErrors(err);

    if (Object.keys(err).length > 0) {
      console.log("VALIDASI GAGAL, PENYIMPANAN DIHENTIKAN");
      return;
    }

    console.log("VALIDASI LOLOS, LANJUT SIMPAN");

    const payload: TambahPayload = {
      ...(defaults?.bidang_id
        ? { bidang_id: defaults.bidang_id }
        : {}),
      urusan_id: urusanIsBaru ? "" : urusanId,
      urusanBaru: urusanHasil,
      programId: programTerpilih
        ? programTerpilih.id
        : null,
      programBaru: programHasil,
      kegiatanId: kegiatanTerpilih
        ? kegiatanTerpilih.id
        : null,
      kegiatanBaru: kegiatanHasil,
      subBaru: subHasil,
    };

    console.log("PAYLOAD TAMBAH:", payload);
    console.log("MEMANGGIL onSimpanTambah");

    try {
      await onSimpanTambah(payload);
      console.log("onSimpanTambah BERHASIL");

      resetFormTambah();
      onClose();
    } catch (error) {
      console.error("ERROR SIMPAN MASTER DATA:", error);
    }
  };

  // ---------- Simpan: EDIT ----------
  const handleSubmitEdit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (!editItem) return;

    const err: Errors = {};
    const tipe = editItem.tipe;

    const perluTarget =
      tipe === "program" ||
      tipe === "kegiatan" ||
      tipe === "subkegiatan";

    if (
      tipe !== "subkegiatan" &&
      tipe !== "program" &&
      tipe !== "kegiatan"
    ) {
      if (!formEdit.kode.trim()) {
        err.kode = "Kode wajib diisi.";
      } else if (
        tipe !== "indikator" &&
        kodeSudahAda(tipe, formEdit.kode, editItem.id)
      ) {
        err.kode = "Kode sudah dipakai.";
      }

      if (!formEdit.nama.trim()) {
        err.nama = "Nama wajib diisi.";
      }

      if (!formEdit.indikator.trim()) {
        err.indikator = "Indikator wajib diisi.";
      }
    }

    if (
      perluTarget &&
      !formEdit.targetVolume.trim()
    ) {
      err.targetVolume = "Target volume wajib diisi.";
    }

    if (
      perluTarget &&
      !formEdit.satuan.trim()
    ) {
      err.satuan = "Satuan wajib diisi.";
    }

    if (
      tipe === "subkegiatan" &&
      !formEdit.targetAnggaran.trim()
    ) {
      err.targetAnggaran = "Target anggaran wajib diisi.";
    }

    if (
      tipe === "subkegiatan" &&
      !formEdit.realisasiAnggaran.trim()
    ) {
      err.realisasiAnggaran = "Realisasi anggaran wajib diisi.";
    }

    setErrors(err);

    if (Object.keys(err).length > 0) return;

    // Payload disesuaikan dengan tipe data yang diedit.
    const payloadEdit: EditPayload = {
      ...(tipe !== "program" &&
      tipe !== "kegiatan" &&
      tipe !== "subkegiatan"
        ? {
            kode: formEdit.kode.trim(),
            nama: formEdit.nama.trim(),
            indikator: formEdit.indikator.trim(),
          }
        : {}),
      ...(perluTarget
        ? {
            targetVolume: formEdit.targetVolume.trim(),
            satuan: formEdit.satuan.trim(),
          }
        : {}),
      ...(tipe === "subkegiatan"
        ? {
            targetAnggaran: formEdit.targetAnggaran.trim(),
            realisasiAnggaran: formEdit.realisasiAnggaran.trim(),
          }
        : {}),
    };

    try {
      await onSimpanEdit(editItem.id, payloadEdit);
      onClose();
    } catch {
      // Modal tetap terbuka jika penyimpanan gagal.
    }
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
        <div className="flex items-start justify-between px-4 sm:px-6 pt-5 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {judul}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {subjudul}
            </p>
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
          <form
            onSubmit={handleSubmitEdit}
            noValidate
            className="flex flex-col min-h-0"
          >
            <div className="px-4 sm:px-6 py-5 space-y-4 overflow-y-auto">
              {editItem!.tipe !== "subkegiatan" &&
                editItem!.tipe !== "program" &&
                editItem!.tipe !== "kegiatan" && (
                  <>
                    <div>
                      <Label wajib>
                        Kode {NAMA_TIPE[editItem!.tipe]}
                      </Label>
                      <input
                        type="text"
                        value={formEdit.kode}
                        onChange={(e) => {
                          setFormEdit({
                            ...formEdit,
                            kode: e.target.value,
                          });
                          hapusError("kode");
                        }}
                        className={inputClass}
                        autoFocus
                      />
                      <Pesan teks={errors.kode} />
                    </div>

                    <div>
                      <Label wajib>
                        Nama {NAMA_TIPE[editItem!.tipe]}
                      </Label>
                      <input
                        type="text"
                        value={formEdit.nama}
                        onChange={(e) => {
                          setFormEdit({
                            ...formEdit,
                            nama: e.target.value,
                          });
                          hapusError("nama");
                        }}
                        className={inputClass}
                      />
                      <Pesan teks={errors.nama} />
                    </div>

                    <div>
                      <Label wajib>
                        Indikator / Tolok Ukur Kinerja
                      </Label>
                      <input
                        type="text"
                        value={formEdit.indikator}
                        onChange={(e) => {
                          setFormEdit({
                            ...formEdit,
                            indikator: e.target.value,
                          });
                          hapusError("indikator");
                        }}
                        className={inputClass}
                      />
                      <Pesan teks={errors.indikator} />
                    </div>
                  </>
                )}

              {(editItem!.tipe === "program" ||
                editItem!.tipe === "kegiatan" ||
                editItem!.tipe === "subkegiatan") && (
                <>
                  <div>
                    <Label wajib>
                      Target Volume / Koefisien
                    </Label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formEdit.targetVolume}
                      onChange={(e) => {
                        setFormEdit({
                          ...formEdit,
                          targetVolume: e.target.value,
                        });
                        hapusError("targetVolume");
                      }}
                      className={inputClass}
                    />
                    <Pesan teks={errors.targetVolume} />
                  </div>

                  <div>
                    <Label wajib>Satuan</Label>
                    <select
                      value={formEdit.satuan}
                      onChange={(e) => {
                        setFormEdit({
                          ...formEdit,
                          satuan: e.target.value,
                        });
                        hapusError("satuan");
                      }}
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="">Pilih Satuan</option>
                      {satuanList.map((satuan) => (
                        <option
                          key={satuan.id_satuan}
                          value={satuan.id_satuan}
                        >
                          {satuan.nama_satuan}
                        </option>
                      ))}
                    </select>
                    <Pesan teks={errors.satuan} />
                  </div>
                </>
              )}

              {editItem!.tipe === "subkegiatan" && (
                <div>
                  <Label wajib>Target Anggaran (Rp)</Label>
                  <input
                    type="number"
                    min="0"
                    value={formEdit.targetAnggaran}
                    onChange={(e) => {
                      setFormEdit({
                        ...formEdit,
                        targetAnggaran: e.target.value,
                      });
                      hapusError("targetAnggaran");
                    }}
                    className={inputClass}
                  />
                  <Pesan teks={errors.targetAnggaran} />
                </div>
              )}

              {editItem!.tipe === "subkegiatan" && (
                <div>
                  <Label wajib>Realisasi Anggaran (Rp)</Label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formEdit.realisasiAnggaran}
                    onChange={(e) => {
                      setFormEdit({
                        ...formEdit,
                        realisasiAnggaran: e.target.value,
                      });
                      hapusError("realisasiAnggaran");
                    }}
                    className={inputClass}
                  />
                  <Pesan teks={errors.realisasiAnggaran} />
                </div>
              )}
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 bg-slate-50 rounded-b-2xl">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        ) : isTambahIndikator ? (
          <form
            onSubmit={handleSubmitTambahIndikator}
            noValidate
            className="flex flex-col min-h-0"
          >
            <div className="px-4 sm:px-6 py-5 space-y-4 overflow-y-auto">
              {subInduk && (
                <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-slate-700">
                  <span className="font-semibold text-[#1D4ED8]">
                    Sub Kegiatan Induk:
                  </span>{" "}
                  {subInduk.kode} - {subInduk.nama}
                </div>
              )}

              <Pesan teks={errors.bidang} />

              <div>
                <Label wajib>Kode Indikator</Label>
                <input
                  type="text"
                  value={indikatorForm.kode}
                  onChange={(e) => {
                    setIndikatorForm({
                      ...indikatorForm,
                      kode: e.target.value,
                    });
                    hapusError("indKode");
                  }}
                  className={inputClass}
                />
                <Pesan teks={errors.indKode} />
              </div>

              <div>
                <Label wajib>Nama / Tolok Ukur Indikator</Label>
                <input
                  type="text"
                  value={indikatorForm.indikator}
                  onChange={(e) => {
                    setIndikatorForm({
                      ...indikatorForm,
                      indikator: e.target.value,
                    });
                    hapusError("indNama");
                  }}
                  className={inputClass}
                />
                <Pesan teks={errors.indNama} />
              </div>

              {errors.umum && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {errors.umum}
                </div>
              )}
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-400">
                * Wajib diisi
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleSubmitTambah}
            noValidate
            className="flex flex-col min-h-0"
          >
            <div className="px-4 sm:px-6 py-5 space-y-5 overflow-y-auto">
              <Pesan teks={errors.bidang} />

              <div>
                <Label wajib>Urusan</Label>
                <select
                  value={urusanId}
                  onChange={(e) => {
                    const value = e.target.value;

                    setUrusanId(value);
                    setProgramPilih("");
                    setKegiatanPilih("");

                    hapusError(
                      "urusan",
                      "urusanKode",
                      "urusanNama",
                      "program"
                    );
                  }}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">Pilih urusan</option>

                  {urusans.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.kode} - {u.nama}
                    </option>
                  ))}

                  <option value={BARU}>
                    + Tambah urusan baru
                  </option>
                </select>

                <Pesan teks={errors.urusan} />

                {urusanIsBaru && (
                  <div className="space-y-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div>
                      <Label wajib>Kode Urusan</Label>
                      <input
                        type="text"
                        value={urusanBaruKode}
                        onChange={(e) => {
                          setUrusanBaruKode(e.target.value);
                          hapusError("urusanKode");
                        }}
                        placeholder="Contoh: 5.03"
                        className={inputClass}
                      />
                      <Pesan teks={errors.urusanKode} />
                    </div>

                    <div>
                      <Label wajib>Nama Urusan</Label>
                      <input
                        type="text"
                        value={urusanBaruNama}
                        onChange={(e) => {
                          setUrusanBaruNama(e.target.value);
                          hapusError("urusanNama");
                        }}
                        placeholder="Contoh: KEPEGAWAIAN"
                        className={inputClass}
                      />
                      <Pesan teks={errors.urusanNama} />
                    </div>
                  </div>
                )}
              </div>

              {/* FORM PROGRAM */}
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
                    {!urusanId
                      ? "Pilih urusan terlebih dahulu"
                      : "Pilih program"}
                  </option>

                  {programList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} - {p.nama}
                    </option>
                  ))}

                  <option value={BARU}>
                    + Tambah program baru
                  </option>
                </select>

                <Pesan teks={errors.program} />

                {programIsBaru && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div className="md:col-span-2">
                      <Label wajib>Kode & Nama Program</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Kode"
                          value={pKode}
                          onChange={(e) => {
                            setPKode(e.target.value);
                            hapusError("pKode");
                          }}
                          className={`${inputClass} w-full sm:w-1/3`}
                        />
                        <input
                          type="text"
                          placeholder="Nama Program"
                          value={pNama}
                          onChange={(e) => {
                            setPNama(e.target.value);
                            hapusError("pNama");
                          }}
                          className={inputClass}
                        />
                      </div>
                      <Pesan teks={errors.pKode || errors.pNama} />
                    </div>

                    <div className="md:col-span-2">
                      <Label wajib>Indikator Program</Label>
                      <input
                        type="text"
                        value={pIndikator}
                        onChange={(e) => {
                          setPIndikator(e.target.value);
                          hapusError("pIndikator");
                        }}
                        className={inputClass}
                      />
                      <Pesan teks={errors.pIndikator} />
                    </div>
                  </div>
                )}
              </div>

              {/* FORM KEGIATAN */}
              {tampilKegiatan && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label
                    wajib={!programIsBaru}
                    opsional={programIsBaru}
                  >
                    Kegiatan
                  </Label>

                  <select
                    value={kegiatanPilih}
                    onChange={(e) => {
                      setKegiatanPilih(e.target.value);
                      hapusError("kegiatan");
                    }}
                    className={`${inputClass} cursor-pointer mb-3`}
                  >
                    <option value="">
                      {programIsBaru
                        ? "Tidak menambah kegiatan"
                        : "Pilih kegiatan"}
                    </option>

                    {kegiatanList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.kode} - {k.nama}
                      </option>
                    ))}

                    <option value={BARU}>
                      + Tambah kegiatan baru
                    </option>
                  </select>

                  {kegiatanIsBaru && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 border border-slate-200 rounded-lg">
                      <div className="md:col-span-2">
                        <Label wajib>Kode & Nama Kegiatan</Label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder="Kode"
                            value={kKode}
                            onChange={(e) => {
                              setKKode(e.target.value);
                              hapusError("kKode");
                            }}
                            className={`${inputClass} w-full sm:w-1/3`}
                          />
                          <input
                            type="text"
                            placeholder="Nama Kegiatan"
                            value={kNama}
                            onChange={(e) => {
                              setKNama(e.target.value);
                              hapusError("kNama");
                            }}
                            className={inputClass}
                          />
                        </div>
                        <Pesan teks={errors.kKode || errors.kNama} />
                      </div>

                      <div className="md:col-span-2">
                        <Label wajib>Indikator Kegiatan</Label>
                        <input
                          type="text"
                          value={kIndikator}
                          onChange={(e) => {
                            setKIndikator(e.target.value);
                            hapusError("kIndikator");
                          }}
                          className={inputClass}
                        />
                        <Pesan teks={errors.kIndikator} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* FORM SUB KEGIATAN */}
              {tampilSub && (
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50">
                  <Label
                    wajib={!kegiatanIsBaru}
                    opsional={kegiatanIsBaru}
                  >
                    Sub Kegiatan
                  </Label>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white p-3 border border-slate-200 rounded-lg">
                    <div className="md:col-span-2">
                      <Label wajib>Kode & Nama Sub Kegiatan</Label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Kode"
                          value={sKode}
                          onChange={(e) => {
                            setSKode(e.target.value);
                            hapusError("sKode");
                          }}
                          className={`${inputClass} w-full sm:w-1/3`}
                        />
                        <input
                          type="text"
                          placeholder="Nama Sub Kegiatan"
                          value={sNama}
                          onChange={(e) => {
                            setSNama(e.target.value);
                            hapusError("sNama");
                          }}
                          className={inputClass}
                        />
                      </div>
                      <Pesan teks={errors.sKode || errors.sNama} />
                    </div>

                    <div className="md:col-span-2">
                      <Label wajib>Indikator Sub Kegiatan</Label>
                      <input
                        type="text"
                        value={sIndikator}
                        onChange={(e) => {
                          setSIndikator(e.target.value);
                          hapusError("sIndikator");
                        }}
                        className={inputClass}
                      />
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

            <div className="px-4 sm:px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-400">
                * Wajib diisi
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
                >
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