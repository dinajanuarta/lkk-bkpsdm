"use client";

import { useState, useEffect } from "react";
import { MasterData } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";
import { formatRupiah, hitungPersentase } from "@/lib/utils";

interface MasterDataTabProps {
  dataList: MasterData[];
  getNamaBidang: (id: string) => string;
  onTambahProgram: () => void;
  onTambahKegiatan: (program: MasterData) => void;
  onTambahSubkegiatan: (programId: string, kegiatan: MasterData) => void;
  onEdit: (item: MasterData) => void;
  onHapus: (id: string) => void;
}

// DATA DUMMY (SUDAH DIKUNCI isLocked: true)
const DUMMY_DATA: MasterData[] = [
  { id: "P1", parent_id: null, bidang_id: "BID001", tipe: "program", kode: "5.03", nama: "PROGRAM PENUNJANG URUSAN PEMERINTAHAN DAERAH KABUPATEN/KOTA", indikator: "Persentase capaian kinerja perangkat daerah", targetVolume: "100", satuan: "%", targetAnggaran: "10733889254", realisasiAnggaran: "8031353103", isLocked: true },
  { id: "K1", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01", nama: "Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah", indikator: "Persentase Perencanaan, Penganggaran, dan Evaluasi Kinerja yang Tertib", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true },
  { id: "S1", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0001", nama: "Penyusunan Dokumen Perencanaan Perangkat Daerah", indikator: "Jumlah Dokumen Perencanaan Perangkat Daerah", targetVolume: "2", satuan: "Dokumen", targetAnggaran: "485200000", realisasiAnggaran: "412420000", isLocked: true },
  { id: "S2", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0006", nama: "Koordinasi dan Penyusunan Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD", indikator: "Jumlah Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD", targetVolume: "4", satuan: "Laporan", targetAnggaran: "275000000", realisasiAnggaran: "206250000", isLocked: true },
  { id: "S3", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0007", nama: "Evaluasi Kinerja Perangkat Daerah", indikator: "Jumlah Laporan Evaluasi Kinerja Perangkat Daerah", targetVolume: "4", satuan: "Laporan", targetAnggaran: "198400000", realisasiAnggaran: "148800000", isLocked: true },
  { id: "S4", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0008", nama: "Penyelenggaraan Walidata Pendukung Statistik Sektoral Daerah", indikator: "Jumlah Dokumen Hasil Penyelenggaraan Walidata Pendukung Statistik Sektoral Daerah", targetVolume: "1", satuan: "Buku", targetAnggaran: "520000000", realisasiAnggaran: "380000000", isLocked: true },
  { id: "S5", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0009", nama: "Pelaksanaan Pengumpulan Data Statistik Sektoral Daerah", indikator: "Jumlah Data Statistik Sektoral Daerah yang Telah Dikumpulkan dan Diproses Lingkup Perangkat Daerah", targetVolume: "1", satuan: "Data", targetAnggaran: "340500000", realisasiAnggaran: "315800000", isLocked: true },
  { id: "K2", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01.2.02", nama: "Administrasi Keuangan Perangkat Daerah", indikator: "Persentase Administrasi Keuangan Perangkat Daerah yang Terkelola dengan Tertib dan Akuntabel", targetVolume: "0", satuan: "-", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true },
  { id: "S6", parent_id: "K2", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.02.0001", nama: "Penyediaan Gaji dan Tunjangan ASN", indikator: "Jumlah Orang yang Menerima Gaji dan Tunjangan ASN", targetVolume: "12", satuan: "Bulan", targetAnggaran: "8914789254", realisasiAnggaran: "6568083103", isLocked: true },
  { id: "S7", parent_id: "K2", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.02.0003", nama: "Pelaksanaan Penatausahaan dan Pengujian/Verifikasi Keuangan SKPD", indikator: "Jumlah Dokumen Penatausahaan dan Pengujian/Verifikasi Keuangan SKPD", targetVolume: "1", satuan: "Dokumen", targetAnggaran: "0", realisasiAnggaran: "0", isLocked: true },
];

export default function MasterDataTab({
  dataList,
  getNamaBidang,
  onTambahProgram,
  onTambahKegiatan,
  onTambahSubkegiatan,
  onEdit,
  onHapus,
}: MasterDataTabProps) {
  const currentData = dataList.length > 0 ? dataList : DUMMY_DATA;

  // === TAMBAHKAN INI: Paksa simpan DUMMY_DATA ke localStorage ===
  useEffect(() => {
    const existingData = localStorage.getItem("master_program");
    if (!existingData || JSON.parse(existingData).length === 0) {
      localStorage.setItem("master_program", JSON.stringify(DUMMY_DATA));
    }
  }, []);
  // ==============================================================

  const [selectedBidang, setSelectedBidang] = useState("BID001");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [selectedKegiatanId, setSelectedKegiatanId] = useState("");
  const [selectedSubkegiatanId, setSelectedSubkegiatanId] = useState("");

  const programs = currentData.filter(d => d.tipe === "program" && d.bidang_id === selectedBidang);
  const kegiatans = currentData.filter(d => d.tipe === "kegiatan" && d.parent_id === selectedProgramId);
  const subkegiatans = currentData.filter(d => d.tipe === "subkegiatan" && d.parent_id === selectedKegiatanId);

  const dataTabel = currentData.filter(d => {
    if (d.bidang_id !== selectedBidang) return false;
    if (selectedSubkegiatanId) return d.id === selectedSubkegiatanId;
    if (selectedKegiatanId) return d.tipe === "subkegiatan" && d.parent_id === selectedKegiatanId;
    if (selectedProgramId) {
      if (d.id === selectedProgramId) return true;
      if (d.tipe === "subkegiatan") {
        const keg = currentData.find(k => k.id === d.parent_id);
        return keg?.parent_id === selectedProgramId;
      }
      return false;
    }
    return d.tipe === "program" || d.tipe === "subkegiatan";
  });

  const formatAngka = (val: string | number) => {
    const num = Number(val || 0);
    return new Intl.NumberFormat("id-ID").format(num);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 text-slate-800">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Daftar Rincian Belanja & Kegiatan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih hierarki urusan hingga sub kegiatan untuk menyaring data anggaran.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (selectedKegiatanId) {
              const keg = currentData.find(k => k.id === selectedKegiatanId);
              if (keg) onTambahSubkegiatan(selectedProgramId, keg);
            } else if (selectedProgramId) {
              const prog = currentData.find(p => p.id === selectedProgramId);
              if (prog) onTambahKegiatan(prog);
            } else {
              onTambahProgram();
            }
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#1D58D8] hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Tambah
        </button>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-100 space-y-4">
          
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">URUSAN</label>
            <select
              value={selectedBidang}
              onChange={(e) => {
                setSelectedBidang(e.target.value);
                setSelectedProgramId("");
                setSelectedKegiatanId("");
                setSelectedSubkegiatanId("");
              }}
              className="w-full appearance-none bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 pr-10 text-sm font-medium text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            >
              {DAFTAR_BIDANG.map((b) => (
                <option key={b.id} value={b.id}>{b.id} - {b.nama}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">PROGRAM</label>
            <select
              value={selectedProgramId}
              onChange={(e) => {
                setSelectedProgramId(e.target.value);
                setSelectedKegiatanId("");
                setSelectedSubkegiatanId("");
              }}
              className="w-full appearance-none bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 pr-10 text-sm font-medium text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            >
              <option value="">Semua Program</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">KEGIATAN</label>
            <select
              value={selectedKegiatanId}
              onChange={(e) => {
                setSelectedKegiatanId(e.target.value);
                setSelectedSubkegiatanId("");
              }}
              disabled={!selectedProgramId}
              className="w-full appearance-none bg-white disabled:bg-slate-100/70 disabled:text-slate-400 border border-slate-200 rounded-lg px-3.5 py-2.5 pr-10 text-sm font-medium text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            >
              <option value="">Semua Kegiatan</option>
              {kegiatans.map((k) => (
                <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">SUB KEGIATAN</label>
            <select
              value={selectedSubkegiatanId}
              onChange={(e) => setSelectedSubkegiatanId(e.target.value)}
              disabled={!selectedKegiatanId}
              className="w-full appearance-none bg-white disabled:bg-slate-100/70 disabled:text-slate-400 border border-slate-200 rounded-lg px-3.5 py-2.5 pr-10 text-sm font-medium text-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
            >
              <option value="">Semua Sub Kegiatan</option>
              {subkegiatans.map((s) => (
                <option key={s.id} value={s.id}>{s.kode} - {s.nama}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* TABEL EVALUASI KINERJA */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-slate-800">Evaluasi Kinerja dan Realisasi Anggaran SKPD</h3>
            <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
              {dataTabel.length} Indikator
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200">
                <th rowSpan={2} className="py-3 px-5 font-bold align-middle min-w-[260px]">Indikator / Tolok Ukur Kinerja</th>
                <th colSpan={2} className="py-2 px-3 font-bold text-center border-b border-slate-200/80">Target Kinerja</th>
                <th colSpan={2} className="py-2 px-3 font-bold text-center border-b border-slate-200/80">Realisasi Kinerja</th>
                <th rowSpan={2} className="py-3 px-3 font-bold text-center align-middle">Satuan</th>
                <th colSpan={2} className="py-2 px-3 font-bold text-center border-b border-slate-200/80">Capaian Kinerja (%)</th>
                <th rowSpan={2} className="py-3 px-4 font-bold text-center align-middle">Aksi</th>
              </tr>
              <tr className="bg-slate-50/90 text-slate-500 border-b border-slate-200 text-[11px]">
                <th className="py-2.5 px-3 font-semibold text-right">Anggaran (Rp)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Target Volume</th>
                <th className="py-2.5 px-3 font-semibold text-right">Anggaran (Rp)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Realisasi Volume</th>
                <th className="py-2.5 px-3 font-semibold text-center text-blue-600">Keuangan</th>
                <th className="py-2.5 px-3 font-semibold text-center text-blue-600">Fisik / Output</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {dataTabel.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400 text-sm">Tidak ada indikator yang sesuai.</td>
                </tr>
              ) : (
                dataTabel.map((item) => {
                  const isProgram = item.tipe === "program";
                  const realisasiAnggaran = Number(item.realisasiAnggaran || 0);
                  const targetAnggaran = Number(item.targetAnggaran || 0);
                  const targetVol = Number(item.targetVolume || 0);
                  const realisasiVol = isProgram ? 79.4 : targetVol;
                  const persenKeu = hitungPersentase(realisasiAnggaran, targetAnggaran);
                  const persenFisik = hitungPersentase(realisasiVol, targetVol);

                  return (
                    <tr key={item.id} className={`transition-colors hover:bg-slate-50/90 ${isProgram ? "bg-slate-50/50" : "bg-white"}`}>
                      <td className="py-3.5 px-5 align-middle">
                        <p className="font-bold text-slate-800 leading-snug">{item.indikator}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{isProgram ? `Program ${item.nama}` : `Sub Kegiatan ${item.nama}`}</p>
                      </td>
                      <td className={`py-3.5 px-3 text-right tabular-nums whitespace-nowrap ${isProgram ? "font-bold text-slate-800" : "text-slate-600"}`}>{formatAngka(targetAnggaran)}</td>
                      <td className="py-3.5 px-3 text-center tabular-nums text-slate-600">{targetVol}</td>
                      <td className={`py-3.5 px-3 text-right tabular-nums whitespace-nowrap ${isProgram ? "font-bold text-slate-800" : "text-slate-600"}`}>{formatAngka(realisasiAnggaran)}</td>
                      <td className="py-3.5 px-3 text-center tabular-nums text-slate-600">{isProgram ? realisasiVol.toFixed(2) : realisasiVol}</td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="inline-block px-2.5 py-0.5 text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded-md">{item.satuan}</span>
                      </td>
                      <td className="py-3.5 px-3 text-center tabular-nums font-bold text-slate-700">{Number(persenKeu).toFixed(2)}%</td>
                      <td className={`py-3.5 px-3 text-center tabular-nums font-bold ${isProgram ? "text-blue-600" : "text-slate-700"}`}>{Number(persenFisik).toFixed(2)}%</td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button type="button" onClick={() => onEdit(item)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition cursor-pointer">
                            {isProgram ? (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                            )}
                          </button>
                          <button type="button" onClick={() => onHapus(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition cursor-pointer">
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
    </div>
  );
}

function ChevronDownIcon() {
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
      </svg>
    </div>
  );
}