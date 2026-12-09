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
  onIsiDataAwal: (data: MasterData[]) => void;
  onNotify?: (type: "success" | "error" | "warning" | "info", message: string) => void;
}

const DUMMY_DATA: MasterData[] = [
  { id: "P1", parent_id: null, bidang_id: "BID001", urusan_id: "5.03", tipe: "program", kode: "5.03.01", nama: "PROGRAM PENUNJANG URUSAN PEMERINTAHAN DAERAH KABUPATEN/KOTA", indikator: "Persentase capaian kinerja perangkat daerah", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
  { id: "K1", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01", nama: "Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah", indikator: "Persentase Perencanaan, Penganggaran, dan Evaluasi Kinerja yang Tertib", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
  { id: "S1", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0001", nama: "Penyusunan Dokumen Perencanaan Perangkat Daerah", indikator: "Jumlah Dokumen Perencanaan Perangkat Daerah", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true, isActive: true },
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

  const [modal, setModal] = useState<{
    mode: "tambah" | "edit";
    item?: MasterData;
    key: number;
  } | null>(null);

  const [isKelolaModalOpen, setIsKelolaModalOpen] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<{
    item: MasterData;
    action: "delete" | "deactivate" | "activate";
    reasons: string[];
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editUrusan, setEditUrusan] = useState<{ id: string; target: string; realisasi: string } | null>(null);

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

  const isAdaPilihan = 
    selectedUrusanId !== "" && 
    selectedProgramId !== "" && 
    selectedKegiatanId !== "" && 
    selectedSubkegiatanId !== "" && 
    selectedIndikatorId !== "";

  const kinerja = hitungKinerja(currentData, (idSub) =>
    riwayatRealisasi
      .filter(r => r.target_id === idSub)
      .reduce((sum, r) => sum + Number(r.volume), 0)
  );

  const idTampil = new Set<string>(idTersimpan);
  idTersimpan.forEach(id => {
    let induk = currentData.find(x => x.id === currentData.find(d => d.id === id)?.parent_id);
    while (induk) {
      idTampil.add(induk.id);
      const idInduk: string | null = induk.parent_id;
      induk = idInduk ? currentData.find(x => x.id === idInduk) : undefined;
    }
  });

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
    if (kandidatBaru.length === 0 || !isAdaPilihan) return;
    
    simpanDaftar([...idTersimpan, ...kandidatBaru.map(d => d.id)]);
    setPesanSimpan(`✓ ${kandidatBaru.length} indikator disimpan ke tabel.`);
    onNotify?.("success", `${kandidatBaru.length} indikator berhasil disimpan ke tabel.`);

    setSelectedUrusanId("");
    setSelectedProgramId("");
    setSelectedKegiatanId("");
    setSelectedSubkegiatanId("");
    setSelectedIndikatorId("");
    setDropdownTerbuka(null);

    setTimeout(() => {
      setPesanSimpan("");
    }, 3000);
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

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={`text-xs ${pesanSimpan ? "text-emerald-600 font-semibold" : "text-slate-500"}`}>
            {pesanSimpan ||
              (!isAdaPilihan 
                ? "Pilih Bidang, Urusan, Program, Kegiatan, Sub Kegiatan, dan Indikator terlebih dahulu." 
                : kandidatBaru.length > 0
                  ? `${kandidatBaru.length} indikator siap disimpan ke tabel.`
                  : "Indikator ini sudah ada di tabel.")}
          </p>
          <button
            type="button"
            onClick={simpanKeTabel}
            disabled={!isAdaPilihan || kandidatBaru.length === 0}
            className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm transition ${
              isAdaPilihan && kandidatBaru.length > 0
                ? "bg-[#1D4ED8] hover:bg-[#2563EB] cursor-pointer"
                : "bg-gray-400 cursor-not-allowed"
            }`}
          >
            Simpan{isAdaPilihan && kandidatBaru.length > 0 ? ` (${kandidatBaru.length})` : ""}
          </button>
        </div>
      </div>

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
                <th rowSpan={3} className="border border-black p-1.5 align-middle w-[60px]">AKSI</th>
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
                    // Ambil nilai manual dari localStorage
                    const manual = localStorage.getItem(`urusan_manual_${b.urusan.id}`);
                    const manualData = manual ? JSON.parse(manual) : null;
                    
                    // JIKA ADA DATA MANUAL, PAKAI ITU. JIKA TIDAK, PAKAI 0 (BUKAN DARI KALKULASI)
                    const tAng = manualData ? Number(manualData.target) : 0;
                    const rAng = manualData ? Number(manualData.realisasi) : 0;

                    return (
                      <tr key={`urusan-${b.urusan.id}`} className="bg-white font-bold align-top">
                        <td className="border border-black p-1.5 text-left">{b.urusan.id}</td>
                        <td className="border border-black p-1.5 text-left">{b.urusan.nama.toUpperCase()}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(tAng)}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(rAng)}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-center tabular-nums">{desimal(tAng > 0 ? (rAng/tAng)*100 : 0)}</td>
                        <td className="border border-black p-1.5 text-center tabular-nums">{desimal(tAng > 0 ? (rAng/tAng)*100 : 0)}</td>
                        <td className="border border-black p-1.5"></td>
                        
                        <td className="border border-black p-1 text-center whitespace-nowrap bg-white font-normal">
                          <button
                            type="button"
                            onClick={() => setEditUrusan({ 
                              id: b.urusan.id, 
                              target: String(tAng), 
                              realisasi: String(rAng) 
                            })}
                            title="Edit Anggaran Urusan"
                            className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                            </svg>
                          </button>
                        </td>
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
                      <td className="border border-black p-1.5"></td>
                      
                      <td className="border border-black p-1 text-center whitespace-nowrap bg-white font-normal">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setModal({ mode: "edit", item, key: Date.now() })}
                            title={`Edit ${item.tipe}`}
                            className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => lepasDariTabel(item.id)}
                            title="Hapus dari tabel (data master tetap ada)"
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {baris.length > 0 && (
              <tfoot>
                <tr className="bg-[#B7DEE8] font-bold text-black border-t-2 border-black">
                  <td colSpan={4} className="border border-black p-1.5 text-right">JUMLAH TOTAL</td>
                  <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(kinerja.total.targetAnggaran)}</td>
                  <td className="border border-black p-1.5 text-center tabular-nums">{desimal(100)}</td>
                  <td className="border border-black p-1.5 text-right tabular-nums">{formatAngka(kinerja.total.realisasiAnggaran)}</td>
                  <td className="border border-black p-1.5 text-center tabular-nums">{desimal(kinerja.total.persenOutput)}</td>
                  <td className="border border-black p-1.5"></td>
                  <td className="border border-black p-1.5 text-center tabular-nums">{desimal(kinerja.total.persenKeuangan)}</td>
                  <td className="border border-black p-1.5 text-center tabular-nums">{desimal(kinerja.total.persenOutput)}</td>
                  <td className="border border-black p-1.5 text-center tabular-nums">{desimal((kinerja.total.persenKeuangan + kinerja.total.persenOutput) / 2)}</td>
                  <td className="border border-black p-1.5"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {editUrusan && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Edit Anggaran Urusan</h3>
            <p className="text-xs text-slate-500">Urusan: {DAFTAR_URUSAN.find(u => u.id === editUrusan.id)?.nama}</p>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Target Anggaran (Rp)</label>
              <input 
                type="number" 
                value={editUrusan.target} 
                onChange={(e) => setEditUrusan({ ...editUrusan, target: e.target.value })} 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Realisasi Anggaran (Rp)</label>
              <input 
                type="number" 
                value={editUrusan.realisasi} 
                onChange={(e) => setEditUrusan({ ...editUrusan, realisasi: e.target.value })} 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button 
                type="button" 
                onClick={() => setEditUrusan(null)} 
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  localStorage.setItem(`urusan_manual_${editUrusan.id}`, JSON.stringify({
                    target: editUrusan.target,
                    realisasi: editUrusan.realisasi
                  }));
                  onNotify?.("success", "Anggaran Urusan berhasil diperbarui!");
                  setEditUrusan(null);
                  window.location.reload(); 
                }} 
                className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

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

      {isKelolaModalOpen && (
        <KelolaMasterDataModal
          allData={currentData}
          onClose={() => setIsKelolaModalOpen(false)}
          onSimpanEdit={onEdit}
          onRequestDelete={handleRequestDelete}
          onToggleActive={handleRequestToggleActive}
        />
      )}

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