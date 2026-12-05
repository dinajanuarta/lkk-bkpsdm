"use client";

import React from "react";
import type { Borders } from "exceljs";
import { MasterData, RealisasiItem, Urusan } from "@/types/lkk";
import { BULAN_LIST, DAFTAR_URUSAN, cariUrusanId } from "@/lib/constants";
import { formatRupiah } from "@/lib/utils";
import { hitungKinerja } from "@/lib/kinerja";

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

  // Label periode (bulan yang dipilih)
  const semuaBulan = filterBulan === "Semua";
  const labelPeriode = semuaBulan ? "SEMUA BULAN" : `BULAN: ${filterBulan.toUpperCase()}`;
  const namaPeriode = semuaBulan ? "Semua Bulan" : filterBulan;

  // Angka capaian ditampilkan sebagai desimal (mis. 50,00) tanpa tanda %
  // karena judul kolomnya sudah "CAPAIAN KINERJA (%)"
  const formatDesimal = (val: number | string) =>
    (Number(val) || 0).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // ============================================================
  // DATA PENUTUP LAPORAN (silakan edit teks di bagian ini)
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
  // Opsional: taruh gambar tanda tangan + stempel di folder /public dengan nama ini
  const TTD_IMAGE_PATH = "/ttd-stempel.png";
  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ============================================================
  // JUMLAH TOTAL (dihitung dari seluruh sub kegiatan)
  // ============================================================
  // Kinerja semua tingkat (sub kegiatan, kegiatan, program, urusan) dihitung dari data & realisasi periode terpilih
  const kinerja = hitungKinerja(dataList, (idSub) =>
    getRealisasiByPeriode(idSub).reduce((sum, r) => sum + Number(r.volume), 0)
  );
  const rataBaris = (k: { persenKeuangan: number; persenOutput: number }) =>
    (k.persenKeuangan + k.persenOutput) / 2;

  const totalTargetAnggaran = kinerja.total.targetAnggaran;
  const totalRealisasiAnggaran = kinerja.total.realisasiAnggaran;
  const totalPersenKeu = kinerja.total.persenKeuangan;
  const totalPersenOutput = kinerja.total.persenOutput;
  const totalRataRata = rataBaris(kinerja.total);

  // Program dikelompokkan per urusan (program yang urusannya tidak dikenal ditaruh di akhir tanpa baris urusan)
  const kelompokUrusan: { urusan: Urusan | null; programs: MasterData[] }[] = [
    ...DAFTAR_URUSAN.map(u => ({
      urusan: u as Urusan | null,
      programs: sortedPrograms.filter(p => cariUrusanId(p) === u.id),
    })),
    { urusan: null, programs: sortedPrograms.filter(p => !cariUrusanId(p)) },
  ].filter(g => g.programs.length > 0);

  // ============================================================
  // DOWNLOAD EXCEL (berformat, sama dengan tampilan pratinjau)
  // ============================================================
  const handleDownloadExcel = async () => {
    // Dimuat saat dibutuhkan saja supaya bundle halaman tetap ringan
    const ExcelJS = (await import("exceljs")).default;

    const TOTAL_COLS = 11;
    const FONT = "Arial";

    const COLOR = {
      header: "FFB7DEE8",   // biru muda
      nomor: "FFFFFF00",    // kuning terang
      program: "FFF79646",  // oranye
      kegiatan: "FFFDE9D9", // peach muda
      putih: "FFFFFFFF",
      box: "FFF9FAFB",
    };

    const thin = { style: "thin" as const, color: { argb: "FF000000" } };
    const fullBorder: Partial<Borders> = { top: thin, left: thin, bottom: thin, right: thin };
    const fillOf = (argb: string) => ({
      type: "pattern" as const,
      pattern: "solid" as const,
      fgColor: { argb },
    });

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("Laporan LKK", {
      views: [{ showGridLines: false }],
    });

    // Pengaturan cetak: A4 landscape, lebar muat 1 halaman, header berulang
    ws.pageSetup = {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
      printTitlesRow: "8:10",
    };

    // Lebar kolom (A–K)
    const widths = [22, 40, 40, 18, 10, 18, 10, 12, 12, 12, 16];
    ws.columns = widths.map(width => ({ width }));

    // ---------- Judul ----------
    ws.mergeCells(1, 1, 1, TOTAL_COLS);
    const title = ws.getCell(1, 1);
    title.value = "LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH";
    title.font = { name: FONT, size: 14, bold: true };
    title.alignment = { horizontal: "center", vertical: "middle" };

    ws.mergeCells(2, 1, 2, TOTAL_COLS);
    const subtitle = ws.getCell(2, 1);
    subtitle.value = labelPeriode;
    subtitle.font = { name: FONT, size: 12, bold: true };
    subtitle.alignment = { horizontal: "center", vertical: "middle" };

    ws.getRow(1).height = 24;
    ws.getRow(2).height = 20;

    // ---------- Info bidang urusan (kiri) ----------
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

    // ---------- Kotak jumlah program/kegiatan/sub kegiatan (kanan) ----------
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

    // ---------- Header tabel (baris 8–9) + nomor kolom (baris 10) ----------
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
      [4, "ANGGARAN (Rp)"],
      [5, "VOLUME"],
      [6, "ANGGARAN (Rp)"],
      [7, "VOLUME"],
      [9, "KEUANGAN"],
      [10, "OUTPUT"],
    ];
    subHeaders.forEach(([col, text]) => {
      ws.getCell(HEADER_TOP + 1, col).value = text;
    });

    // Merge sel header
    [1, 2, 3, 8, 11].forEach(col => ws.mergeCells(HEADER_TOP, col, HEADER_TOP + 1, col)); // vertikal
    ws.mergeCells(HEADER_TOP, 4, HEADER_TOP, 5);  // TARGET KINERJA
    ws.mergeCells(HEADER_TOP, 6, HEADER_TOP, 7);  // REALISASI KINERJA
    ws.mergeCells(HEADER_TOP, 9, HEADER_TOP, 10); // CAPAIAN KINERJA (%)

    // Baris nomor kolom (1)–(11)
    for (let c = 1; c <= TOTAL_COLS; c++) {
      ws.getCell(HEADER_TOP + 2, c).value = `(${c})`;
    }

    // Gaya header & nomor kolom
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

    // ---------- Fungsi bantu untuk baris data ----------
    // Kolom capaian (9, 10, 11) berformat desimal biasa, tanpa tanda %
    const numFmtByCol: Record<number, string> = {
      4: "#,##0",
      6: "#,##0",
      9: "0.00",
      10: "0.00",
      11: "0.00",
    };
    const alignByCol: Record<number, "left" | "right" | "center"> = {
      1: "left", 2: "left", 3: "left",
      4: "right", 5: "center", 6: "right", 7: "center",
      8: "center", 9: "center", 10: "center", 11: "center",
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

    // ---------- Urusan → Program → Kegiatan → Sub Kegiatan ----------
    // Program & kegiatan: target volume 100, satuan %, realisasi volume = capaian output
    const tambahBarisInduk = (item: MasterData, fillArgb: string) => {
      const k = kinerja.perItem[item.id];
      const row = addDataRow(
        [
          item.kode,
          item.nama,
          item.indikator,
          k.targetAnggaran,
          100,
          k.realisasiAnggaran,
          Number((k.realisasiVolume ?? 0).toFixed(2)),
          "%",
          k.persenKeuangan,
          k.persenOutput,
          rataBaris(k),
        ],
        fillArgb,
        true
      );
      row.getCell(7).numFmt = "0.00";
    };

    kelompokUrusan.forEach(({ urusan, programs }) => {
      // URUSAN (putih): anggaran dan capaian saja, tanpa volume & satuan
      if (urusan) {
        const ku = kinerja.perUrusan[urusan.id];
        addDataRow(
          [urusan.id, urusan.nama.toUpperCase(), "", ku.targetAnggaran, "", ku.realisasiAnggaran, "", "", ku.persenKeuangan, ku.persenOutput, rataBaris(ku)],
          COLOR.putih,
          true
        );
      }

      programs.forEach(program => {
        tambahBarisInduk(program, COLOR.program);

        dataList
          .filter(k => k.tipe === "kegiatan" && k.parent_id === program.id)
          .sort(sortByKode)
          .forEach(kegiatan => {
            tambahBarisInduk(kegiatan, COLOR.kegiatan);

            dataList
              .filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
              .sort(sortByKode)
              .forEach(sub => {
                const ks = kinerja.perItem[sub.id];
                addDataRow(
                  [
                    sub.kode,
                    sub.nama,
                    sub.indikator,
                    ks.targetAnggaran,
                    ks.targetVolume ?? 0,
                    ks.realisasiAnggaran,
                    ks.realisasiVolume ?? 0,
                    sub.satuan,
                    ks.persenKeuangan,
                    ks.persenOutput,
                    rataBaris(ks),
                  ],
                  COLOR.putih,
                  false
                );
              });
          });
      });
    });

    // ---------- Baris JUMLAH TOTAL ----------
    {
      const row = ws.addRow([
        "JUMLAH TOTAL", "", "",
        totalTargetAnggaran, 100, totalRealisasiAnggaran, Number(totalPersenOutput.toFixed(2)), "",
        totalPersenKeu, totalPersenOutput, totalRataRata,
      ]);
      ws.mergeCells(row.number, 1, row.number, 3);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold: true };
        cell.fill = fillOf(COLOR.header);
        cell.border = fullBorder;
        cell.alignment = { horizontal: c === 1 ? "right" : alignByCol[c], vertical: "middle" };
        if (numFmtByCol[c]) cell.numFmt = numFmtByCol[c];
        if (c === 7) cell.numFmt = "0.00";
      }
    }

    // ---------- Faktor penghambat & upaya tindak lanjut ----------
    const catatan: { text: string; bold: boolean }[] = [
      { text: "FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :", bold: true },
      ...FAKTOR_PENGHAMBAT.map((t, i) => ({ text: `${i + 1}. ${t}`, bold: false })),
      { text: "UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN PERANGKAT DAERAH :", bold: true },
      ...UPAYA_TINDAK_LANJUT.map((t, i) => ({ text: `${i + 1}. ${t}`, bold: false })),
    ];
    catatan.forEach((item, i) => {
      const row = ws.addRow([item.text]);
      ws.mergeCells(row.number, 1, row.number, TOTAL_COLS);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold: item.bold };
        cell.alignment = { horizontal: "left", vertical: "middle" };
        cell.border = {
          left: c === 1 ? thin : undefined,
          right: c === TOTAL_COLS ? thin : undefined,
          bottom: i === catatan.length - 1 ? thin : undefined,
        };
      }
    });

    // ---------- Blok tanda tangan (kolom G–K) ----------
    ws.addRow([" "]); // spasi
    const ttdLines: { text: string; bold?: boolean; underline?: boolean; height?: number }[] = [
      { text: `${PENANDA_TANGAN.kota}, ${tanggalCetak}` },
      { text: PENANDA_TANGAN.jabatan1 },
      { text: PENANDA_TANGAN.jabatan2 },
      { text: " ", height: 22 }, // ruang untuk tanda tangan & stempel
      { text: " ", height: 22 },
      { text: " ", height: 22 },
      { text: " ", height: 22 },
      { text: PENANDA_TANGAN.nama, bold: true, underline: true },
      { text: `Nip. ${PENANDA_TANGAN.nip}` },
    ];
    let ruangTtdPertama = 0;
    ttdLines.forEach((line, i) => {
      const row = ws.addRow([]);
      ws.mergeCells(row.number, 7, row.number, TOTAL_COLS);
      const cell = row.getCell(7);
      cell.value = line.text;
      cell.font = { name: FONT, size: 10, bold: !!line.bold, underline: !!line.underline };
      cell.alignment = { horizontal: "left", vertical: "middle" };
      if (line.height) row.height = line.height;
      if (i === 3) ruangTtdPertama = row.number;
    });

    // Gambar tanda tangan/stempel (opsional; dilewati bila file tidak ada)
    try {
      const res = await fetch(TTD_IMAGE_PATH);
      const type = res.headers.get("content-type") || "";
      if (res.ok && type.startsWith("image/")) {
        const imageId = workbook.addImage({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          buffer: (await res.arrayBuffer()) as any,
          extension: type.includes("jpeg") || type.includes("jpg") ? "jpeg" : "png",
        });
        ws.addImage(imageId, {
          tl: { col: 6.1, row: ruangTtdPertama - 1 + 0.1 },
          ext: { width: 140, height: 95 },
        });
      }
    } catch {
      // gambar tidak tersedia, lanjut tanpa gambar
    }

    // ---------- Simpan & unduh ----------
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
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

  // ---------- Baris pratinjau ----------
  const renderBarisUrusan = (urusan: Urusan) => {
    const k = kinerja.perUrusan[urusan.id];
    return (
      <tr key={`urusan-${urusan.id}`} className="bg-white font-bold text-black align-top">
        <td className="border border-black p-1 text-left">{urusan.id}</td>
        <td className="border border-black p-1 text-left">{urusan.nama.toUpperCase()}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.targetAnggaran)}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.realisasiAnggaran)}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenKeuangan)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenOutput)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(rataBaris(k))}</td>
      </tr>
    );
  };

  // Program & kegiatan: target volume 100, satuan %, realisasi volume = capaian output
  const renderBarisInduk = (item: MasterData, warna: string, tebal: string) => {
    const k = kinerja.perItem[item.id];
    return (
      <tr key={item.id} className={`${warna} ${tebal} align-top`}>
        <td className="border border-black p-1 text-left">{item.kode}</td>
        <td className="border border-black p-1 text-left">{item.nama}</td>
        <td className="border border-black p-1 text-left">{item.indikator}</td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.targetAnggaran)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(100)}</td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.realisasiAnggaran)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.realisasiVolume ?? 0)}</td>
        <td className="border border-black p-1">%</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenKeuangan)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenOutput)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(rataBaris(k))}</td>
      </tr>
    );
  };

  const renderBarisSub = (sub: MasterData) => {
    const k = kinerja.perItem[sub.id];
    return (
      <tr key={sub.id} className="align-top hover:bg-gray-50 bg-white">
        <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.kode}</td>
        <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.nama}</td>
        <td className="border border-black p-1 text-left whitespace-pre-wrap">{sub.indikator}</td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.targetAnggaran)}</td>
        <td className="border border-black p-1 text-center">{k.targetVolume}</td>
        <td className="border border-black p-1 text-right">{formatRupiah(k.realisasiAnggaran)}</td>
        <td className="border border-black p-1 text-center">{k.realisasiVolume}</td>
        <td className="border border-black p-1">{sub.satuan}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenKeuangan)}</td>
        <td className="border border-black p-1 text-center">{formatDesimal(k.persenOutput)}</td>
        <td className="border border-black p-1 text-center font-bold">{formatDesimal(rataBaris(k))}</td>
      </tr>
    );
  };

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
          <h3 className="text-lg font-bold text-gray-800">Pratinjau & Cetak Laporan ({namaPeriode})</h3>
          <p className="text-sm text-gray-500">Data diurutkan berdasarkan Kode Program/Kegiatan.</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filterBulan} 
            onChange={(e) => setFilterBulan(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Semua">Semua Bulan</option>
            {BULAN_LIST.map((b) => (
              <option key={b} value={b}>{b}</option>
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
            <h2 className="text-md font-bold">{labelPeriode}</h2>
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
                {kelompokUrusan.map(({ urusan, programs }) => (
                  <React.Fragment key={urusan ? urusan.id : "tanpa-urusan"}>
                    {/* URUSAN (Putih): anggaran dan capaian saja */}
                    {urusan && renderBarisUrusan(urusan)}

                    {programs.map(program => (
                      <React.Fragment key={program.id}>
                        {/* PROGRAM (Oranye) */}
                        {renderBarisInduk(program, "bg-[#F79646]", "font-bold")}

                        {dataList
                          .filter(k => k.tipe === "kegiatan" && k.parent_id === program.id)
                          .sort(sortByKode)
                          .map(kegiatan => (
                            <React.Fragment key={kegiatan.id}>
                              {/* KEGIATAN (Peach Muda) */}
                              {renderBarisInduk(kegiatan, "bg-[#FDE9D9]", "font-semibold")}

                              {/* SUB KEGIATAN (Putih) */}
                              {dataList
                                .filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
                                .sort(sortByKode)
                                .map(sub => renderBarisSub(sub))}
                            </React.Fragment>
                          ))}
                      </React.Fragment>
                    ))}
                  </React.Fragment>
                ))}
                {/* JUMLAH TOTAL (Biru Muda) */}
                <tr className="bg-[#B7DEE8] font-bold">
                  <td colSpan={3} className="border border-black p-1 text-right">JUMLAH TOTAL</td>
                  <td className="border border-black p-1 text-right">{formatRupiah(totalTargetAnggaran)}</td>
                  <td className="border border-black p-1 text-center">{formatDesimal(100)}</td>
                  <td className="border border-black p-1 text-right">{formatRupiah(totalRealisasiAnggaran)}</td>
                  <td className="border border-black p-1 text-center">{formatDesimal(totalPersenOutput)}</td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1 text-center">{formatDesimal(totalPersenKeu)}</td>
                  <td className="border border-black p-1 text-center">{formatDesimal(totalPersenOutput)}</td>
                  <td className="border border-black p-1 text-center">{formatDesimal(totalRataRata)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Faktor penghambat & upaya tindak lanjut */}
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

          {/* Tanda tangan */}
          <div className="flex justify-end mt-6 text-[10px] print:break-inside-avoid">
            <div className="w-80">
              <p>{PENANDA_TANGAN.kota}, {tanggalCetak}</p>
              <p>{PENANDA_TANGAN.jabatan1}</p>
              <p>{PENANDA_TANGAN.jabatan2}</p>
              <div className="h-24 flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TTD_IMAGE_PATH}
                  alt=""
                  className="h-24 object-contain"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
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
