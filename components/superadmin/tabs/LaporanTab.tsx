"use client";

import React from "react";
import type { Borders } from "exceljs";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { formatRupiah, hitungPersentase } from "@/lib/utils";
import { BULAN_LIST } from "@/lib/constants";

interface LaporanTabProps {
  dataList: MasterData[];
  filterBulan: string;
  setFilterBulan: (val: string) => void;
  getRealisasiByPeriode: (targetId: string) => RealisasiItem[];
}

export default function LaporanTab({
  dataList,
  filterBulan,
  setFilterBulan,
  getRealisasiByPeriode,
}: LaporanTabProps) {
  // === FUNGSI UNTUK MENGURUTKAN DATA BERDASARKAN KODE ===
  const sortByKode = (a: MasterData, b: MasterData) => {
    return a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: 'base' });
  };

  const sortedPrograms = dataList.filter(d => d.tipe === "program").sort(sortByKode);

  const programsCount = dataList.filter(d => d.tipe === "program").length;
  const kegiatanCount = dataList.filter(d => d.tipe === "kegiatan").length;
  const subkegiatanCount = dataList.filter(d => d.tipe === "subkegiatan").length;

  // ============================================================
  // DATA PENUTUP LAPORAN
  // ============================================================
  const FAKTOR_PENGHAMBAT = [
    "Beberapa kegiatan pelaksanaan dan anggaran kasnya ada di Bulan Nopember dan Desember",
  ];
  const UPAYA_TINDAK_LANJUT = [
    "Melakukan koordinasi dengan PPTK terkait perlaksanaan kegiatan yang belum terlaksana.",
  ];
  const PENANDA_TANGAN = {
    kota: "Singaraja",
    jabatan1: "Kepala Badan Kepegawaian dan Pengembangan SDM",
    jabatan2: "Kabupaten Buleleng",
    nama: "Made Dwi Adnyana, S.STP.,M.A.P",
    nip: "197612281996011001",
  };
  const TTD_IMAGE_PATH = "/ttd-stempel.png";
  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ============================================================
  // JUMLAH TOTAL
  // ============================================================
  const subKegiatanList = dataList.filter(d => d.tipe === "subkegiatan");
  const totalTargetAnggaran = subKegiatanList.reduce((sum, s) => sum + Number(s.targetAnggaran || 0), 0);
  const totalRealisasiAnggaran = subKegiatanList.reduce((sum, s) => sum + Number(s.realisasiAnggaran || 0), 0);
  
  // Hitung total persen output (desimal)
  const daftarOutputDesimal = subKegiatanList.map(sub => {
    const vol = getRealisasiByPeriode(sub.id).reduce((sum, r) => sum + Number(r.volume), 0);
    return Number(sub.targetVolume) > 0 ? vol / Number(sub.targetVolume) : 0;
  });
  
  const totalPersenKeu =
    totalTargetAnggaran > 0 ? Number(((totalRealisasiAnggaran / totalTargetAnggaran) * 100).toFixed(2)) : 0;
  const rataRataDesimalOutput = daftarOutputDesimal.length > 0
    ? daftarOutputDesimal.reduce((a, b) => a + b, 0) / daftarOutputDesimal.length
    : 0;

  // ============================================================
  // DOWNLOAD EXCEL
  // ============================================================
  const handleDownloadExcel = async () => {
    const ExcelJS = (await import("exceljs")).default;
    const TOTAL_COLS = 11;
    const FONT = "Arial";

    const COLOR = {
      header: "FFB7DEE8",
      nomor: "FFFFFF00",
      program: "FFF79646",
      kegiatan: "FFFDE9D9",
      putih: "FFFFFFFF",
      box: "FFF9FAFB",
    };

    const thin = { style: "thin" as const, color: { argb: "FF000000" } };
    const fullBorder: Partial<Borders> = { top: thin, left: thin, bottom: thin, right: thin };
    const fillOf = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("Laporan LKK", { views: [{ showGridLines: false }] });

    ws.pageSetup = {
      paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
      printTitlesRow: "8:10",
    };

    const widths = [22, 40, 40, 18, 10, 18, 10, 12, 12, 12, 16];
    ws.columns = widths.map(width => ({ width }));

    // Judul
    ws.mergeCells(1, 1, 1, TOTAL_COLS);
    const title = ws.getCell(1, 1);
    title.value = "LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH";
    title.font = { name: FONT, size: 14, bold: true };
    title.alignment = { horizontal: "center", vertical: "middle" };

    ws.mergeCells(2, 1, 2, TOTAL_COLS);
    const subtitle = ws.getCell(2, 1);
    subtitle.value = `BULAN: ${filterBulan.toUpperCase()}`;
    subtitle.font = { name: FONT, size: 12, bold: true };
    subtitle.alignment = { horizontal: "center", vertical: "middle" };

    ws.getRow(1).height = 24;
    ws.getRow(2).height = 20;

    // Info
    const infoRows: [string, string][] = [
      ["KODE BIDANG URUSAN", "5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"],
      ["UNIT ORGANISASI", "BKPSDM KABUPATEN BULELENG"],
      ["RKA/DPA TAHUN ANGGARAN", "2026"],
    ];
    infoRows.forEach(([label, val], i) => {
      const r = 4 + i;
      ws.mergeCells(r, 1, r, 8);
      const c = ws.getCell(r, 1);
      c.value = {
        richText: [
          { text: label, font: { name: FONT, size: 9, bold: true } },
          { text: ` : ${val}`, font: { name: FONT, size: 9 } },
        ],
      };
      c.alignment = { horizontal: "left", vertical: "middle" };
    });

    const summaryRows: [string, number][] = [
      ["JUMLAH PROGRAM", programsCount],
      ["JUMLAH KEGIATAN", kegiatanCount],
      ["JUMLAH SUB KEGIATAN", subkegiatanCount],
    ];
    summaryRows.forEach(([label, val], i) => {
      const r = 4 + i;
      ws.mergeCells(r, 9, r, 10);
      ws.getCell(r, 9).value = label;
      ws.getCell(r, 11).value = `: ${val}`;
      for (let c = 9; c <= 11; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: FONT, size: 9 };
        cell.fill = fillOf(COLOR.box);
        cell.alignment = { horizontal: "left", vertical: "middle" };
        cell.border = {
          top: i === 0 ? thin : undefined,
          bottom: i === summaryRows.length - 1 ? thin : undefined,
          left: c === 9 ? thin : undefined,
          right: c === 11 ? thin : undefined,
        };
      }
    });

    // Header Tabel
    const HEADER_TOP = 8;
    ws.getCell(HEADER_TOP, 1).value = "KODE PROGRAM, KEGIATAN & SUB KEGIATAN";
    ws.getCell(HEADER_TOP, 2).value = "NAMA PROGRAM, KEGIATAN & SUB KEGIATAN";
    ws.getCell(HEADER_TOP, 3).value = "INDIKATOR/TOLOK UKUR KINERJA";
    ws.getCell(HEADER_TOP, 4).value = "TARGET KINERJA";
    ws.getCell(HEADER_TOP, 6).value = "REALISASI KINERJA";
    ws.getCell(HEADER_TOP, 8).value = "SATUAN";
    ws.getCell(HEADER_TOP, 9).value = "CAPAIAN KINERJA (%)";
    ws.getCell(HEADER_TOP, 11).value = "KETERANGAN/RATA-RATA";

    const subHeaders: [number, string][] = [
      [4, "ANGGARAN (Rp)"], [5, "VOLUME"], [6, "ANGGARAN (Rp)"], [7, "VOLUME"], [9, "KEUANGAN"], [10, "OUTPUT"],
    ];
    subHeaders.forEach(([col, text]) => { ws.getCell(HEADER_TOP + 1, col).value = text; });

    [1, 2, 3, 8, 11].forEach(col => ws.mergeCells(HEADER_TOP, col, HEADER_TOP + 1, col));
    ws.mergeCells(HEADER_TOP, 4, HEADER_TOP, 5);
    ws.mergeCells(HEADER_TOP, 6, HEADER_TOP, 7);
    ws.mergeCells(HEADER_TOP, 9, HEADER_TOP, 10);

    for (let c = 1; c <= TOTAL_COLS; c++) { ws.getCell(HEADER_TOP + 2, c).value = `(${c})`; }

    for (let r = HEADER_TOP; r <= HEADER_TOP + 2; r++) {
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: FONT, size: 9, bold: true };
        cell.fill = fillOf(r === HEADER_TOP + 2 ? COLOR.nomor : COLOR.header);
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = fullBorder;
      }
    }
    ws.getRow(HEADER_TOP).height = 24;
    ws.getRow(HEADER_TOP + 1).height = 24;

    // Fungsi bantu baris data
    const numFmtByCol: Record<number, string> = {
      4: "#,##0", 6: "#,##0", 9: '0.00"%"', 10: '0.00', 11: '0.00"%"', // Kolom 10 (Output) format DESIMAL (0.00)
    };
    const alignByCol: Record<number, "left" | "right" | "center"> = {
      1: "left", 2: "left", 3: "left", 4: "right", 5: "center", 6: "right", 7: "center", 8: "center", 9: "center", 10: "center", 11: "center",
    };

    const addDataRow = (values: (string | number)[], fillArgb: string, bold: boolean) => {
      const row = ws.addRow(values);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold };
        cell.fill = fillOf(fillArgb);
        cell.border = fullBorder;
        cell.alignment = { horizontal: alignByCol[c], vertical: "top", wrapText: true };
        if (numFmtByCol[c]) cell.numFmt = numFmtByCol[c];
      }
      return row;
    };

    // Baris Urusan
    {
      const row = ws.addRow(["5.03", "KEPEGAWAIAN"]);
      ws.mergeCells(row.number, 2, row.number, TOTAL_COLS);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold: true, color: { argb: "FF000000" } };
        cell.fill = fillOf(COLOR.putih);
        cell.border = fullBorder;
        cell.alignment = { horizontal: "left", vertical: "top" };
      }
    }

    // Loop Program
    sortedPrograms.forEach(program => {
      addDataRow([program.kode, program.nama, program.indikator, Number(program.targetAnggaran), "-", 0, "-", "-", 0, 0, 0], COLOR.program, true);

      dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).sort(sortByKode).forEach(kegiatan => {
        addDataRow([kegiatan.kode, kegiatan.nama, kegiatan.indikator, Number(kegiatan.targetAnggaran), "-", 0, "-", "-", 0, 0, 0], COLOR.kegiatan, true);

        dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).sort(sortByKode).forEach(sub => {
          const realisasiTerkait = getRealisasiByPeriode(sub.id);
          const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
          const aggTarget = Number(sub.targetAnggaran);
          const aggRealisasi = Number(sub.realisasiAnggaran || 0);
          const volTarget = Number(sub.targetVolume);

          const persenKeu = Number(hitungPersentase(aggRealisasi, aggTarget));
          // Rumus Output Desimal
          const desimalOutput = volTarget > 0 ? totalVolRealisasi / volTarget : 0;
          const rataRata = Number(((persenKeu + (desimalOutput * 100)) / 2).toFixed(2));

          addDataRow(
            [sub.kode, sub.nama, sub.indikator, aggTarget, volTarget, aggRealisasi, totalVolRealisasi, sub.satuan, persenKeu, desimalOutput, rataRata],
            COLOR.putih,
            false
          );
        });
      });
    });

    // Baris Jumlah Total
    {
      const row = ws.addRow(["JUMLAH TOTAL", "", "", totalTargetAnggaran, "", totalRealisasiAnggaran, "", "", totalPersenKeu, rataRataDesimalOutput, ((totalPersenKeu + (rataRataDesimalOutput * 100)) / 2).toFixed(2)]);
      ws.mergeCells(row.number, 1, row.number, 3);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold: true };
        cell.fill = fillOf(COLOR.header);
        cell.border = fullBorder;
        cell.alignment = { horizontal: c === 1 ? "right" : alignByCol[c], vertical: "middle" };
        if (numFmtByCol[c]) cell.numFmt = numFmtByCol[c];
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Laporan_LKK_${filterBulan}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:border-0 print:shadow-none print:p-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          #report-preview, #report-preview * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Header Tombol Aksi */}
      <div className="flex justify-between items-center mb-6 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Pratinjau & Cetak Laporan</h3>
          <p className="text-sm text-gray-500">Data diurutkan berdasarkan Kode Program/Kegiatan.</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filterBulan} 
            onChange={(e) => setFilterBulan(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Semua">Semua Bulan</option>
            {BULAN_LIST.map((bulan) => (
              <option key={bulan} value={bulan}>{bulan}</option>
            ))}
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
              {filterBulan !== "Semua" ? `BULAN: ${filterBulan.toUpperCase()}` : "SEMUA BULAN"}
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
                <tr className="bg-white font-bold text-black">
                  <td className="border border-black p-1 text-left">5.03</td>
                  <td colSpan={10} className="border border-black p-1 text-left">KEPEGAWAIAN</td>
                </tr>

                {sortedPrograms.map(program => (
                  <React.Fragment key={program.id}>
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
                      <td className="border border-black p-1 text-center">0.00</td>
                      <td className="border border-black p-1 text-center">0.00%</td>
                    </tr>

                    {dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).sort(sortByKode).map(kegiatan => (
                      <React.Fragment key={kegiatan.id}>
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
                          <td className="border border-black p-1 text-center">0.00</td>
                          <td className="border border-black p-1 text-center">0.00%</td>
                        </tr>

                        {dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).sort(sortByKode).map(sub => {
                          const realisasiTerkait = getRealisasiByPeriode(sub.id);
                          const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                          const aggTarget = Number(sub.targetAnggaran);
                          const aggRealisasi = Number(sub.realisasiAnggaran || 0);
                          const volTarget = Number(sub.targetVolume);

                          const persenKeu = hitungPersentase(aggRealisasi, aggTarget);
                          const desimalOutput = volTarget > 0 ? (totalVolRealisasi / volTarget) : 0;
                          const rataRata = ((Number(persenKeu) + (desimalOutput * 100)) / 2).toFixed(2);

                          return (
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
                              <td className="border border-black p-1 text-center">{desimalOutput.toFixed(2)}</td>
                              <td className="border border-black p-1 text-center font-bold">{rataRata}%</td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </React.Fragment>
                ))}
                <tr className="bg-[#B7DEE8] font-bold">
                  <td colSpan={3} className="border border-black p-1 text-right">JUMLAH TOTAL</td>
                  <td className="border border-black p-1 text-right">{formatRupiah(totalTargetAnggaran)}</td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1 text-right">{formatRupiah(totalRealisasiAnggaran)}</td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1 text-center">{totalPersenKeu.toFixed(2)}%</td>
                  <td className="border border-black p-1 text-center">{rataRataDesimalOutput.toFixed(2)}</td>
                  <td className="border border-black p-1 text-center">{((totalPersenKeu + (rataRataDesimalOutput * 100)) / 2).toFixed(2)}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-black border-t-0 p-1 text-[9px] space-y-1">
            <p className="font-bold">FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :</p>
            {FAKTOR_PENGHAMBAT.map((t, i) => (
              <p key={i}>{i + 1}. {t}</p>
            ))}
            <p className="font-bold">UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN PERANGKAT DAERAH :</p>
            {UPAYA_TINDAK_LANJUT.map((t, i) => (
              <p key={i}>{i + 1}. {t}</p>
            ))}
          </div>

          <div className="flex justify-end mt-6 text-[10px] print:break-inside-avoid">
            <div className="w-80">
              <p>{PENANDA_TANGAN.kota}, {tanggalCetak}</p>
              <p>{PENANDA_TANGAN.jabatan1}</p>
              <p>{PENANDA_TANGAN.jabatan2}</p>
              <div className="h-24 flex items-center">
                <img src={TTD_IMAGE_PATH} alt="" className="h-24 object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              </div>
              <p className="font-bold underline">{PENANDA_TANGAN.nama}</p>
              <p>Nip. {PENANDA_TANGAN.nip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}