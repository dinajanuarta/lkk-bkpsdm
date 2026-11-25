"use client";

import React from "react";
import * as XLSX from "xlsx";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { formatRupiah, hitungPersentase } from "@/lib/utils";

interface LaporanTabProps {
  dataList: MasterData[];
  filterTriwulan: string;
  setFilterTriwulan: (val: string) => void;
  getRealisasiByPeriode: (targetId: string) => RealisasiItem[];
}

export default function LaporanTab({
  dataList,
  filterTriwulan,
  setFilterTriwulan,
  getRealisasiByPeriode,
}: LaporanTabProps) {
  // === FUNGSI UNTUK MENGURUTKAN DATA BERDASARKAN KODE ===
  const sortByKode = (a: MasterData, b: MasterData) => {
    return a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: 'base' });
  };

  const sortedPrograms = dataList.filter(d => d.tipe === "program").sort(sortByKode);

  // Download Excel
  const handleDownloadExcel = () => {
    const headerLaporan = [
      [`LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH - ${filterTriwulan !== "Semua" ? filterTriwulan : "SEMUA TRIWULAN"}`],
      ["KODE BIDANG URUSAN", ": 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"],
      ["UNIT ORGANISASI", ": BKPSDM KABUPATEN BULELENG"],
      ["TAHUN ANGGARAN", ": 2026"],
      [],
      ["KODE PROGRAM, KEGIATAN & SUB KEGIATAN", "NAMA PROGRAM, KEGIATAN & SUB KEGIATAN", "INDIKATOR / TOLOK UKUR KINERJA", "TARGET ANGGARAN (Rp)", "TARGET VOLUME", "SATUAN", "REALISASI ANGGARAN (Rp)", "REALISASI VOLUME", "CAPAIAN KEUANGAN (%)", "CAPAIAN OUTPUT (%)"]
    ];

    const rows: any[] = [];

    sortedPrograms.forEach(program => {
      // Program
      rows.push([program.kode, program.nama, program.indikator, Number(program.targetAnggaran), "-", "-", "0", "-", "0.00", "0.00"]);

      dataList
        .filter(k => k.tipe === "kegiatan" && k.parent_id === program.id)
        .sort(sortByKode)
        .forEach(kegiatan => {
          // Kegiatan
          rows.push([kegiatan.kode, kegiatan.nama, kegiatan.indikator, Number(kegiatan.targetAnggaran), "-", "-", "0", "-", "0.00", "0.00"]);

          dataList
            .filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
            .sort(sortByKode)
            .forEach(sub => {
              const realisasiTerkait = getRealisasiByPeriode(sub.id);
              const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
              const aggRealisasi = Number(sub.realisasiAnggaran || 0);

              const persenKeuangan = sub.targetAnggaran !== "0" ? ((aggRealisasi / Number(sub.targetAnggaran)) * 100).toFixed(2) : "0.00";
              const persenOutput = sub.targetVolume !== "0" ? ((totalVolRealisasi / Number(sub.targetVolume)) * 100).toFixed(2) : "0.00";

              // Subkegiatan
              rows.push([sub.kode, sub.nama, sub.indikator, Number(sub.targetAnggaran), Number(sub.targetVolume), sub.satuan, aggRealisasi, totalVolRealisasi, persenKeuangan, persenOutput]);
            });
        });
    });

    const excelData = [...headerLaporan, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan LKK");
    XLSX.writeFile(workbook, `Laporan_LKK_${filterTriwulan}.xlsx`);
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  const programsCount = dataList.filter(d => d.tipe === "program").length;
  const kegiatanCount = dataList.filter(d => d.tipe === "kegiatan").length;
  const subkegiatanCount = dataList.filter(d => d.tipe === "subkegiatan").length;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:border-0 print:shadow-none print:p-0">

      {/* Paksa warna latar ikut tercetak & halaman landscape */}
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          #report-preview,
          #report-preview * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Header Tombol Aksi */}
      <div className="flex justify-between items-center mb-6 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Pratinjau & Cetak Laporan ({filterTriwulan})</h3>
          <p className="text-sm text-gray-500">Data diurutkan berdasarkan Kode Program/Kegiatan.</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filterTriwulan} 
            onChange={(e) => setFilterTriwulan(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Semua">Semua Triwulan</option>
            <option value="TW1">Triwulan 1 (Jan-Mar)</option>
            <option value="TW2">Triwulan 2 (Apr-Jun)</option>
            <option value="TW3">Triwulan 3 (Jul-Sep)</option>
            <option value="TW4">Triwulan 4 (Okt-Des)</option>
          </select>
          <button onClick={handleDownloadExcel} className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded shadow transition flex items-center gap-2 text-sm cursor-pointer">
            📥 Download Excel
          </button>
          <button onClick={handleDownloadPDF} className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded shadow transition flex items-center gap-2 text-sm cursor-pointer">
            📄 Cetak PDF
          </button>
        </div>
      </div>

      {/* Tabel Pratinjau */}
      <div className="bg-gray-200 p-4 md:p-8 rounded border overflow-x-auto flex justify-center print:bg-white print:p-0 print:border-0">
        <div id="report-preview" className="bg-white shadow-xl p-4 min-w-[1000px] w-full max-w-6xl print:shadow-none print:min-w-full">
          <div className="text-center mb-4">
            <h1 className="text-lg font-bold uppercase">LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH</h1>
            <h2 className="text-md font-bold">
              {filterTriwulan !== "Semua" ? `TRIWULAN: ${filterTriwulan.replace("TW", "")}` : "SEMUA TRIWULAN"}
            </h2>
          </div>

          <div className="flex justify-between text-[10px] mb-2">
            <div className="space-y-1">
              <p><strong>KODE BIDANG URUSAN</strong> : 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN</p>
              <p><strong>UNIT ORGANISASI</strong> : BKPSDM KABUPATEN BULELENG</p>
              <p><strong>RKA/DPA TAHUN ANGGARAN</strong> : 2026</p>
            </div>
            <div className="border border-black p-2 space-y-1 w-48 bg-gray-50">
              <div className="flex justify-between"><span>JUMLAH PROGRAM</span><span>: {programsCount}</span></div>
              <div className="flex justify-between"><span>JUMLAH KEGIATAN</span><span>: {kegiatanCount}</span></div>
              <div className="flex justify-between"><span>JUMLAH SUB KEGIATAN</span><span>: {subkegiatanCount}</span></div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[9px] text-center border-collapse border border-black">
              <thead>
                {/* HEADER (Biru Muda) */}
                <tr className="bg-[#B7DEE8]">
                  <th rowSpan={2} className="border border-black p-1 align-middle">KODE PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                  <th rowSpan={2} className="border border-black p-1 align-middle">NAMA PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                  <th rowSpan={2} className="border border-black p-1 align-middle">INDIKATOR/TOLOK UKUR KINERJA</th>
                  <th colSpan={2} className="border border-black p-1">TARGET KINERJA</th>
                  <th colSpan={2} className="border border-black p-1">REALISASI KINERJA</th>
                  <th rowSpan={2} className="border border-black p-1 align-middle">SATUAN</th>
                  <th colSpan={2} className="border border-black p-1">CAPAIAN KINERJA (%)</th>
                  <th rowSpan={2} className="border border-black p-1 align-middle">KETERANGAN/RATA-RATA</th>
                </tr>
                <tr className="bg-[#B7DEE8]">
                  <th className="border border-black p-1">ANGGARAN (Rp)</th>
                  <th className="border border-black p-1">VOLUME</th>
                  <th className="border border-black p-1">ANGGARAN (Rp)</th>
                  <th className="border border-black p-1">VOLUME</th>
                  <th className="border border-black p-1">KEUANGAN</th>
                  <th className="border border-black p-1">OUTPUT</th>
                </tr>
                {/* NOMOR KOLOM (Kuning Terang) */}
                <tr className="bg-[#FFFF00] font-bold">
                  <td className="border border-black p-0.5">(1)</td>
                  <td className="border border-black p-0.5">(2)</td>
                  <td className="border border-black p-0.5">(3)</td>
                  <td className="border border-black p-0.5">(4)</td>
                  <td className="border border-black p-0.5">(5)</td>
                  <td className="border border-black p-0.5">(6)</td>
                  <td className="border border-black p-0.5">(7)</td>
                  <td className="border border-black p-0.5">(8)</td>
                  <td className="border border-black p-0.5">(9)</td>
                  <td className="border border-black p-0.5">(10)</td>
                  <td className="border border-black p-0.5">(11)</td>
                </tr>
              </thead>
              <tbody>
                {/* URUSAN (Putih, teks hitam) */}
                <tr className="bg-white font-bold text-black">
                  <td className="border border-black p-1 text-left">5.03</td>
                  <td colSpan={10} className="border border-black p-1 text-left">KEPEGAWAIAN</td>
                </tr>

                {sortedPrograms.map(program => (
                  <React.Fragment key={program.id}>
                    {/* PROGRAM (Oranye) */}
                    <tr className="bg-[#F79646] font-bold align-top">
                      <td className="border border-black p-1 text-left">{program.kode}</td>
                      <td className="border border-black p-1 text-left">{program.nama}</td>
                      <td className="border border-black p-1 text-left">{program.indikator}</td>
                      <td className="border border-black p-1 text-right">{formatRupiah(program.targetAnggaran)}</td>
                      <td className="border border-black p-1 text-center">-</td>
                      <td className="border border-black p-1 text-right">0</td>
                      <td className="border border-black p-1 text-center">-</td>
                      <td className="border border-black p-1">-</td>
                      <td className="border border-black p-1 text-center">0.00%</td>
                      <td className="border border-black p-1 text-center">0.00%</td>
                      <td className="border border-black p-1 text-center">0.00%</td>
                    </tr>

                    {dataList
                      .filter(k => k.tipe === "kegiatan" && k.parent_id === program.id)
                      .sort(sortByKode)
                      .map(kegiatan => (
                        <React.Fragment key={kegiatan.id}>
                          {/* KEGIATAN (Peach Muda) */}
                          <tr className="bg-[#FDE9D9] font-semibold align-top">
                            <td className="border border-black p-1 text-left">{kegiatan.kode}</td>
                            <td className="border border-black p-1 text-left">{kegiatan.nama}</td>
                            <td className="border border-black p-1 text-left">{kegiatan.indikator}</td>
                            <td className="border border-black p-1 text-right">{formatRupiah(kegiatan.targetAnggaran)}</td>
                            <td className="border border-black p-1 text-center">-</td>
                            <td className="border border-black p-1 text-right">0</td>
                            <td className="border border-black p-1 text-center">-</td>
                            <td className="border border-black p-1">-</td>
                            <td className="border border-black p-1 text-center">0.00%</td>
                            <td className="border border-black p-1 text-center">0.00%</td>
                            <td className="border border-black p-1 text-center">0.00%</td>
                          </tr>

                          {dataList
                            .filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
                            .sort(sortByKode)
                            .map(sub => {
                              const realisasiTerkait = getRealisasiByPeriode(sub.id);
                              const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                              const aggTarget = Number(sub.targetAnggaran);
                              const aggRealisasi = Number(sub.realisasiAnggaran || 0);
                              const volTarget = Number(sub.targetVolume);

                              const persenKeu = hitungPersentase(aggRealisasi, aggTarget);
                              const persenFisik = hitungPersentase(totalVolRealisasi, volTarget);
                              const rataRata = ((Number(persenKeu) + Number(persenFisik)) / 2).toFixed(2);

                              return (
                                // SUBKEGIATAN (Putih)
                                <tr key={sub.id} className="align-top hover:bg-gray-50 bg-white">
                                  <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.kode}</td>
                                  <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.nama}</td>
                                  <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.indikator}</td>
                                  <td className="border border-black p-1 text-right">{formatRupiah(aggTarget)}</td>
                                  <td className="border border-black p-1 text-center">{volTarget}</td>
                                  <td className="border border-black p-1 text-right">{formatRupiah(aggRealisasi)}</td>
                                  <td className="border border-black p-1 text-center">{totalVolRealisasi}</td>
                                  <td className="border border-black p-1">{sub.satuan}</td>
                                  <td className="border border-black p-1 text-center">{persenKeu}%</td>
                                  <td className="border border-black p-1 text-center">{persenFisik}%</td>
                                  <td className="border border-black p-1 text-center font-bold">{rataRata}%</td>
                                </tr>
                              );
                            })}
                        </React.Fragment>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}