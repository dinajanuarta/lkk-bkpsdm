"use client";

import { useState, useEffect } from "react";
import { MasterData, RealisasiItem, Urusan } from "@/types/lkk";
import { DAFTAR_BIDANG, DAFTAR_URUSAN, cocokUrusan, cariUrusanId } from "@/lib/constants";
import { hitungKinerja } from "@/lib/kinerja";
import { cekRelasiMasterData } from "@/lib/masterDataRelations";
import MasterDataModal from "@/components/superadmin/modals/MasterDataModal";
import KelolaMasterDataModal from "@/components/superadmin/modals/KelolaMasterDataModal";
import ConfirmModal from "@/components/common/ConfirmModal";
import type { TambahPayload, EditPayload } from "@/components/superadmin/modals/MasterDataModal";

interface MasterDataTabProps {
  dataList: MasterData[];
  riwayatRealisasi: RealisasiItem[];
  onTambah: (payload: TambahPayload) => void;
  onEdit: (id: string, payload: EditPayload) => void;
  onHapusPermanen: (id: string) => void;
  onToggleActive: (id: string, nextActive: boolean) => void;
  // Dipakai sekali bila data masih kosong, untuk mengisi data contoh
  onIsiDataAwal: (data: MasterData[]) => void;
  onNotify?: (type: "success" | "error" | "warning" | "info", message: string) => void;
}

