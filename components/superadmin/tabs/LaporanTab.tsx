"use client";

import React from "react";
import type { Borders } from "exceljs";
import { MasterData, RealisasiItem, Urusan } from "@/types/lkk";
import { BULAN_LIST, DAFTAR_BIDANG, DAFTAR_URUSAN, cariUrusanId } from "@/lib/constants";
import { formatRupiah } from "@/lib/utils";
import { hitungKinerja } from "@/lib/kinerja";

type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

interface LaporanTabProps {
  dataList: MasterData[];
  riwayatRealisasi: RealisasiItem[];
  catatanPerBidang: Record<string, CatatanBulananMap>;
  filterBulan: string;
  setFilterBulan: (val: string) => void;
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  getRealisasiByPeriode: (targetId: string) => RealisasiItem[];
  selectedTahun: string;
  setSelectedTahun: (val: string) => void; // <-- TAMBAHAN: Fungsi untuk ubah tahun
}

export default function LaporanTab({
  dataList,
  riwayatRealisasi,
  catatanPerBidang,
  filterBulan,
  setFilterBulan,
  filterBidang,
  setFilterBidang,
  getRealisasiByPeriode,
  selectedTahun,
  setSelectedTahun, // <-- TAMBAHAN
}: LaporanTabProps) {
  const sortByKode = (a: MasterData, b: MasterData) =>
    a.kode.localeCompare(b.kode, undefined, { numeric: true, sensitivity: "base" });

  // Daftar Tahun (Tahun ini & Tahun lalu)
  const tahunTersedia = [
    new Date().getFullYear().toString(),
    (new Date().getFullYear() - 1).toString(),
  ];

  // Filter data sesuai Bidang yang dipilih (mendukung Program/Kegiatan lintas bidang)
  const filteredData = React.useMemo(() => {
    if (!filterBidang) return dataList;

    const matchingSubs = dataList.filter(
      (d) => d.tipe === "subkegiatan" && d.bidang_id === filterBidang
    );
    const matchingSubIds = new Set(matchingSubs.map((s) => s.id));
    const matchingIndikators = dataList.filter(
      (d) => d.tipe === "indikator" && d.parent_id && matchingSubIds.has(d.parent_id)
    );

    const kegIdsFromSub = new Set(matchingSubs.map((s) => s.parent_id).filter(Boolean));
    const matchingKegiatans = dataList.filter(
      (k) =>
        k.tipe === "kegiatan" &&
        (kegIdsFromSub.has(k.id) ||
          (!dataList.some((s) => s.tipe === "subkegiatan" && s.parent_id === k.id) &&
            k.bidang_id === filterBidang))
    );

    const progIdsFromKeg = new Set(matchingKegiatans.map((k) => k.parent_id).filter(Boolean));
    const matchingPrograms = dataList.filter(
      (p) =>
        p.tipe === "program" &&
        (progIdsFromKeg.has(p.id) ||
          (!dataList.some((k) => k.tipe === "kegiatan" && k.parent_id === p.id) &&
            p.bidang_id === filterBidang))
    );

    return [
      ...matchingPrograms,
      ...matchingKegiatans,
      ...matchingSubs,
      ...matchingIndikators,
    ];
  }, [dataList, filterBidang]);

  const sortedPrograms = filteredData.filter((d) => d.tipe === "program").sort(sortByKode);
  const programsCount = sortedPrograms.length;
  const kegiatanCount = filteredData.filter((d) => d.tipe === "kegiatan").length;
  const subkegiatanCount = filteredData.filter((d) => d.tipe === "subkegiatan").length;

  const semuaBulan = filterBulan === "Semua";
  const labelPeriode = semuaBulan ? "SEMUA BULAN" : filterBulan.toUpperCase();
  const namaPeriode = semuaBulan ? "Semua Bulan" : filterBulan;
  const bidangTerpilihObj = DAFTAR_BIDANG.find((b) => b.id === filterBidang);
  const namaBidangLabel = bidangTerpilihObj ? bidangTerpilihObj.nama : "Semua Bidang";

  const formatDesimal = (val: number | string) =>
    (Number(val) || 0).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // ============================================================
  // PENJELASAN REALISASI FISIK & CATATAN EVALUASI DARI INPUT BIDANG
  // ============================================================
  const getPenjelasanFisik = (itemId: string): string => {
    const items = getRealisasiByPeriode(itemId).filter(
      (r) => r.penjelasanFisik && r.penjelasanFisik.trim() !== ""
    );
    if (items.length === 0) return "";
    if (!semuaBulan) {
      return items.map((r) => r.penjelasanFisik!.trim()).join("; ");
    }
    return items.map((r) => `${r.bulan}: ${r.penjelasanFisik!.trim()}`).join("; ");
  };

  const getCatatanLaporan = () => {
    const targetBidangs = filterBidang
      ? DAFTAR_BIDANG.filter((b) => b.id === filterBidang)
      : DAFTAR_BIDANG;

    const faktorList: string[] = [];
    const upayaList: string[] = [];

    targetBidangs.forEach((b) => {
      const mapBulan = catatanPerBidang[b.id] || {};
      const bulanKeys = semuaBulan
        ? BULAN_LIST.filter((bln) => mapBulan[bln])
        : mapBulan[filterBulan]
          ? [filterBulan]
          : [];

      bulanKeys.forEach((bln) => {
        const entry = mapBulan[bln];
        if (!entry) return;
        const prefix = filterBidang
          ? semuaBulan
            ? `[${bln}] `
            : ""
          : `[${b.nama}${semuaBulan ? ` - ${bln}` : ""}] `;
        if (entry.permasalahan?.trim()) faktorList.push(`${prefix}${entry.permasalahan.trim()}`);
        if (entry.upaya?.trim()) upayaList.push(`${prefix}${entry.upaya.trim()}`);
      });
    });

    return {
      faktorPenghambat:
        faktorList.length > 0
          ? faktorList
          : ["Beberapa kegiatan pelaksanaan dan anggaran kasnya ada di Bulan Nopember dan Desember"],
      upayaTindakLanjut:
        upayaList.length > 0
          ? upayaList
          : ["Melakukan koordinasi dengan PPTK terkait pelaksanaan kegiatan yang belum terlaksana."],
    };
  };

  const { faktorPenghambat, upayaTindakLanjut } = getCatatanLaporan();

  const PENANDA_TANGAN = {
    kota: "Singaraja",
    jabatan1: "Kepala Badan Kepegawaian dan Pengembangan SDM",
    jabatan2: "Kabupaten Buleleng",
    nama: "I Made Dwi Adnyana, S.STP.,M.A.P",
    nip: "197612281996011001",
  };
  const TTD_IMAGE_PATH = "/ttd-stempel.png";
  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Hitung Kinerja sesuai filter bidang & periode
  const kinerja = hitungKinerja(filteredData, (idSub) =>
    getRealisasiByPeriode(idSub).reduce((sum, r) => sum + Number(r.volume), 0)
  );
  const rataBaris = (k: { persenKeuangan: number; persenOutput: number }) =>
    (k.persenKeuangan + k.persenOutput) / 2;

  const totalTargetAnggaran = kinerja.total.targetAnggaran;
  const totalRealisasiAnggaran = kinerja.total.realisasiAnggaran;
  const totalPersenKeu = kinerja.total.persenKeuangan;
  const totalPersenOutput = kinerja.total.persenOutput;
  const totalRataRata = rataBaris(kinerja.total);

  // Penomoran hierarki (1, 1.1, 1.1.1) sesuai RINCIAN
  const nomorHierarki: Record<string, string> = {};
  sortedPrograms.forEach((p, i) => {
    const noP = String(i + 1);
    nomorHierarki[p.id] = noP;
    filteredData
      .filter((k) => k.tipe === "kegiatan" && k.parent_id === p.id)
      .sort(sortByKode)
      .forEach((k, j) => {
        const noK = `${noP}.${j + 1}`;
        nomorHierarki[k.id] = noK;
        filteredData
          .filter((s) => s.tipe === "subkegiatan" && s.parent_id === k.id)
          .sort(sortByKode)
          .forEach((s, m) => {
            const noS = `${noK}.${m + 1}`;
            nomorHierarki[s.id] = noS;
            filteredData
              .filter((ind) => ind.tipe === "indikator" && ind.parent_id === s.id)
              .sort(sortByKode)
              .forEach((ind, n) => {
                nomorHierarki[ind.id] = `${noS}.${n + 1}`;
              });
          });
      });
  });

  const kelompokUrusan: { urusan: Urusan | null; programs: MasterData[] }[] = [
    ...DAFTAR_URUSAN.map((u) => ({
      urusan: u as Urusan | null,
      programs: sortedPrograms.filter((p) => cariUrusanId(p) === u.id),
    })),
    { urusan: null, programs: sortedPrograms.filter((p) => !cariUrusanId(p)) },
  ].filter((g) => g.programs.length > 0);

  // ============================================================
  // DOWNLOAD EXCEL (Format RINCIAN + Sheet Per Bidang)
  // ============================================================
  const handleDownloadExcel = async () => {
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();

    const FONT = "Arial";
    const COLOR = {
      header: "FFB7DEE8",   // biru muda
      nomor: "FFFFFF00",    // kuning terang
      program: "FFF79646",  // oranye
      kegiatan: "FFFDEADA", // peach muda
      bidangHeader: "FFFAC090",
      bidangTotal: "FFD9D9D9",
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

    // ---------- SHEET 1: RINCIAN (mengikuti struktur kolom A–O di pedoman Excel) ----------
    const sheetRincianName = bidangTerpilihObj
      ? `RINCIAN (${bidangTerpilihObj.nama.slice(0, 18)})`
      : "RINCIAN";
    const ws = workbook.addWorksheet(sheetRincianName, {
      views: [{ showGridLines: false }],
    });

    const TOTAL_COLS = 15; // A..O
    ws.pageSetup = {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
      printTitlesRow: "8:11",
    };

    // Lebar kolom A–O
    const widths = [20, 6, 8, 34, 38, 18, 12, 18, 12, 12, 12, 12, 15, 24, 24];
    ws.columns = widths.map((width) => ({ width }));

    // Row 1: Judul
    ws.mergeCells(1, 1, 1, 13);
    const title = ws.getCell(1, 1);
    title.value = "LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH";
    title.font = { name: FONT, size: 13, bold: true };
    title.alignment = { horizontal: "center", vertical: "middle" };
    ws.getRow(1).height = 24;

    // Row 3–6: Info Urusan, Unit Organisasi, Bulan, Tahun + Kotak Jumlah
    const infoRows: [string, string][] = [
      ["KODE BIDANG URUSAN", "5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"],
      [
        "UNIT ORGANISASI",
        bidangTerpilihObj
          ? `5.03.5.04.0.00.01.0000 BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA (${bidangTerpilihObj.nama.toUpperCase()})`
          : "5.03.5.04.0.00.01.0000 BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA",
      ],
      ["LAPORAN CAPAIAN BULAN", labelPeriode],
      ["RKA/DPA TAHUN ANGGARAN", selectedTahun], 
    ];
    infoRows.forEach(([label, val], idx) => {
      const r = 3 + idx;
      ws.mergeCells(r, 1, r, 3);
      ws.getCell(r, 1).value = `${label} :`;
      ws.getCell(r, 1).font = { name: FONT, size: 9, bold: true };
      ws.getCell(r, 1).alignment = { horizontal: "left", vertical: "middle" };

      ws.mergeCells(r, 4, r, 9);
      ws.getCell(r, 4).value = val;
      ws.getCell(r, 4).font = { name: FONT, size: 9, bold: idx === 2 };
      ws.getCell(r, 4).alignment = { horizontal: "left", vertical: "middle" };
    });

    const summaryRows: [string, number][] = [
      ["JUMLAH PROGRAM", programsCount],
      ["JUMLAH KEGIATAN", kegiatanCount],
      ["JUMLAH SUB KEGIATAN", subkegiatanCount],
    ];
    summaryRows.forEach(([label, val], idx) => {
      const r = 3 + idx;
      ws.mergeCells(r, 10, r, 12);
      ws.getCell(r, 10).value = label;
      ws.getCell(r, 13).value = val;
      for (let c = 10; c <= 13; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: FONT, size: 9, bold: c === 13 };
        cell.fill = fillOf(COLOR.box);
        cell.alignment = { horizontal: c === 13 ? "right" : "left", vertical: "middle" };
        cell.border = {
          top: idx === 0 ? thin : undefined,
          bottom: idx === summaryRows.length - 1 ? thin : undefined,
          left: c === 10 ? thin : undefined,
          right: c === 13 ? thin : undefined,
        };
      }
    });

    // Row 8–10: Header Tabel
    const H = 8;
    ws.getCell(H, 1).value = "KODE PROGRAM, KEGIATAN & SUB KEGIATAN";
    ws.getCell(H, 2).value = "NAMA PROGRAM, KEGIATAN & SUB KEGIATAN";
    ws.getCell(H, 5).value = "INDIKATOR/TOLAK UKUR KINERJA";
    ws.getCell(H, 6).value = "TARGET KINERJA";
    ws.getCell(H, 8).value = "REALISASI KINERJA";
    ws.getCell(H, 10).value = "SATUAN";
    ws.getCell(H, 11).value = "CAPAIAN KINERJA (%)";
    ws.getCell(H, 13).value = "KETERANGAN/ RATA-RATA CAPAIAN KINERJA (%)";
    ws.getCell(H, 14).value = "Penjelasan Realisasi Keuangan";
    ws.getCell(H, 15).value = "Penjelasan Realisasi Fisik";

    ws.getCell(H + 1, 6).value = "ANGGARAN (Rp)";
    ws.getCell(H + 1, 7).value = "KOEFISIEN/ VOLUME";
    ws.getCell(H + 1, 8).value = "ANGGARAN (Rp)*";
    ws.getCell(H + 1, 9).value = "KOEFISIEN/ VOLUME*";
    ws.getCell(H + 1, 11).value = "ANGGARAN/ KEUANGAN";
    ws.getCell(H + 1, 12).value = "OUTCOME/ OUTPUT";

    // Merge header
    ws.mergeCells(H, 1, H + 2, 1);   // Kode
    ws.mergeCells(H, 2, H + 2, 4);   // Nama (B..D)
    ws.mergeCells(H, 5, H + 2, 5);   // Indikator
    ws.mergeCells(H, 6, H, 7);       // Target
    ws.mergeCells(H, 8, H, 9);       // Realisasi
    ws.mergeCells(H, 10, H + 2, 10); // Satuan
    ws.mergeCells(H, 11, H, 12);     // Capaian
    ws.mergeCells(H, 13, H + 2, 13); // Keterangan
    ws.mergeCells(H, 14, H + 2, 14); // Penjelasan Keu
    ws.mergeCells(H, 15, H + 2, 15); // Penjelasan Fisik
    [6, 7, 8, 9, 11, 12].forEach((c) => ws.mergeCells(H + 1, c, H + 2, c));

    // Row 11: Nomor kolom (1)–(8) sesuai RINCIAN
    const R_NUM = 11;
    ws.getCell(R_NUM, 1).value = "(1)";
    ws.mergeCells(R_NUM, 2, R_NUM, 4);
    ws.getCell(R_NUM, 2).value = "(2)";
    ws.getCell(R_NUM, 5).value = "(3)";
    ws.mergeCells(R_NUM, 6, R_NUM, 7);
    ws.getCell(R_NUM, 6).value = "(4)";
    ws.mergeCells(R_NUM, 8, R_NUM, 9);
    ws.getCell(R_NUM, 8).value = "(5)";
    ws.getCell(R_NUM, 10).value = "(6)";
    ws.mergeCells(R_NUM, 11, R_NUM, 12);
    ws.getCell(R_NUM, 11).value = "(7) = (5)/(4)*100";
    ws.getCell(R_NUM, 13).value = "(8)";

    for (let r = H; r <= R_NUM; r++) {
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = ws.getCell(r, c);
        cell.font = { name: FONT, size: 9, bold: true };
        if (r === R_NUM) {
          cell.fill = fillOf(c <= 13 ? COLOR.nomor : COLOR.putih);
        } else {
          cell.fill = fillOf(c <= 13 ? COLOR.header : COLOR.putih);
        }
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = fullBorder;
      }
    }
    ws.getRow(H).height = 24;
    ws.getRow(H + 1).height = 24;
    ws.getRow(R_NUM).height = 18;

    const numFmtByCol: Record<number, string> = {
      6: "#,##0.00",
      8: "#,##0.00",
      11: "0.00",
      12: "0.00",
      13: "0.00",
    };

    const styleDataRow = (rowNum: number, fillArgb: string, bold: boolean) => {
      const row = ws.getRow(rowNum);
      for (let c = 1; c <= TOTAL_COLS; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold };
        cell.fill = fillOf(fillArgb);
        cell.border = fullBorder;
        cell.alignment = {
          horizontal:
            c === 6 || c === 8
              ? "right"
              : c === 7 || c === 9 || c === 10 || c === 11 || c === 12 || c === 13 || c === 2 || c === 3
                ? "center"
                : "left",
          vertical: "top",
          wrapText: true,
        };
        if (numFmtByCol[c]) cell.numFmt = numFmtByCol[c];
      }
    };

    const addRincianRow = (
      kode: string,
      noProg: string,
      noSub: string,
      nama: string,
      indikator: string,
      targetAng: number | string,
      targetVol: number | string,
      realAng: number | string,
      realVol: number | string,
      satuan: string,
      pKeu: number | string,
      pOut: number | string,
      rata: number | string,
      penjKeu: string,
      penjFisik: string,
      fillArgb: string,
      bold: boolean,
      mergeType: "urusan" | "program" | "sub"
    ) => {
      const row = ws.addRow([
        kode,
        noProg,
        noSub,
        nama,
        indikator,
        targetAng,
        targetVol,
        realAng,
        realVol,
        satuan,
        pKeu,
        pOut,
        rata,
        penjKeu,
        penjFisik,
      ]);
      const r = row.number;
      if (mergeType === "urusan") {
        ws.mergeCells(r, 2, r, 4);
        ws.getCell(r, 2).value = nama;
      } else if (mergeType === "program") {
        ws.mergeCells(r, 3, r, 4);
        ws.getCell(r, 3).value = nama;
      }
      styleDataRow(r, fillArgb, bold);
      return row;
    };

    kelompokUrusan.forEach(({ urusan, programs }) => {
      if (urusan) {
        const ku = kinerja.perUrusan[urusan.id];
        addRincianRow(
          urusan.id,
          "",
          "",
          urusan.nama.toUpperCase(),
          "",
          ku.targetAnggaran,
          "",
          ku.realisasiAnggaran,
          "",
          "",
          ku.persenKeuangan,
          ku.persenOutput,
          "",
          "",
          "",
          COLOR.putih,
          true,
          "urusan"
        );
      }

      programs.forEach((program) => {
        const kp = kinerja.perItem[program.id];
        const pRow = addRincianRow(
          program.kode,
          nomorHierarki[program.id] || "",
          "",
          program.nama,
          program.indikator,
          kp.targetAnggaran,
          100,
          kp.realisasiAnggaran,
          Number((kp.realisasiVolume ?? 0).toFixed(2)),
          "%",
          kp.persenKeuangan,
          kp.persenOutput,
          "",
          "",
          "",
          COLOR.program,
          true,
          "program"
        );
        pRow.getCell(7).numFmt = "0.00";
        pRow.getCell(9).numFmt = "0.00";

        filteredData
          .filter((k) => k.tipe === "kegiatan" && k.parent_id === program.id)
          .sort(sortByKode)
          .forEach((kegiatan) => {
            const kk = kinerja.perItem[kegiatan.id];
            const kRow = addRincianRow(
              kegiatan.kode,
              "",
              nomorHierarki[kegiatan.id] || "",
              kegiatan.nama,
              kegiatan.indikator,
              kk.targetAnggaran,
              100,
              kk.realisasiAnggaran,
              Number((kk.realisasiVolume ?? 0).toFixed(2)),
              "%",
              kk.persenKeuangan,
              kk.persenOutput,
              "",
              "",
              "",
              COLOR.kegiatan,
              true,
              "sub"
            );
            kRow.getCell(7).numFmt = "0.00";
            kRow.getCell(9).numFmt = "0.00";

            filteredData
              .filter((s) => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
              .sort(sortByKode)
              .forEach((sub) => {
                const ks = kinerja.perItem[sub.id];
                addRincianRow(
                  sub.kode,
                  "",
                  nomorHierarki[sub.id] || "",
                  sub.nama,
                  sub.indikator,
                  ks.targetAnggaran,
                  ks.targetVolume ?? 0,
                  ks.realisasiAnggaran,
                  ks.realisasiVolume ?? 0,
                  sub.satuan,
                  ks.persenKeuangan,
                  ks.persenOutput,
                  "",
                  "",
                  getPenjelasanFisik(sub.id),
                  COLOR.putih,
                  false,
                  "sub"
                );

                filteredData
                  .filter((ind) => ind.tipe === "indikator" && ind.parent_id === sub.id)
                  .sort(sortByKode)
                  .forEach((ind) => {
                    const ki = kinerja.perItem[ind.id];
                    addRincianRow(
                      ind.kode,
                      "",
                      nomorHierarki[ind.id] || "",
                      ind.nama,
                      ind.indikator,
                      ki.targetAnggaran,
                      ki.targetVolume ?? 0,
                      ki.realisasiAnggaran,
                      ki.realisasiVolume ?? 0,
                      ind.satuan,
                      ki.persenKeuangan,
                      ki.persenOutput,
                      "",
                      "",
                      getPenjelasanFisik(ind.id),
                      COLOR.putih,
                      false,
                      "sub"
                    );
                  });
              });
          });
      });
    });

    // Baris JUMLAH TOTAL
    {
      const row = ws.addRow([
        "JUMLAH TOTAL",
        "",
        "",
        "",
        "",
        totalTargetAnggaran,
        100,
        totalRealisasiAnggaran,
        Number(totalPersenOutput.toFixed(2)),
        "",
        totalPersenKeu,
        totalPersenOutput,
        totalRataRata,
        "",
        "",
      ]);
      ws.mergeCells(row.number, 1, row.number, 5);
      styleDataRow(row.number, COLOR.header, true);
      row.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
      row.getCell(7).numFmt = "0.00";
      row.getCell(9).numFmt = "0.00";
    }

    // Faktor penghambat & upaya tindak lanjut
    const catatanLines: { text: string; bold: boolean }[] = [
      { text: "FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :", bold: true },
      ...faktorPenghambat.map((t, i) => ({ text: `${i + 1}. ${t}`, bold: false })),
      { text: "UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN PERANGKAT DAERAH :", bold: true },
      ...upayaTindakLanjut.map((t, i) => ({ text: `${i + 1}. ${t}`, bold: false })),
    ];
    catatanLines.forEach((item, idx) => {
      const row = ws.addRow([item.text]);
      ws.mergeCells(row.number, 1, row.number, 13);
      for (let c = 1; c <= 13; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 9, bold: item.bold };
        cell.alignment = { horizontal: "left", vertical: "middle", wrapText: true };
        cell.border = {
          left: c === 1 ? thin : undefined,
          right: c === 13 ? thin : undefined,
          bottom: idx === catatanLines.length - 1 ? thin : undefined,
        };
      }
    });

    // Blok Tanda Tangan
    ws.addRow([" "]);
    const ttdLines: { text: string; bold?: boolean; underline?: boolean; height?: number }[] = [
      { text: `${PENANDA_TANGAN.kota}, ${tanggalCetak}` },
      { text: PENANDA_TANGAN.jabatan1 },
      { text: PENANDA_TANGAN.jabatan2 },
      { text: " ", height: 22 },
      { text: " ", height: 22 },
      { text: " ", height: 22 },
      { text: " ", height: 22 },
      { text: PENANDA_TANGAN.nama, bold: true, underline: true },
      { text: `Nip. ${PENANDA_TANGAN.nip}` },
    ];
    let ruangTtdPertama = 0;
    ttdLines.forEach((line, idx) => {
      const row = ws.addRow([]);
      ws.mergeCells(row.number, 10, row.number, 13);
      const cell = row.getCell(10);
      cell.value = line.text;
      cell.font = { name: FONT, size: 10, bold: !!line.bold, underline: !!line.underline };
      cell.alignment = { horizontal: "left", vertical: "middle" };
      if (line.height) row.height = line.height;
      if (idx === 3) ruangTtdPertama = row.number;
    });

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
          tl: { col: 9.1, row: ruangTtdPertama - 1 + 0.1 },
          ext: { width: 140, height: 95 },
        });
      }
    } catch {
      // gambar tidak tersedia
    }

    // ---------- SHEET PER BIDANG (Format Rekapitulasi Bulanan seperti sheet SEKRETARIAT/PPI/dll) ----------
    const bidangToExport = filterBidang
      ? DAFTAR_BIDANG.filter((b) => b.id === filterBidang)
      : DAFTAR_BIDANG;

    bidangToExport.forEach((bidang, bIdx) => {
      const subItems = dataList
        .filter(
          (d) =>
            (d.tipe === "subkegiatan" || d.tipe === "indikator") &&
            d.bidang_id === bidang.id
        )
        .sort(sortByKode);

      if (!filterBidang && subItems.length === 0) return;

      const wsBid = workbook.addWorksheet(bidang.nama.toUpperCase().slice(0, 31), {
        views: [{ showGridLines: true }],
      });
      wsBid.pageSetup = {
        paperSize: 9,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      };
      wsBid.columns = [
        { width: 5 },
        { width: 20 },
        { width: 38 },
        { width: 38 },
        { width: 10 },
        { width: 12 },
        ...BULAN_LIST.map(() => ({ width: 9 })),
        { width: 10 },
        { width: 10 },
      ];

      wsBid.mergeCells(1, 1, 1, 20);
      wsBid.getCell(1, 1).value =
        "REKAPITULASI KINERJA PELAKSANAAN PROGRAM/KEGIATAN PEMBANGUNAN DAERAH";
      wsBid.getCell(1, 1).font = { name: FONT, size: 11, bold: true };
      wsBid.getCell(1, 1).alignment = { horizontal: "center" };

      wsBid.mergeCells(2, 1, 2, 20);
      wsBid.getCell(2, 1).value =
        "PADA BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA KABUPATEN BULELENG";
      wsBid.getCell(2, 1).font = { name: FONT, size: 11, bold: true };
      wsBid.getCell(2, 1).alignment = { horizontal: "center" };

      wsBid.getCell(5, 1).value = `${bIdx + 1}. BIDANG ${bidang.nama.toUpperCase()}`;
      wsBid.getCell(5, 1).font = { name: FONT, size: 10, bold: true };

      // Header row 6–7
      wsBid.getCell(6, 1).value = "No";
      wsBid.getCell(6, 2).value = "Kode Rekening";
      wsBid.getCell(6, 3).value = "Sub Kegiatan";
      wsBid.getCell(6, 4).value = "Indikator/Tolok Ukur Kinerja";
      wsBid.getCell(6, 5).value = "Target";
      wsBid.getCell(6, 6).value = "Satuan";
      wsBid.getCell(6, 7).value = "Realisasi Target Bulan -";
      wsBid.getCell(6, 19).value = "Total";
      wsBid.getCell(6, 20).value = "% Fisik";

      BULAN_LIST.forEach((bln, mIdx) => {
        wsBid.getCell(7, 7 + mIdx).value = bln;
      });

      [1, 2, 3, 4, 5, 6, 19, 20].forEach((col) => wsBid.mergeCells(6, col, 7, col));
      wsBid.mergeCells(6, 7, 6, 18);

      for (let r = 6; r <= 7; r++) {
        for (let c = 1; c <= 20; c++) {
          const cell = wsBid.getCell(r, c);
          cell.font = { name: FONT, size: 9, bold: true };
          cell.fill = fillOf(COLOR.bidangHeader);
          cell.border = fullBorder;
          cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        }
      }

      const persenSubList: number[] = [];
      subItems.forEach((sub, idx) => {
        const bulanVals = BULAN_LIST.map((bln) => {
          if (!semuaBulan && bln !== filterBulan) return 0;
          return riwayatRealisasi
            .filter((r) => r.target_id === sub.id && r.bulan === bln)
            .reduce((s, r) => s + Number(r.volume), 0);
        });
        const totalVol = bulanVals.reduce((s, v) => s + v, 0);
        const targetVol = Number(sub.targetVolume || 0);
        const pFisik = targetVol > 0 ? (totalVol / targetVol) * 100 : 0;
        persenSubList.push(pFisik);

        const row = wsBid.addRow([
          idx + 1,
          sub.kode,
          sub.nama,
          sub.indikator,
          targetVol,
          sub.satuan,
          ...bulanVals,
          totalVol,
          pFisik,
        ]);
        for (let c = 1; c <= 20; c++) {
          const cell = row.getCell(c);
          cell.font = { name: FONT, size: 9 };
          cell.border = fullBorder;
          cell.alignment = {
            horizontal: c === 3 || c === 4 ? "left" : "center",
            vertical: "top",
            wrapText: true,
          };
          if (c === 20) cell.numFmt = "0.00";
        }
      });

      const avgFisik =
        persenSubList.length > 0
          ? persenSubList.reduce((s, v) => s + v, 0) / persenSubList.length
          : 0;
      const totRow = wsBid.addRow([
        "JUMLAH TOTAL BIDANG",
        "",
        "",
        "",
        "",
        "",
        ...BULAN_LIST.map(() => ""),
        "",
        avgFisik,
      ]);
      wsBid.mergeCells(totRow.number, 1, totRow.number, 3);
      for (let c = 1; c <= 20; c++) {
        const cell = totRow.getCell(c);
        cell.font = { name: FONT, size: 9, bold: true };
        cell.fill = fillOf(COLOR.bidangTotal);
        cell.border = fullBorder;
        cell.alignment = { horizontal: "center", vertical: "middle" };
        if (c === 20) cell.numFmt = "0.00";
      }

      // Catatan Bidang
      const mapBid = catatanPerBidang[bidang.id] || {};
      const blnKeys = semuaBulan
        ? BULAN_LIST.filter((b) => mapBid[b])
        : mapBid[filterBulan]
          ? [filterBulan]
          : [];
      const probRows = blnKeys
        .map((b) => (mapBid[b]?.permasalahan ? `${b}: ${mapBid[b].permasalahan}` : ""))
        .filter(Boolean);
      const upyRows = blnKeys
        .map((b) => (mapBid[b]?.upaya ? `${b}: ${mapBid[b].upaya}` : ""))
        .filter(Boolean);

      const catLines = [
        "PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :",
        ...(probRows.length > 0 ? probRows : ["1. -"]),
        "UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :",
        ...(upyRows.length > 0 ? upyRows : ["1. -"]),
      ];
      catLines.forEach((txt, i) => {
        const r = wsBid.addRow([txt]);
        wsBid.mergeCells(r.number, 1, r.number, 20);
        r.getCell(1).font = { name: FONT, size: 9, bold: i === 0 || txt.startsWith("UPAYA") };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const slugBidang = bidangTerpilihObj
      ? bidangTerpilihObj.nama.replace(/[^a-zA-Z0-9]+/g, "_")
      : "Semua_Bidang";
    a.download = `Laporan_LKK_${slugBidang}_${filterBulan}_${selectedTahun}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  // ---------- Baris pratinjau sesuai format RINCIAN ----------
  const renderBarisUrusan = (urusan: Urusan) => {
    const k = kinerja.perUrusan[urusan.id];
    return (
      <tr key={`urusan-${urusan.id}`} className="bg-white font-bold text-black align-top">
        <td className="border border-black p-1 text-left">{urusan.id}</td>
        <td colSpan={2} className="border border-black p-1 text-left">
          {urusan.nama.toUpperCase()}
        </td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-right tabular-nums">{formatRupiah(k.targetAnggaran)}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-right tabular-nums">{formatRupiah(k.realisasiAnggaran)}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-center tabular-nums">{formatDesimal(k.persenKeuangan)}</td>
        <td className="border border-black p-1 text-center tabular-nums">{formatDesimal(k.persenOutput)}</td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
      </tr>
    );
  };

  const renderBarisInduk = (item: MasterData, warna: string, tebal: string) => {
    const k = kinerja.perItem[item.id];
    const no = nomorHierarki[item.id] || "";
    const isProg = item.tipe === "program";
    return (
      <tr key={item.id} className={`${warna} ${tebal} align-top`}>
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-nowrap print:whitespace-normal print:break-all">{item.kode}</td>
        <td className="border border-black p-1 print:p-0.5 text-center w-10 print:w-auto">{no}</td>
        <td className={`border border-black p-1 print:p-0.5 text-left break-words ${isProg ? "uppercase" : ""}`}>
          {item.nama}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-left break-words">{item.indikator}</td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.targetAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">{formatDesimal(100)}</td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.realisasiAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.realisasiVolume ?? 0)}
        </td>
        <td className="border border-black p-1 print:p-0.5">%</td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenKeuangan)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenOutput)}
        </td>
        <td className="border border-black p-1 print:p-0.5"></td>
        <td className="border border-black p-1 print:p-0.5"></td>
        <td className="border border-black p-1 print:p-0.5"></td>
      </tr>
    );
  };

  const renderBarisSub = (sub: MasterData) => {
    const k = kinerja.perItem[sub.id];
    const no = nomorHierarki[sub.id] || "";
    const penjFisik = getPenjelasanFisik(sub.id);
    return (
      <tr key={sub.id} className="align-top hover:bg-gray-50 bg-white">
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-nowrap print:whitespace-normal print:break-all">{sub.kode}</td>
        <td className="border border-black p-1 print:p-0.5 text-center w-10 print:w-auto">{no}</td>
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-pre-wrap break-words">{sub.nama}</td>
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-pre-wrap break-words">{sub.indikator}</td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.targetAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">{k.targetVolume}</td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.realisasiAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">{k.realisasiVolume}</td>
        <td className="border border-black p-1 print:p-0.5 break-words">{sub.satuan}</td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenKeuangan)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenOutput)}
        </td>
        <td className="border border-black p-1 print:p-0.5"></td>
        <td className="border border-black p-1 print:p-0.5 text-left"></td>
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-pre-wrap break-words">{penjFisik}</td>
      </tr>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:border-0 print:shadow-none print:p-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          #report-preview,
          #report-preview * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #report-preview table {
            width: 100% !important;
            table-layout: fixed !important;
            font-size: 7.5px !important;
          }
          #report-preview th,
          #report-preview td {
            word-break: break-word;
            overflow-wrap: anywhere;
          }
        }
      `}</style>

      {/* Header Tombol Aksi & Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-gray-800">
            Pratinjau & Cetak Laporan ({namaBidangLabel} · {namaPeriode} · {selectedTahun})
          </h3>
          <p className="text-sm text-gray-500">
            Format mengikuti sheet RINCIAN dan dapat diunduh per bidang maupun seluruh bidang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          
          {/* DROPDOWN TAHUN BARU DITAMBAHKAN DI SINI */}
          <select
            value={selectedTahun}
            onChange={(e) => setSelectedTahun(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            {tahunTersedia.map((th) => (
              <option key={th} value={th}>Tahun {th}</option>
            ))}
          </select>

          <select
            value={filterBidang}
            onChange={(e) => setFilterBidang(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            <option value="">Semua Bidang</option>
            {DAFTAR_BIDANG.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama}
              </option>
            ))}
          </select>

          <select
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            <option value="Semua">Semua Bulan</option>
            {BULAN_LIST.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadExcel}
            className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg shadow transition flex items-center gap-2 text-sm cursor-pointer"
          >
            📥 Download Excel{bidangTerpilihObj ? ` (${bidangTerpilihObj.nama})` : ""}
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg shadow transition flex items-center gap-2 text-sm cursor-pointer"
          >
            📄 Cetak PDF
          </button>
        </div>
      </div>

      {/* Tabel Pratinjau (Format RINCIAN) */}
      <div className="bg-gray-200 p-4 md:p-6 rounded border overflow-x-auto flex justify-center print:bg-white print:p-0 print:border-0 print:overflow-visible print:block">
        <div
          id="report-preview"
          className="bg-white shadow-xl p-5 min-w-[1180px] w-full print:shadow-none print:min-w-0 print:w-full print:p-0"
        >
          <div className="text-center mb-4">
            <h1 className="text-sm font-bold uppercase tracking-wide">
              LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH
            </h1>
          </div>

          <div className="flex justify-between items-start text-[10px] mb-3 gap-4">
            <div className="space-y-1">
              <p>
                <strong>KODE BIDANG URUSAN :</strong> 5.03 KEPEGAWAIAN &amp; 5.04 PENDIDIKAN DAN PELATIHAN
              </p>
              <p>
                <strong>UNIT ORGANISASI :</strong> 5.03.5.04.0.00.01.0000 BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA
                {bidangTerpilihObj ? ` (${bidangTerpilihObj.nama.toUpperCase()})` : ""}
              </p>
              <p>
                <strong>LAPORAN CAPAIAN BULAN :</strong> {labelPeriode}
              </p>
              <p>
                <strong>RKA/DPA TAHUN ANGGARAN :</strong> {selectedTahun}
              </p>
            </div>
            <div className="border border-black p-2 space-y-1 w-52 bg-gray-50 shrink-0">
              <div className="flex justify-between">
                <span>JUMLAH PROGRAM</span>
                <span className="font-bold">: {programsCount}</span>
              </div>
              <div className="flex justify-between">
                <span>JUMLAH KEGIATAN</span>
                <span className="font-bold">: {kegiatanCount}</span>
              </div>
              <div className="flex justify-between">
                <span>JUMLAH SUB KEGIATAN</span>
                <span className="font-bold">: {subkegiatanCount}</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-[9px] print:text-[7.5px] text-center border-collapse border border-black">
              <colgroup className="hidden print:table-column-group">
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "3.5%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "15.5%" }} />
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "5.5%" }} />
                <col style={{ width: "5.5%" }} />
                <col style={{ width: "6%" }} />
              </colgroup>
              <thead>
                <tr className="bg-[#B7DEE8] text-black">
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle w-[110px] print:w-auto">
                    KODE PROGRAM, KEGIATAN &amp; SUB KEGIATAN
                  </th>
                  <th rowSpan={2} colSpan={2} className="border border-black p-1 print:p-0.5 align-middle min-w-[220px] print:min-w-0">
                    NAMA PROGRAM, KEGIATAN &amp; SUB KEGIATAN
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle min-w-[200px] print:min-w-0">
                    INDIKATOR/TOLAK UKUR KINERJA
                  </th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">TARGET KINERJA</th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">REALISASI KINERJA</th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle">SATUAN</th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">CAPAIAN KINERJA (%)</th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle w-[75px] print:w-auto">
                    KETERANGAN/ RATA-RATA CAPAIAN KINERJA (%)
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle bg-white min-w-[100px] print:min-w-0">
                    Penjelasan Realisasi Keuangan
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle bg-white min-w-[110px] print:min-w-0">
                    Penjelasan Realisasi Fisik
                  </th>
                </tr>
                <tr className="bg-[#B7DEE8] text-black">
                  <th className="border border-black p-1">ANGGARAN (Rp)</th>
                  <th className="border border-black p-1">KOEFISIEN/ VOLUME</th>
                  <th className="border border-black p-1">ANGGARAN (Rp)*</th>
                  <th className="border border-black p-1">KOEFISIEN/ VOLUME*</th>
                  <th className="border border-black p-1">ANGGARAN/ KEUANGAN</th>
                  <th className="border border-black p-1">OUTCOME/ OUTPUT</th>
                </tr>
                <tr className="bg-[#FFFF00] font-bold text-black">
                  <td className="border border-black p-0.5">(1)</td>
                  <td colSpan={2} className="border border-black p-0.5">(2)</td>
                  <td className="border border-black p-0.5">(3)</td>
                  <td colSpan={2} className="border border-black p-0.5">(4)</td>
                  <td colSpan={2} className="border border-black p-0.5">(5)</td>
                  <td className="border border-black p-0.5">(6)</td>
                  <td colSpan={2} className="border border-black p-0.5">(7) = (5)/(4)*100</td>
                  <td className="border border-black p-0.5">(8)</td>
                  <td className="border border-black p-0.5 bg-white"></td>
                  <td className="border border-black p-0.5 bg-white"></td>
                </tr>
              </thead>

              <tbody>
                {kelompokUrusan.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="border border-black p-6 text-center text-gray-500 bg-white">
                      Belum ada data untuk {namaBidangLabel}.
                    </td>
                  </tr>
                ) : (
                  kelompokUrusan.map(({ urusan, programs }) => (
                    <React.Fragment key={urusan ? urusan.id : "tanpa-urusan"}>
                      {urusan && renderBarisUrusan(urusan)}

                      {programs.map((program) => (
                        <React.Fragment key={program.id}>
                          {renderBarisInduk(program, "bg-[#F79646]", "font-bold")}

                          {filteredData
                            .filter((k) => k.tipe === "kegiatan" && k.parent_id === program.id)
                            .sort(sortByKode)
                            .map((kegiatan) => (
                              <React.Fragment key={kegiatan.id}>
                                {renderBarisInduk(kegiatan, "bg-[#FDEADA]", "font-semibold")}

                                {filteredData
                                  .filter((s) => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id)
                                  .sort(sortByKode)
                                  .map((sub) => (
                                    <React.Fragment key={sub.id}>
                                      {renderBarisSub(sub)}
                                      {filteredData
                                        .filter((ind) => ind.tipe === "indikator" && ind.parent_id === sub.id)
                                        .sort(sortByKode)
                                        .map((ind) => renderBarisSub(ind))}
                                    </React.Fragment>
                                  ))}
                              </React.Fragment>
                            ))}
                        </React.Fragment>
                      ))}
                    </React.Fragment>
                  ))
                )}

                {/* JUMLAH TOTAL */}
                <tr className="bg-[#B7DEE8] font-bold">
                  <td colSpan={4} className="border border-black p-1 text-right">
                    JUMLAH TOTAL
                  </td>
                  <td className="border border-black p-1 text-right tabular-nums">
                    {formatRupiah(totalTargetAnggaran)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(100)}
                  </td>
                  <td className="border border-black p-1 text-right tabular-nums">
                    {formatRupiah(totalRealisasiAnggaran)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenOutput)}
                  </td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenKeu)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenOutput)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalRataRata)}
                  </td>
                  <td className="border border-black p-1 bg-white"></td>
                  <td className="border border-black p-1 bg-white"></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Faktor penghambat & upaya tindak lanjut */}
          <div className="border border-black border-t-0 p-1.5 text-[9px] space-y-1">
            <p className="font-bold">FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :</p>
            {faktorPenghambat.map((t, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {i + 1}. {t}
              </p>
            ))}
            <p className="font-bold pt-1">
              UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN PERANGKAT DAERAH :
            </p>
            {upayaTindakLanjut.map((t, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {i + 1}. {t}
              </p>
            ))}
          </div>

          {/* Tanda tangan */}
          <div className="flex justify-end mt-6 text-[10px] print:break-inside-avoid">
            <div className="w-80">
              <p>
                {PENANDA_TANGAN.kota}, {tanggalCetak}
              </p>
              <p>{PENANDA_TANGAN.jabatan1}</p>
              <p>{PENANDA_TANGAN.jabatan2}</p>
              <div className="h-24 flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TTD_IMAGE_PATH}
                  alt=""
                  className="h-24 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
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