// DATA DUMMY (SUDAH DIKUNCI isLocked: true)
const DUMMY_DATA: MasterData[] = [
  { id: "P1", parent_id: null, bidang_id: "BID001", urusan_id: "5.03", tipe: "program", kode: "5.03.01", nama: "PROGRAM PENUNJANG URUSAN PEMERINTAHAN DAERAH KABUPATEN/KOTA", indikator: "Persentase capaian kinerja perangkat daerah", targetVolume: "100", satuan: "%", targetAnggaran: "10733889254", realisasiAnggaran: "8031353103", isLocked: true, isActive: true },
  { id: "K1", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01", nama: "Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah", indikator: "Persentase Perencanaan, Penganggaran, dan Evaluasi Kinerja yang Tertib", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
  { id: "S1", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0001", nama: "Penyusunan Dokumen Perencanaan Perangkat Daerah", indikator: "Jumlah Dokumen Perencanaan Perangkat Daerah", targetVolume: "2", satuan: "Dokumen", targetAnggaran: "485200000", realisasiAnggaran: "412420000", isLocked: true, isActive: true },
  { id: "S2", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0006", nama: "Koordinasi dan Penyusunan Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD", indikator: "Jumlah Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD", targetVolume: "4", satuan: "Laporan", targetAnggaran: "275000000", realisasiAnggaran: "206250000", isLocked: true, isActive: true },
  { id: "S3", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0007", nama: "Evaluasi Kinerja Perangkat Daerah", indikator: "Jumlah Laporan Evaluasi Kinerja Perangkat Daerah", targetVolume: "4", satuan: "Laporan", targetAnggaran: "198400000", realisasiAnggaran: "148800000", isLocked: true, isActive: true },
  { id: "S4", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0008", nama: "Penyelenggaraan Walidata Pendukung Statistik Sektoral Daerah", indikator: "Jumlah Dokumen Hasil Penyelenggaraan Walidata Pendukung Statistik Sektoral Daerah", targetVolume: "1", satuan: "Buku", targetAnggaran: "520000000", realisasiAnggaran: "380000000", isLocked: true, isActive: true },
  { id: "S5", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0009", nama: "Pelaksanaan Pengumpulan Data Statistik Sektoral Daerah", indikator: "Jumlah Data Statistik Sektoral Daerah yang Telah Dikumpulkan dan Diproses Lingkup Perangkat Daerah", targetVolume: "1", satuan: "Data", targetAnggaran: "340500000", realisasiAnggaran: "315800000", isLocked: true, isActive: true },
  { id: "K2", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01.2.02", nama: "Administrasi Keuangan Perangkat Daerah", indikator: "Persentase Administrasi Keuangan Perangkat Daerah yang Terkelola dengan Tertib dan Akuntabel", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
  { id: "S6", parent_id: "K2", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.02.0001", nama: "Penyediaan Gaji dan Tunjangan ASN", indikator: "Jumlah Orang yang Menerima Gaji dan Tunjangan ASN", targetVolume: "12", satuan: "Bulan", targetAnggaran: "8914789254", realisasiAnggaran: "6568083103", isLocked: true, isActive: true },
  { id: "S7", parent_id: "K2", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.02.0003", nama: "Pelaksanaan Penatausahaan dan Pengujian/Verifikasi Keuangan SKPD", indikator: "Jumlah Dokumen Penatausahaan dan Pengujian/Verifikasi Keuangan SKPD", targetVolume: "1", satuan: "Dokumen", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
];

const KUNCI_TABEL = "master_tabel_terpilih";

type BarisTabel =
  | { jenis: "urusan"; urusan: Urusan }
  | { jenis: "item"; item: MasterData };

interface Opsi {
  value: string;
  judul: string;
  keterangan?: string;
}

interface DropdownHierarkiProps {
  label: string;
  placeholder: string;
  opsi: Opsi[];
  value: string;
  onChange: (value: string) => void;
  terbuka: boolean;
  onToggle: () => void;
  disabled?: boolean;
  labelSemua?: string;
}

function IkonChevron({ naik }: { naik?: boolean }) {
  return (
    <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${naik ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

function DropdownHierarki({
  label,
  placeholder,
  opsi,
  value,
  onChange,
  terbuka,
  onToggle,
  disabled,
  labelSemua,
}: DropdownHierarkiProps) {
  const terpilih = opsi.find(o => o.value === value);
  const teksTerpilih = terpilih ? terpilih.judul : value === "" && labelSemua ? labelSemua : "";

  if (!terbuka) {
    return (
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        className="w-full flex items-center justify-between gap-3 text-left border border-slate-200 rounded-lg px-4 py-2.5 bg-white hover:border-slate-300 disabled:bg-slate-50 disabled:cursor-not-allowed transition cursor-pointer"
      >
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{label}</span>
          <span className={`block text-sm font-semibold truncate ${teksTerpilih ? "text-slate-800" : "text-slate-400"}`}>
            {teksTerpilih || placeholder}
          </span>
        </span>
        <IkonChevron />
      </button>
    );
  }

  const barisOpsi = (o: Opsi) => {
    const aktif = o.value === value;
    return (
      <li key={o.value || "__semua__"}>
        <button
          type="button"
          onClick={() => onChange(o.value)}
          className={`w-full flex items-start gap-2 px-3 py-2.5 rounded-md text-left text-xs transition cursor-pointer ${
            aktif ? "bg-blue-50 text-[#1D4ED8] font-semibold" : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <span className="w-4 shrink-0">{aktif ? "✓" : ""}</span>
          <span className="min-w-0">
            <span className="block">{o.judul}</span>
            {o.keterangan && <span className={`block mt-0.5 font-normal ${aktif ? "text-blue-500" : "text-slate-400"}`}>{o.keterangan}</span>}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="border border-slate-300 rounded-lg bg-white overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer"
      >
        <span className="text-sm font-semibold text-slate-800">Pilih {label}</span>
        <IkonChevron naik />
      </button>
      <ul className="border-t border-slate-100 max-h-72 overflow-y-auto p-1.5 space-y-0.5">
        {labelSemua && barisOpsi({ value: "", judul: labelSemua })}
        {opsi.map(barisOpsi)}
        {opsi.length === 0 && (
          <li className="px-3 py-3 text-xs text-slate-400">Belum ada data aktif. Gunakan tombol Tambah untuk menambahkannya.</li>
        )}
      </ul>
    </div>
  );
}

export default function MasterDataTab({
  dataList,
  riwayatRealisasi,
  onTambah,
  onEdit,
  onHapusPermanen,
  onToggleActive,
  onIsiDataAwal,
  onNotify,
}: MasterDataTabProps) {
  const currentData = dataList.length > 0 ? dataList : DUMMY_DATA;

  useEffect(() => {
    if (dataList.length === 0) onIsiDataAwal(DUMMY_DATA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [selectedBidang, setSelectedBidang] = useState(DAFTAR_BIDANG[0]?.id ?? "");
  const [selectedUrusanId, setSelectedUrusanId] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [selectedKegiatanId, setSelectedKegiatanId] = useState("");
  const [selectedSubkegiatanId, setSelectedSubkegiatanId] = useState("");
  const [selectedIndikatorId, setSelectedIndikatorId] = useState("");
  const [dropdownTerbuka, setDropdownTerbuka] = useState<string | null>(null);
  const [idTersimpan, setIdTersimpan] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem(KUNCI_TABEL) || "[]");
    } catch {
      return [];
    }
  });
  const [pesanSimpan, setPesanSimpan] = useState("");

  // Modal Tambah / Edit
  const [modal, setModal] = useState<{
    mode: "tambah" | "edit";
    item?: MasterData;
    key: number;
  } | null>(null);

  // Modal Kelola Semua Data Master
  const [isKelolaModalOpen, setIsKelolaModalOpen] = useState(false);

  // Popup Konfirmasi Delete / Nonaktifkan / Aktifkan
  const [confirmTarget, setConfirmTarget] = useState<{
    item: MasterData;
    action: "delete" | "deactivate" | "activate";
    reasons: string[];
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Cek apakah Program/Kegiatan relevan untuk bidang yang dipilih (mendukung lintas bidang sesuai pedoman RINCIAN)
  const kegiatanCocokBidang = (keg: MasterData): boolean => {
    if (!selectedBidang) return true;
    const subs = currentData.filter(
      (s) => s.tipe === "subkegiatan" && s.isActive !== false && s.parent_id === keg.id
    );
    if (subs.length > 0) return subs.some((s) => s.bidang_id === selectedBidang);
    return keg.bidang_id === selectedBidang;
  };

  const programCocokBidang = (prog: MasterData): boolean => {
    if (!selectedBidang) return true;
    const kegs = currentData.filter(
      (k) => k.tipe === "kegiatan" && k.isActive !== false && k.parent_id === prog.id
    );
    if (kegs.length > 0) return kegs.some(kegiatanCocokBidang);
    return prog.bidang_id === selectedBidang;
  };

  // Pilihan dropdown hanya menampilkan data AKTIF (isActive !== false)
  const programs = currentData.filter(
    d =>
      d.tipe === "program" &&
      d.isActive !== false &&
      programCocokBidang(d) &&
      cocokUrusan(d, selectedUrusanId)
  );
  const kegiatans = currentData.filter(
    d =>
      d.tipe === "kegiatan" &&
      d.isActive !== false &&
      d.parent_id === selectedProgramId &&
      kegiatanCocokBidang(d)
  );
  const subkegiatans = currentData.filter(
    d =>
      d.tipe === "subkegiatan" &&
      d.isActive !== false &&
      d.parent_id === selectedKegiatanId &&
      (!selectedBidang || d.bidang_id === selectedBidang)
  );

  const selectedSubItem = currentData.find((d) => d.id === selectedSubkegiatanId);
  const extraIndikators = currentData.filter(
    (d) => d.tipe === "indikator" && d.isActive !== false && d.parent_id === selectedSubkegiatanId
  );
  const indikatorsAktif: MasterData[] = [
    ...(selectedSubItem && selectedSubItem.isActive !== false && selectedSubItem.indikator && selectedSubItem.indikator !== "-"
      ? [selectedSubItem]
      : []),
    ...extraIndikators,
  ];

  const programDari = (d: MasterData): MasterData | undefined => {
    if (d.tipe === "program") return d;
    if (d.tipe === "indikator") {
      const sub = currentData.find((x) => x.id === d.parent_id);
      return sub ? programDari(sub) : undefined;
    }
    const induk = currentData.find(x => x.id === d.parent_id);
    if (!induk) return undefined;
    return induk.tipe === "program" ? induk : currentData.find(x => x.id === induk.parent_id);
  };

  // Kandidat indikator yang akan disimpan ke tabel
  const kandidat = currentData.filter(d => {
    if (d.isActive === false) return false;
    if (selectedBidang) {
      if (d.tipe === "program" && !programCocokBidang(d)) return false;
      if (d.tipe === "kegiatan" && !kegiatanCocokBidang(d)) return false;
      if ((d.tipe === "subkegiatan" || d.tipe === "indikator") && d.bidang_id !== selectedBidang) {
        return false;
      }
    }
    if (selectedUrusanId) {
      const prog = programDari(d);
      if (!prog || !cocokUrusan(prog, selectedUrusanId)) return false;
    }
    if (selectedIndikatorId) return d.id === selectedIndikatorId;
    if (selectedSubkegiatanId) {
      return d.id === selectedSubkegiatanId || (d.tipe === "indikator" && d.parent_id === selectedSubkegiatanId);
    }
    if (selectedKegiatanId) {
      return (
        d.id === selectedKegiatanId ||
        (d.tipe === "subkegiatan" && d.parent_id === selectedKegiatanId)
      );
    }
    if (selectedProgramId) return programDari(d)?.id === selectedProgramId;
    return true;
  });

  const urutKode = (a: MasterData, b: MasterData) =>
    a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: "base" });
  const kandidatBaru = kandidat.filter(d => !idTersimpan.includes(d.id));
  const namaBidang = (id: string) => DAFTAR_BIDANG.find(b => b.id === id)?.nama ?? id;

  const kinerja = hitungKinerja(currentData, (idSub) =>
    riwayatRealisasi
      .filter(r => r.target_id === idSub)
      .reduce((sum, r) => sum + Number(r.volume), 0)
  );

  // Tabel tetap menampilkan data yang pernah disimpan termasuk data nonaktif agar riwayat tidak hilang
  const idTampil = new Set<string>(idTersimpan);
  idTersimpan.forEach(id => {
    let induk = currentData.find(x => x.id === currentData.find(d => d.id === id)?.parent_id);
    while (induk) {
      idTampil.add(induk.id);
      const idInduk: string | null = induk.parent_id;
      induk = idInduk ? currentData.find(x => x.id === idInduk) : undefined;
    }
  });

  // Susun baris: urusan → program → kegiatan → sub kegiatan → (indikator tambahan bila ada)
  const baris: BarisTabel[] = [];
  const programTampil = currentData.filter(d => d.tipe === "program" && idTampil.has(d.id)).sort(urutKode);
  [...DAFTAR_URUSAN.map(u => u.id), ""].forEach(idUrusan => {
    const programUrusan = programTampil.filter(p => cariUrusanId(p) === idUrusan);
    if (programUrusan.length === 0) return;
    const urusan = DAFTAR_URUSAN.find(u => u.id === idUrusan);
    if (urusan) baris.push({ jenis: "urusan", urusan });
    programUrusan.forEach(p => {
      baris.push({ jenis: "item", item: p });
      currentData
        .filter(d => d.tipe === "kegiatan" && d.parent_id === p.id && idTampil.has(d.id))
        .sort(urutKode)
        .forEach(k => {
          baris.push({ jenis: "item", item: k });
          currentData
            .filter(d => d.tipe === "subkegiatan" && d.parent_id === k.id && idTampil.has(d.id))
            .sort(urutKode)
            .forEach(sk => {
              baris.push({ jenis: "item", item: sk });
              currentData
                .filter(d => d.tipe === "indikator" && d.parent_id === sk.id && idTampil.has(d.id))
                .sort(urutKode)
                .forEach(ind => baris.push({ jenis: "item", item: ind }));
            });
        });
    });
  });
  const jumlahIndikator = baris.filter(b => b.jenis === "item").length;

  // Nomor urut hierarki (1, 1.1, 1.1.1)
  const nomorItem: Record<string, string> = {};
  [...DAFTAR_URUSAN.map(u => u.id), ""].forEach(idUrusan => {
    currentData
      .filter(d => d.tipe === "program" && cariUrusanId(d) === idUrusan)
      .sort(urutKode)
      .forEach((p, i) => {
        const noP = String(i + 1);
        nomorItem[p.id] = noP;
        currentData
          .filter(d => d.tipe === "kegiatan" && d.parent_id === p.id)
          .sort(urutKode)
          .forEach((k, j) => {
            const noK = `${noP}.${j + 1}`;
            nomorItem[k.id] = noK;
            currentData
              .filter(d => d.tipe === "subkegiatan" && d.parent_id === k.id)
              .sort(urutKode)
              .forEach((sk, m) => {
                const noSk = `${noK}.${m + 1}`;
                nomorItem[sk.id] = noSk;
                currentData
                  .filter(d => d.tipe === "indikator" && d.parent_id === sk.id)
                  .sort(urutKode)
                  .forEach((ind, n) => {
                    nomorItem[ind.id] = `${noSk}.${n + 1}`;
                  });
              });
          });
      });
  });

  const simpanDaftar = (ids: string[]) => {
    setIdTersimpan(ids);
    localStorage.setItem(KUNCI_TABEL, JSON.stringify(ids));
  };

  const simpanKeTabel = () => {
    if (kandidatBaru.length === 0) return;
    simpanDaftar([...idTersimpan, ...kandidatBaru.map(d => d.id)]);
    setPesanSimpan(`✓ ${kandidatBaru.length} indikator disimpan ke tabel.`);
    onNotify?.("success", `${kandidatBaru.length} indikator berhasil disimpan ke tabel.`);
  };

  const turunanDari = (id: string): string[] => {
    const anak = currentData.filter(d => d.parent_id === id).map(d => d.id);
    return anak.flatMap(a => [a, ...turunanDari(a)]);
  };

  const lepasDariTabel = (id: string) => {
    const dibuang = new Set([id, ...turunanDari(id)]);
    simpanDaftar(idTersimpan.filter(x => !dibuang.has(x)));
    onNotify?.("info", "Baris dikeluarkan dari tampilan tabel (data master tetap tersimpan).");
  };

  // ---------- Penanganan Delete / Nonaktifkan dengan Cek Relasi ----------
  const handleRequestDelete = (item: MasterData) => {
    const relasi = cekRelasiMasterData(item, currentData, riwayatRealisasi);
    setConfirmTarget({
      item,
      action: relasi.isUsed ? "deactivate" : "delete",
      reasons: relasi.reasons,
    });
  };

  const handleRequestToggleActive = (item: MasterData) => {
    const nextActive = item.isActive === false;
    if (nextActive) {
      setConfirmTarget({ item, action: "activate", reasons: [] });
    } else {
      handleRequestDelete(item);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setIsDeleting(true);
    try {
      const { item, action } = confirmTarget;
      if (action === "delete") {
        onHapusPermanen(item.id);
        if (idTersimpan.includes(item.id)) {
          simpanDaftar(idTersimpan.filter((x) => x !== item.id));
        }
        if (selectedProgramId === item.id) {
          setSelectedProgramId("");
          setSelectedKegiatanId("");
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedKegiatanId === item.id) {
          setSelectedKegiatanId("");
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedSubkegiatanId === item.id) {
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedIndikatorId === item.id) {
          setSelectedIndikatorId("");
        }
      } else if (action === "deactivate") {
        onToggleActive(item.id, false);
        if (selectedProgramId === item.id) {
          setSelectedProgramId("");
          setSelectedKegiatanId("");
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedKegiatanId === item.id) {
          setSelectedKegiatanId("");
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedSubkegiatanId === item.id) {
          setSelectedSubkegiatanId("");
          setSelectedIndikatorId("");
        } else if (selectedIndikatorId === item.id) {
          setSelectedIndikatorId("");
        }
      } else if (action === "activate") {
        onToggleActive(item.id, true);
      }
      setConfirmTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatAngka = (val: string | number) => {
    const num = Number(val || 0);
    return new Intl.NumberFormat("id-ID").format(num);
  };

  const desimal = (v: number) =>
    v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const toggle = (kunci: string) => setDropdownTerbuka(prev => (prev === kunci ? null : kunci));

  // ---- Opsi untuk tiap dropdown (hanya data aktif) ----
  const opsiBidang: Opsi[] = DAFTAR_BIDANG.map(b => ({ value: b.id, judul: b.nama }));
  const opsiUrusan: Opsi[] = DAFTAR_URUSAN.map(u => ({ value: u.id, judul: `${u.id} - ${u.nama}` }));
  const opsiProgram: Opsi[] = programs.map(p => ({ value: p.id, judul: `${p.kode} - ${p.nama}`, keterangan: p.indikator }));
  const opsiKegiatan: Opsi[] = kegiatans.map(k => ({ value: k.id, judul: `${k.kode} - ${k.nama}`, keterangan: k.indikator }));
  const opsiSub: Opsi[] = subkegiatans.map(s => ({ value: s.id, judul: `${s.kode} - ${s.nama}`, keterangan: s.indikator }));
  const opsiIndikator: Opsi[] = indikatorsAktif.map(ind => ({
    value: ind.id,
    judul: `${ind.kode} - ${ind.indikator}`,
    keterangan: `Target: ${ind.targetVolume} ${ind.satuan} · Pagu: Rp ${formatAngka(ind.targetAnggaran)}`,
  }));

  // ---- Nilai awal popup Tambah mengikuti pilihan yang sedang aktif ----
  const programAktif = currentData.find(p => p.id === selectedProgramId);
  const urusanDefault = selectedUrusanId || (programAktif ? cariUrusanId(programAktif) : "");
  const defaults = {
    bidang_id: selectedBidang,
    urusan_id: urusanDefault,
    programId: urusanDefault ? selectedProgramId : "",
    kegiatanId: urusanDefault ? selectedKegiatanId : "",
    subkegiatanId: selectedSubkegiatanId,
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-20 text-slate-800">

      {/* HEADER HALAMAN */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Perencanaan / Program & Indikator
          </p>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">Program & indikator</h2>
          <p className="text-xs text-slate-500 mt-1">
            Kelola urusan, program, kegiatan, sub kegiatan, dan indikator dalam satu hierarki.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsKelolaModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 rounded-lg shadow-xs transition cursor-pointer"
          >
            <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
            </svg>
            Kelola Data
          </button>
          <button
            type="button"
            onClick={() => setModal({ mode: "tambah", key: Date.now() })}
            className="inline-flex items-center justify-center gap-2 bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Tambah
          </button>
        </div>
      </div>

      {/* HIERARKI PERENCANAAN */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">Hierarki perencanaan</h3>
        <p className="text-xs text-slate-500 mt-0.5 pb-4 border-b border-slate-100">
          Pilih dari tingkat urusan hingga indikator.
        </p>

        <div className="space-y-3 mt-4">
          <DropdownHierarki
            label="Bidang"
            placeholder="Pilih bidang"
            opsi={opsiBidang}
            value={selectedBidang}
            labelSemua="Semua Bidang"
            terbuka={dropdownTerbuka === "bidang"}
            onToggle={() => toggle("bidang")}
            onChange={(v) => {
              setSelectedBidang(v);
              setSelectedProgramId("");
              setSelectedKegiatanId("");
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Urusan"
            placeholder="Pilih urusan"
            opsi={opsiUrusan}
            value={selectedUrusanId}
            labelSemua="Semua Urusan"
            terbuka={dropdownTerbuka === "urusan"}
            onToggle={() => toggle("urusan")}
            onChange={(v) => {
              setSelectedUrusanId(v);
              setSelectedProgramId("");
              setSelectedKegiatanId("");
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Program"
            placeholder="Pilih program"
            opsi={opsiProgram}
            value={selectedProgramId}
            labelSemua="Semua Program"
            terbuka={dropdownTerbuka === "program"}
            onToggle={() => toggle("program")}
            onChange={(v) => {
              setSelectedProgramId(v);
              setSelectedKegiatanId("");
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Kegiatan"
            placeholder="Pilih kegiatan"
            opsi={opsiKegiatan}
            value={selectedKegiatanId}
            labelSemua="Semua Kegiatan"
            disabled={!selectedProgramId}
            terbuka={dropdownTerbuka === "kegiatan"}
            onToggle={() => toggle("kegiatan")}
            onChange={(v) => {
              setSelectedKegiatanId(v);
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Sub Kegiatan"
            placeholder="Pilih sub kegiatan"
            opsi={opsiSub}
            value={selectedSubkegiatanId}
            labelSemua="Semua Sub Kegiatan"
            disabled={!selectedKegiatanId}
            terbuka={dropdownTerbuka === "sub"}
            onToggle={() => toggle("sub")}
            onChange={(v) => {
              setSelectedSubkegiatanId(v);
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Indikator"
            placeholder="Pilih indikator"
            opsi={opsiIndikator}
            value={selectedIndikatorId}
            labelSemua="Semua Indikator"
            disabled={!selectedSubkegiatanId}
            terbuka={dropdownTerbuka === "indikator"}
            onToggle={() => toggle("indikator")}
            onChange={(v) => {
              setSelectedIndikatorId(v);
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />
        </div>

        {/* Simpan pilihan ke tabel */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={`text-xs ${pesanSimpan ? "text-emerald-600 font-semibold" : "text-slate-500"}`}>
            {pesanSimpan ||
              (kandidatBaru.length > 0
                ? `${kandidatBaru.length} indikator siap disimpan ke tabel.`
                : kandidat.length > 0
                  ? "Semua indikator pada pilihan ini sudah ada di tabel."
                  : "Pilih bidang hingga indikator, lalu simpan ke tabel.")}
          </p>
          <button
            type="button"
            onClick={simpanKeTabel}
            disabled={kandidatBaru.length === 0}
            className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm transition ${
              kandidatBaru.length > 0
                ? "bg-[#1D4ED8] hover:bg-[#2563EB] cursor-pointer"
                : "bg-gray-400 cursor-not-allowed"
            }`}
          >
            Simpan{kandidatBaru.length > 0 ? ` (${kandidatBaru.length})` : ""}
          </button>
        </div>
      </div>

      {/* TABEL EVALUASI KINERJA */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-slate-800">Evaluasi Kinerja dan Realisasi Anggaran SKPD</h3>
            <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
              {jumlahIndikator} Indikator
            </span>
          </div>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[1250px] text-[11px] border-collapse border border-black">
            <thead>
              <tr className="bg-[#B7DEE8] text-black">
                <th rowSpan={2} className="border border-black p-1.5 align-middle w-[130px]">KODE PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                <th rowSpan={2} className="border border-black p-1.5 align-middle min-w-[220px]">NAMA PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                <th rowSpan={2} className="border border-black p-1.5 align-middle min-w-[220px]">INDIKATOR/TOLOK UKUR KINERJA</th>
                <th colSpan={2} className="border border-black p-1.5">TARGET KINERJA</th>
                <th colSpan={2} className="border border-black p-1.5">REALISASI KINERJA</th>
                <th rowSpan={2} className="border border-black p-1.5 align-middle">SATUAN</th>
                <th colSpan={2} className="border border-black p-1.5">CAPAIAN KINERJA (%)</th>
                <th rowSpan={2} className="border border-black p-1.5 align-middle">KETERANGAN/ RATA-RATA CAPAIAN KINERJA (%)</th>
                <th rowSpan={3} className="border border-black p-1.5 align-middle w-[96px]">AKSI</th>
              </tr>
              <tr className="bg-[#B7DEE8] text-black">
                <th className="border border-black p-1.5">ANGGARAN (Rp)</th>
                <th className="border border-black p-1.5">KOEFISIEN/ VOLUME</th>
                <th className="border border-black p-1.5">ANGGARAN (Rp)</th>
                <th className="border border-black p-1.5">KOEFISIEN/ VOLUME</th>
                <th className="border border-black p-1.5">ANGGARAN/ KEUANGAN</th>
                <th className="border border-black p-1.5">OUTCOME/ OUTPUT</th>
              </tr>
              <tr className="bg-[#FFFF00] font-bold text-center text-black">
                {["(1)", "(2)", "(3)", "(4)", "(5)", "(6)", "(7)", "(8)", "(9)", "(10)", "(11)"].map(n => (
                  <td key={n} className="border border-black p-0.5">{n}</td>
                ))}
              </tr>
            </thead>

            <tbody>
              {baris.length === 0 ? (
                <tr>
                  <td colSpan={12} className="border border-black py-10 text-center text-slate-400 text-sm">
                    Belum ada indikator di tabel. Pilih dari hierarki di atas lalu klik Simpan.
                  </td>
                </tr>
              ) : (
                baris.map((b) => {
                  if (b.jenis === "urusan") {
                    const k = kinerja.perUrusan[b.urusan.id];
                    return (
                      <tr key={`urusan-${b.urusan.id}`} className="bg-white font-bold align-top">
                        <td className="border border-black p-1.5 text-left">{b.urusan.id}</td>
                        <td className="border border-black p-1.5 text-left">{b.urusan.nama.toUpperCase()}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(k.targetAnggaran)}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(k.realisasiAnggaran)}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-center tabular-nums">{desimal(k.persenKeuangan)}</td>
                        <td className="border border-black p-1.5 text-center tabular-nums">{desimal(k.persenOutput)}</td>
                        <td className="border border-black p-1.5 text-center tabular-nums">{desimal((k.persenKeuangan + k.persenOutput) / 2)}</td>
                        <td className="border border-black p-1.5"></td>
                      </tr>
                    );
                  }

                  const item = b.item;
                  const k = kinerja.perItem[item.id];
                  if (!k) return null;
                  const isProgram = item.tipe === "program";
                  const isKegiatan = item.tipe === "kegiatan";
                  const isIndikator = item.tipe === "indikator";
                  const isInduk = isProgram || isKegiatan;
                  const warnaBaris = isProgram ? "bg-[#F79646] font-bold" : isKegiatan ? "bg-[#FDE9D9] font-semibold" : "bg-white";
                  const indent = isProgram ? "" : isKegiatan ? "pl-3" : isIndikator ? "pl-9" : "pl-6";
                  const volumeRealisasi =
                    k.realisasiVolume === null
                      ? ""
                      : isInduk || !Number.isInteger(k.realisasiVolume)
                        ? desimal(k.realisasiVolume)
                        : String(k.realisasiVolume);

                  return (
                    <tr key={item.id} className={`${warnaBaris} align-top`}>
                      <td className="border border-black p-1.5 text-left whitespace-nowrap">{item.kode}</td>
                      <td className="border border-black p-1.5 text-left">
                        <div className={`flex gap-2 ${indent}`}>
                          <span className="shrink-0 min-w-[2rem]">{nomorItem[item.id]}</span>
                          <span>
                            {item.nama}
                            {item.isActive === false && (
                              <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-red-100 text-red-700">
                                Nonaktif
                              </span>
                            )}
                            {!isInduk && (
                              <span className="block text-[10px] font-normal opacity-60">{namaBidang(item.bidang_id)}</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="border border-black p-1.5 text-left">{item.indikator}</td>
                      <td className="border border-black p-1.5 text-right tabular-nums whitespace-nowrap">{formatAngka(k.targetAnggaran)}</td>
                      <td className="border border-black p-1.5 text-center tabular-nums">{isInduk ? desimal(100) : k.targetVolume}</td>
                      <td className="border border-black p-1.5 text-right tabular-nums whitespace-nowrap">{formatAngka(k.realisasiAnggaran)}</td>
                      <td className="border border-black p-1.5 text-center tabular-nums">{volumeRealisasi}</td>
                      <td className="border border-black p-1.5 text-center">{k.satuan}</td>
                      <td className="border border-black p-1.5 text-center tabular-nums">{desimal(k.persenKeuangan)}</td>
                      <td className="border border-black p-1.5 text-center tabular-nums">{desimal(k.persenOutput)}</td>
                      <td className="border border-black p-1.5 text-center tabular-nums">{desimal((k.persenKeuangan + k.persenOutput) / 2)}</td>
                      <td className="border border-black p-1 text-center whitespace-nowrap bg-white font-normal">
                        <div className="inline-flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: "edit", item, key: Date.now() })}
                            title={`Edit ${isProgram ? "program" : isKegiatan ? "kegiatan" : isIndikator ? "indikator" : "sub kegiatan"}`}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => lepasDariTabel(item.id)}
                            title="Keluarkan dari tampilan tabel (data master tetap ada)"
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDelete(item)}
                            title={item.isActive === false ? "Data sudah nonaktif" : "Hapus / Nonaktifkan data master"}
                            disabled={item.isActive === false}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POPUP TAMBAH / EDIT */}
      {modal && (
        <MasterDataModal
          key={modal.key}
          mode={modal.mode}
          dataList={currentData}
          editItem={modal.item}
          defaults={defaults}
          onClose={() => setModal(null)}
          onSimpanTambah={onTambah}
          onSimpanEdit={onEdit}
        />
      )}

      {/* POPUP KELOLA SEMUA DATA MASTER */}
      {isKelolaModalOpen && (
        <KelolaMasterDataModal
          allData={currentData}
          onClose={() => setIsKelolaModalOpen(false)}
          onSimpanEdit={onEdit}
          onRequestDelete={handleRequestDelete}
          onToggleActive={handleRequestToggleActive}
        />
      )}

      {/* POPUP KONFIRMASI DELETE / NONAKTIFKAN / AKTIFKAN */}
      <ConfirmModal
        isOpen={!!confirmTarget}
        title={
          confirmTarget?.action === "delete"
            ? "Konfirmasi Hapus Data"
            : confirmTarget?.action === "deactivate"
              ? "Data Masih Digunakan"
              : "Aktifkan Kembali Data"
        }
        message={
          confirmTarget?.action === "delete"
            ? "Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan."
            : confirmTarget?.action === "deactivate"
              ? "Data ini tidak dapat dihapus secara permanen karena masih digunakan. Anda dapat menonaktifkan data agar tidak muncul pada pilihan input baru namun riwayat laporan lama tetap terjaga."
              : "Data ini akan diaktifkan kembali dan muncul pada pilihan dropdown untuk input baru."
        }
        itemName={
          confirmTarget
            ? `${confirmTarget.item.kode} - ${confirmTarget.item.tipe === "indikator" ? confirmTarget.item.indikator : confirmTarget.item.nama}`
            : undefined
        }
        notice={
          confirmTarget?.action === "deactivate" && confirmTarget.reasons.length > 0
            ? `Alasan: Data ${confirmTarget.reasons.join(" serta ")}.`
            : undefined
        }
        confirmLabel={
          confirmTarget?.action === "delete"
            ? "Ya, Hapus"
            : confirmTarget?.action === "deactivate"
              ? "Nonaktifkan Data"
              : "Ya, Aktifkan"
        }
        variant={
          confirmTarget?.action === "delete"
            ? "danger"
            : confirmTarget?.action === "deactivate"
              ? "warning"
              : "primary"
        }
        isLoading={isDeleting}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
