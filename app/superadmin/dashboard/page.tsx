"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";

const DAFTAR_BIDANG = [
  { id: "BID001", nama: "Sekretariat" },
  { id: "BID002", nama: "Mutasi & Penghargaan" },
  { id: "BID003", nama: "PPI" },
  { id: "BID004", nama: "PKAP" },
  { id: "BID005", nama: "PKA" },
];

const BULAN_LIST = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

type MasterData = {
  id: string;
  parent_id: string | null;
  bidang_id: string;
  tipe: "program" | "kegiatan" | "subkegiatan";
  kode: string;
  nama: string;
  indikator: string;
  targetAnggaran: string;
  targetVolume: string;
  satuan: string;
  realisasiAnggaran: string;
  isLocked: boolean;
};

// DATA DUMMY UNTUK DEMO
const DUMMY_DATA: MasterData[] = [
  // Program BID001
  { id: "P1", parent_id: null, bidang_id: "BID001", tipe: "program", kode: "5.03", nama: "Program Penunjang Urusan Pemerintahan Daerah", indikator: "Persentase capaian kinerja perangkat daerah", targetAnggaran: "1500000000", targetVolume: "0", satuan: "-", realisasiAnggaran: "0", isLocked: false },
  { id: "K1", parent_id: "P1", bidang_id: "BID001", tipe: "kegiatan", kode: "5.03.01", nama: "Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah", indikator: "Persentase Perencanaan, Penganggaran, dan Evaluasi Kinerja yang Tertib", targetAnggaran: "500000000", targetVolume: "0", satuan: "-", realisasiAnggaran: "0", isLocked: false },
  { id: "S1", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0001", nama: "Penyusunan Dokumen Perencanaan Perangkat Daerah", indikator: "Jumlah Dokumen Perencanaan Perangkat Daerah", targetAnggaran: "200000000", targetVolume: "20", satuan: "Dokumen", realisasiAnggaran: "150000000", isLocked: true },
  { id: "S2", parent_id: "K1", bidang_id: "BID001", tipe: "subkegiatan", kode: "5.03.01.2.01.0006", nama: "Koordinasi dan Penyusunan Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD", indikator: "Jumlah Laporan Capaian Kinerja", targetAnggaran: "300000000", targetVolume: "24", satuan: "Laporan", realisasiAnggaran: "250000000", isLocked: true },
  
  // Program BID002
  { id: "P2", parent_id: null, bidang_id: "BID002", tipe: "program", kode: "5.04", nama: "Program Mutasi & Penghargaan", indikator: "Persentase Mutasi Pegawai", targetAnggaran: "800000000", targetVolume: "0", satuan: "-", realisasiAnggaran: "0", isLocked: false },
  { id: "K2", parent_id: "P2", bidang_id: "BID002", tipe: "kegiatan", kode: "5.04.01", nama: "Mutasi Pegawai", indikator: "Jumlah SK Mutasi", targetAnggaran: "800000000", targetVolume: "0", satuan: "-", realisasiAnggaran: "0", isLocked: false },
  { id: "S3", parent_id: "K2", bidang_id: "BID002", tipe: "subkegiatan", kode: "5.04.01.1.01", nama: "Mutasi Pindah Pegawai", indikator: "Jumlah SK Pindah", targetAnggaran: "800000000", targetVolume: "50", satuan: "SK", realisasiAnggaran: "400000000", isLocked: true },
];

export default function SuperAdminDashboard() {
  const router = useRouter();
  
  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");

  // State Data Utama (Diinisialisasi dengan DUMMY_DATA)
  const [dataList, setDataList] = useState<MasterData[]>(DUMMY_DATA);
  const [logList, setLogList] = useState<any[]>([]);
  const [riwayatRealisasi, setRiwayatRealisasi] = useState<any[]>([]);
  const [adminList, setAdminList] = useState<any[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  const [filterBidang, setFilterBidang] = useState("");
  
  // State Manajemen Akun
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newBidangId, setNewBidangId] = useState("");
  const [editAdminId, setEditAdminId] = useState<string | null>(null);

  // State Modal Tambah/Edit Data (Dropdown Bertingkat)
  const [modalTipe, setModalTipe] = useState<"program" | "kegiatan" | "subkegiatan" | null>(null);
  const [editMasterId, setEditMasterId] = useState<string | null>(null);
  
  // Form Data (Untuk Cascading Dropdown)
  const [formData, setFormData] = useState<any>({
    bidang_id: "BID001",
    program_id: "",
    kegiatan_id: "",
    kode: "", 
    nama: "", 
    indikator: "", 
    targetVol: "", 
    satuan: "", 
    targetAnggaran: ""
  });

  const [selectedTahun, setSelectedTahun] = useState("2026");

  useEffect(() => {
    // SEMENTARA: Kita paksa data dummy masuk ke localStorage untuk testing
    localStorage.setItem("master_program", JSON.stringify(DUMMY_DATA));
    
    // Ambil data dari localStorage (yang sudah diisi dummy)
    const savedData = localStorage.getItem("master_program");
    if (savedData) setDataList(JSON.parse(savedData));

    const savedLogs = localStorage.getItem("log_aktivitas");
    if (savedLogs) setLogList(JSON.parse(savedLogs));

    const allRealisasi: any[] = [];
    for (let i = 1; i <= 5; i++) {
      const savedR = localStorage.getItem(`realisasi_bidang${i}`);
      if (savedR) allRealisasi.push(...JSON.parse(savedR));
    }
    setRiwayatRealisasi(allRealisasi);

    const savedAdmins = localStorage.getItem("admin_list");
    if (savedAdmins) {
      setAdminList(JSON.parse(savedAdmins));
    } else {
      const defaultAdmins = [
        { id: "USR-002", username: "admin_bidang1", password: "bidang123", bidang_id: "BID001" },
        { id: "USR-003", username: "admin_bidang2", password: "bidang123", bidang_id: "BID002" },
      ];
      setAdminList(defaultAdmins);
      localStorage.setItem("admin_list", JSON.stringify(defaultAdmins));
    }

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
  }, [activeTab]);

  const getNamaBidang = (id: string) => DAFTAR_BIDANG.find(b => b.id === id)?.nama || id;

  // === FUNGSI BUKA MODAL EDIT ===
  const handleEditMaster = (item: any) => {
    setEditMasterId(item.id);
    setModalTipe(item.tipe);
    
    let pId = "";
    let kId = "";
    if (item.tipe === "kegiatan" && item.parent_id) pId = item.parent_id;
    if (item.tipe === "subkegiatan" && item.parent_id) {
        kId = item.parent_id;
        const parentKeg = dataList.find(d => d.id === kId);
        if (parentKeg) pId = parentKeg.parent_id || "";
    }

    setFormData({
      bidang_id: item.bidang_id,
      program_id: pId,
      kegiatan_id: kId,
      kode: item.kode,
      nama: item.nama,
      indikator: item.indikator,
      targetVol: item.targetVolume,
      satuan: item.satuan,
      targetAnggaran: item.targetAnggaran
    });
  };

  // === SIMPAN DATA ===
  const handleSimpanCepat = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (modalTipe === "subkegiatan") {
      if (!formData.targetVol || !formData.satuan || !formData.targetAnggaran) {
        return alert("Target Volume, Satuan, dan Anggaran wajib diisi!");
      }
    }

    let parentId: string | null = null;
    let bidangId = formData.bidang_id;
    let kode = formData.kode;
    let nama = formData.nama;

    if (modalTipe === "kegiatan") {
      parentId = formData.program_id;
      const prog = dataList.find(d => d.id === parentId);
      if (prog) bidangId = prog.bidang_id;
    } else if (modalTipe === "subkegiatan") {
      parentId = formData.kegiatan_id;
      const keg = dataList.find(d => d.id === parentId);
      if (keg) bidangId = keg.bidang_id;
    }

    if (editMasterId) {
      const updatedList = dataList.map(item => 
        item.id === editMasterId 
          ? { ...item, indikator: formData.indikator, targetVolume: formData.targetVol, satuan: formData.satuan, targetAnggaran: formData.targetAnggaran } 
          : item
      );
      setDataList(updatedList);
      localStorage.setItem("master_program", JSON.stringify(updatedList));
      alert("Data berhasil diperbarui!");
    } else {
      const newData: MasterData = {
        id: Date.now().toString(),
        parent_id: parentId,
        bidang_id: bidangId,
        tipe: modalTipe as any,
        kode: kode,
        nama: nama,
        indikator: formData.indikator || "-",
        targetVolume: formData.targetVol || "0",
        satuan: formData.satuan || "-",
        targetAnggaran: formData.targetAnggaran || "0",
        realisasiAnggaran: "0",
        isLocked: false,
      };

      const updatedList = [...dataList, newData];
      setDataList(updatedList);
      localStorage.setItem("master_program", JSON.stringify(updatedList));
      alert("Data berhasil disimpan!");
    }
    
    setModalTipe(null);
    setEditMasterId(null);
    setFormData({ bidang_id: "BID001", program_id: "", kegiatan_id: "", kode: "", nama: "", indikator: "", targetVol: "", satuan: "", targetAnggaran: "" });
  };

  // === HAPUS DATA (CASCADING) ===
  const handleHapus = (id: string) => {
    if (confirm("Yakin ingin menghapus data ini? Data turunannya akan ikut terhapus.")) {
      const getDescendants = (parentId: string): string[] => {
        const children = dataList.filter(item => item.parent_id === parentId);
        let ids = children.map(c => c.id);
        children.forEach(c => { ids = [...ids, ...getDescendants(c.id)]; });
        return ids;
      };
      
      const idsToDelete = [id, ...getDescendants(id)];
      const updatedList = dataList.filter(item => !idsToDelete.includes(item.id));
      
      setDataList(updatedList);
      localStorage.setItem("master_program", JSON.stringify(updatedList));
    }
  };

  // === MANAJEMEN AKUN ===
  const handleSimpanAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword || !newBidangId) return alert("Lengkapi semua data!");

    let updatedAdmins;
    if (editAdminId) {
      updatedAdmins = adminList.map(adm => 
        adm.id === editAdminId ? { ...adm, username: newUsername, password: newPassword, bidang_id: newBidangId } : adm
      );
      setEditAdminId(null);
      alert("Akun berhasil diperbarui!");
    } else {
      if (adminList.some(a => a.username === newUsername)) return alert("Username sudah dipakai!");
      const newAdmin = { id: `USR-${Date.now()}`, username: newUsername, password: newPassword, bidang_id: newBidangId };
      updatedAdmins = [...adminList, newAdmin];
      alert("Akun baru berhasil ditambahkan!");
    }

    setAdminList(updatedAdmins);
    localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    setNewUsername(""); setNewPassword(""); setNewBidangId("");
  };

  const handleEditAdmin = (adm: any) => {
    setEditAdminId(adm.id);
    setNewUsername(adm.username);
    setNewPassword(adm.password);
    setNewBidangId(adm.bidang_id);
  };

  const handleHapusAdmin = (id: string) => {
    if (confirm("Yakin ingin menghapus akun ini?")) {
      const updatedAdmins = adminList.filter(a => a.id !== id);
      setAdminList(updatedAdmins);
      localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    }
  };

  // === PENGUNCIAN PERIODE ===
  const toggleLockPeriod = (bulan: string) => {
    const monthIndex = BULAN_LIST.indexOf(bulan) + 1;
    const periodKey = `${selectedTahun}-${monthIndex.toString().padStart(2, '0')}`;
    
    let updated;
    if (lockedPeriods.includes(periodKey)) {
      updated = lockedPeriods.filter(p => p !== periodKey);
    } else {
      updated = [...lockedPeriods, periodKey];
    }
    setLockedPeriods(updated);
    localStorage.setItem("locked_periods", JSON.stringify(updated));
    
    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString('id-ID'),
      user: "superadmin",
      aksi: "Ubah Kunci Periode",
      detail: `Periode ${periodKey} telah ${lockedPeriods.includes(periodKey) ? 'dibuka' : 'dikunci'}.`
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));
  };

  // === FITUR DOWNLOAD EXCEL ===
  const handleDownloadExcel = () => {
    const headerLaporan = [
      ["LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH"],
      ["KODE BIDANG URUSAN", ": 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"],
      ["UNIT ORGANISASI", ": BKPSDM KABUPATEN BULELENG"],
      ["TAHUN ANGGARAN", ": 2026"],
      [],
      ["KODE PROGRAM, KEGIATAN & SUB KEGIATAN", "NAMA PROGRAM, KEGIATAN & SUB KEGIATAN", "INDIKATOR / TOLOK UKUR KINERJA", "TARGET ANGGARAN (Rp)", "TARGET VOLUME", "SATUAN", "REALISASI ANGGARAN (Rp)", "REALISASI VOLUME", "CAPAIAN KEUANGAN (%)", "CAPAIAN OUTPUT (%)"]
    ];

    const rows = dataList.filter(d => d.tipe === "subkegiatan").map(item => {
      const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === item.id);
      const totalRealisasiVolume = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
      const aggRealisasi = Number(item.realisasiAnggaran || 0);
      
      const persenKeuangan = item.targetAnggaran !== "0" ? ((aggRealisasi / Number(item.targetAnggaran)) * 100).toFixed(2) : "0.00";
      const persenOutput = item.targetVolume !== "0" ? ((totalRealisasiVolume / Number(item.targetVolume)) * 100).toFixed(2) : "0.00";

      return [
        item.kode,
        item.nama,
        item.indikator,
        Number(item.targetAnggaran),
        Number(item.targetVolume),
        item.satuan,
        aggRealisasi,
        totalRealisasiVolume,
        persenKeuangan,
        persenOutput
      ];
    });

    const excelData = [...headerLaporan, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan LKK");
    XLSX.writeFile(workbook, `Laporan_LKK_BKPSDM_2026.xlsx`);
  };

  // === FITUR DOWNLOAD PDF ===
  const handleDownloadPDF = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      
      {/* ================= SIDEBAR ================= */}
      <aside className="w-64 bg-[#1e3a8a] text-white flex flex-col shadow-lg fixed h-full z-10 print:hidden">
        <div className="p-6 border-b border-blue-800">
          <h1 className="text-xl font-bold leading-tight">LKK BKPSDM</h1>
          <p className="text-xs text-blue-300">Kabupaten Buleleng</p>
        </div>
        <nav className="flex-1 p-4 space-y-2 mt-4 overflow-y-auto">
          <button onClick={() => setActiveTab("beranda")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "beranda" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>🏠 Beranda</button>
          <button onClick={() => setActiveTab("input")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "input" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📝 Master Data (Hierarki)</button>
          <button onClick={() => setActiveTab("rekap")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "rekap" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📊 Rekapitulasi</button>
          <button onClick={() => setActiveTab("periode")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "periode" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>🔒 Kunci Periode</button>
          <button onClick={() => setActiveTab("laporan")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "laporan" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>🖨️ Cetak & Download Laporan</button>
          <button onClick={() => setActiveTab("log")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "log" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📋 Log Aktivitas</button>
          <button onClick={() => setActiveTab("manajemen")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "manajemen" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>👥 Manajemen Akun</button>
        </nav>
        <div className="p-4 border-t border-blue-800">
          <button onClick={() => router.push("/")} className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded transition">Keluar</button>
        </div>
      </aside>

      {/* ================= KONTEN UTAMA ================= */}
      <main className="flex-1 ml-64 p-8 print:ml-0 print:p-0">
        <div className="flex justify-between items-center mb-6 border-b pb-4 print:hidden">
          <h2 className="text-2xl font-bold text-gray-800 capitalize">
            {activeTab === "beranda" ? "Beranda" : activeTab === "input" ? "Master Data" : activeTab === "rekap" ? "Rekapitulasi Realisasi" : activeTab === "periode" ? "Pengaturan Kunci Periode" : activeTab === "laporan" ? "Laporan LKK" : activeTab === "log" ? "Log Aktivitas" : "Manajemen Akun"}
          </h2>
          <span className="text-sm text-gray-500">Tahun Anggaran 2026</span>
        </div>

        {/* --- KONTEN: BERANDA --- */}
        {activeTab === "beranda" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Total Program</h3>
                <p className="text-3xl font-bold text-[#1e3a8a] mt-2">{dataList.filter(d => d.tipe === "program").length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Total Subkegiatan</h3>
                <p className="text-3xl font-bold text-red-600 mt-2">{dataList.filter(d => d.tipe === "subkegiatan").length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Total Anggaran</h3>
                <p className="text-3xl font-bold text-green-600 mt-2">Rp {dataList.filter(d => d.tipe === "subkegiatan").reduce((sum, d) => sum + Number(d.targetAnggaran), 0).toLocaleString('id-ID')}</p>
              </div>
            </div>

            {/* TABEL REKAPITULASI SELURUH BIDANG */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-800 text-lg">Rekapitulasi Realisasi Seluruh Bidang</h3>
                <select 
                  value={filterBidang} 
                  onChange={(e) => setFilterBidang(e.target.value)}
                  className="border border-gray-300 rounded p-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Tampilkan Semua Bidang</option>
                  {DAFTAR_BIDANG.map((b) => (
                    <option key={b.id} value={b.id}>{b.nama}</option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto border border-gray-200 rounded">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1e3a8a] text-white">
                      <th className="border p-2">BIDANG</th>
                      <th className="border p-2">PROGRAM / KEGIATAN</th>
                      <th className="border p-2">INDIKATOR</th>
                      <th className="border p-2 text-right">TARGET ANGGARAN</th>
                      <th className="border p-2 text-right">REALISASI ANGGARAN</th>
                      <th className="border p-2 text-center">CAPAIAN (%)</th>
                      <th className="border p-2 text-center">STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataList.filter(d => d.tipe === "subkegiatan" && (filterBidang === "" || d.bidang_id === filterBidang)).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="border p-4 text-center text-gray-500">Belum ada data realisasi dari Admin Bidang.</td>
                      </tr>
                    ) : (
                      dataList.filter(d => d.tipe === "subkegiatan" && (filterBidang === "" || d.bidang_id === filterBidang)).map((row) => {
                        const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === row.id);
                        const totalVolume = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                        const totalAnggaran = Number(row.realisasiAnggaran || 0);
                        const persenKeu = Number(row.targetAnggaran) > 0 ? ((totalAnggaran / Number(row.targetAnggaran)) * 100).toFixed(2) : "0.00";
                        
                        const kegiatan = dataList.find(d => d.id === row.parent_id);
                        const program = dataList.find(d => d.id === kegiatan?.parent_id);

                        return (
                          <tr key={row.id} className="bg-[#fef3c7] hover:bg-yellow-100 transition align-top">
                            <td className="border p-2 font-semibold text-[#1e3a8a]">{getNamaBidang(row.bidang_id)}</td>
                            <td className="border p-2">
                              <div className="font-medium">{program?.nama || "-"}</div>
                              <div className="pl-2 text-gray-600">{kegiatan?.nama || "-"}</div>
                              <div className="pl-4 text-gray-500 italic">{row.nama}</div>
                            </td>
                            <td className="border p-2">{row.indikator}</td>
                            <td className="border p-2 text-right">Rp {Number(row.targetAnggaran).toLocaleString('id-ID')}</td>
                            <td className="border p-2 text-right">Rp {totalAnggaran.toLocaleString('id-ID')}</td>
                            <td className="border p-2 text-center font-bold">{persenKeu}%</td>
                            <td className="border p-2 text-center">
                              {row.isLocked ? <span className="bg-red-100 text-red-700 px-2 py-1 rounded font-bold">🔒 Terkunci</span> : <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-bold">✅ Terbuka</span>}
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
        )}

        {/* --- KONTEN: MASTER DATA (HIERARKI CARD) --- */}
        {activeTab === "input" && (
          <div className="space-y-6 max-w-6xl mx-auto pb-20">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-bold text-[#1e3a8a]">Hierarki Program, Kegiatan & Subkegiatan</h3>
                <p className="text-sm text-gray-500">Isi indikator di setiap tingkatan (Program, Kegiatan, Subkegiatan).</p>
              </div>
              <button 
                onClick={() => { setModalTipe("program"); setEditMasterId(null); setFormData({ bidang_id: "BID001", program_id: "", kegiatan_id: "", kode: "", nama: "", indikator: "", targetVol: "", satuan: "", targetAnggaran: "" }); }}
                className="bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold px-6 py-3 rounded-lg shadow transition flex items-center gap-2"
              >
                + Tambah Program
              </button>
            </div>

            {/* LOOPING PROGRAM */}
            {dataList.filter(d => d.tipe === "program").map(program => (
              <div key={program.id} className="bg-[#f0f4ff] border border-blue-200 rounded-xl p-4">
                
                {/* CARD PROGRAM */}
                <div className="bg-[#e0e7ff] rounded-lg p-4 flex justify-between items-center mb-4">
                  <div className="flex gap-4 items-center">
                    <div className="bg-[#1e3a8a] text-white text-xs font-bold px-3 py-1 rounded-full">PROGRAM</div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 font-mono">{program.kode}</span>
                        <h4 className="font-bold text-lg text-gray-800">{program.nama}</h4>
                      </div>
                      <p className="text-sm text-gray-800 font-semibold mt-1">Indikator: {program.indikator}</p>
                      <p className="text-xs text-gray-500">Bidang: {getNamaBidang(program.bidang_id)}</p>
                    </div>
                  </div>
                  
                  {/* TOMBOL AKSI PROGRAM */}
                  <div className="text-right flex items-center gap-2">
                    <div className="mr-4">
                      <p className="text-[10px] text-gray-500 font-semibold">PAGU ANGGARAN</p>
                      <p className="text-lg font-bold text-[#1e3a8a]">Rp {Number(program.targetAnggaran).toLocaleString('id-ID')}</p>
                    </div>
                    <button onClick={() => { setModalTipe("kegiatan"); setFormData({ ...formData, bidang_id: program.bidang_id, program_id: program.id }); setEditMasterId(null); }} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium">+ Kegiatan</button>
                    <button onClick={() => handleEditMaster(program)} className="bg-blue-100 text-blue-700 hover:bg-blue-200 p-2 rounded shadow-sm transition" title="Edit Program">✏️</button>
                    <button onClick={() => handleHapus(program.id)} className="bg-red-100 text-red-700 hover:bg-red-200 p-2 rounded shadow-sm transition" title="Hapus Program">🗑️</button>
                  </div>
                </div>

                {/* LOOPING KEGIATAN */}
                <div className="space-y-4 pl-4 border-l-4 border-green-300">
                  {dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).map(kegiatan => (
                    <div key={kegiatan.id} className="bg-white border border-green-200 rounded-lg p-4">
                      
                      {/* CARD KEGIATAN */}
                      <div className="flex justify-between items-center mb-4 border-b pb-3">
                        <div className="flex gap-4 items-center">
                          <div className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">KEGIATAN</div>
                          <div>
                            <span className="text-xs text-gray-500 font-mono">{kegiatan.kode}</span>
                            <h5 className="font-bold text-md text-gray-800">{kegiatan.nama}</h5>
                            <p className="text-xs text-gray-800 font-semibold mt-1">Indikator: {kegiatan.indikator}</p>
                          </div>
                        </div>
                        
                        {/* TOMBOL AKSI KEGIATAN */}
                        <div className="flex items-center gap-2">
                          <div className="mr-4 text-right">
                            <p className="text-[10px] text-gray-500 font-semibold">PAGU ANGGARAN</p>
                            <p className="text-sm font-bold text-green-700">Rp {Number(kegiatan.targetAnggaran).toLocaleString('id-ID')}</p>
                          </div>
                          <button onClick={() => { setModalTipe("subkegiatan"); setFormData({ ...formData, bidang_id: kegiatan.bidang_id, program_id: program.id, kegiatan_id: kegiatan.id }); setEditMasterId(null); }} className="bg-purple-500 hover:bg-purple-600 text-white px-3 py-1.5 rounded text-sm font-medium">+ Subkegiatan</button>
                          <button onClick={() => handleEditMaster(kegiatan)} className="bg-blue-100 text-blue-700 hover:bg-blue-200 p-2 rounded shadow-sm transition" title="Edit Kegiatan">✏️</button>
                          <button onClick={() => handleHapus(kegiatan.id)} className="bg-red-100 text-red-700 hover:bg-red-200 p-2 rounded shadow-sm transition" title="Hapus Kegiatan">🗑️</button>
                        </div>
                      </div>

                      {/* LOOPING SUBKEGIATAN */}
                      <div className="space-y-3 pl-4 border-l-4 border-purple-300">
                        {dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).map(sub => (
                          <div key={sub.id} className="bg-[#faf5ff] border border-purple-200 rounded-lg p-4">
                            <div className="flex justify-between items-center mb-3">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="bg-purple-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">SUBKEGIATAN</div>
                                  <span className="text-xs text-gray-500 font-mono">{sub.kode}</span>
                                </div>
                                <p className="font-bold text-sm text-gray-800">{sub.nama}</p>
                                <p className="text-xs text-gray-800 font-semibold mt-1">Indikator: {sub.indikator}</p>
                                <p className="text-xs text-gray-500">Target: {sub.targetVolume} {sub.satuan}</p>
                              </div>
                              
                              {/* TOMBOL AKSI SUBKEGIATAN */}
                              <div className="flex items-center gap-2">
                                <div className="mr-4 text-right">
                                  <p className="text-[10px] text-gray-500 font-semibold">PAGU ANGGARAN</p>
                                  <p className="text-sm font-bold text-purple-700">Rp {Number(sub.targetAnggaran).toLocaleString('id-ID')}</p>
                                </div>
                                <button onClick={() => handleEditMaster(sub)} className="bg-blue-100 text-blue-700 hover:bg-blue-200 p-2 rounded shadow-sm transition" title="Edit Subkegiatan">✏️</button>
                                <button onClick={() => handleHapus(sub.id)} className="bg-red-100 text-red-700 hover:bg-red-200 p-2 rounded shadow-sm transition" title="Hapus Subkegiatan">🗑️</button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- KONTEN: REKAPITULASI --- */}
        {activeTab === "rekap" && (
          <div className="space-y-6 max-w-[1400px] mx-auto pb-20">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-bold text-[#1e3a8a]">Rekapitulasi Realisasi LKK</h3>
                <p className="text-sm text-gray-500">Gabungan data Target (Super Admin) dan Realisasi (Admin Bidang).</p>
              </div>
              <select 
                value={filterBidang} 
                onChange={(e) => setFilterBidang(e.target.value)}
                className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Bidang</option>
                {DAFTAR_BIDANG.map(b => <option key={b.id} value={b.id}>{b.nama}</option>)}
              </select>
            </div>

            {/* LOOPING PROGRAM UNTUK TABEL REKAP */}
            {dataList.filter(d => d.tipe === "program" && (filterBidang === "" || d.bidang_id === filterBidang)).map(program => (
              <div key={program.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                
                {/* BARIS PROGRAM */}
                <div className="bg-[#fcd5b4] p-3 border-b border-gray-300 font-bold text-sm flex justify-between">
                  <span>{program.kode} - {program.nama}</span>
                  <span>Indikator: {program.indikator}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-[#e0e7ff] text-gray-800">
                      <tr>
                        <th className="border p-2 w-12 text-center">No</th>
                        <th className="border p-2">Kode & Nama</th>
                        <th className="border p-2">Indikator</th>
                        <th className="border p-2 text-right">Target Anggaran (Rp)</th>
                        <th className="border p-2 text-center">Target Vol</th>
                        <th className="border p-2 text-center">Satuan</th>
                        <th className="border p-2 text-right">Realisasi Anggaran (Rp)</th>
                        <th className="border p-2 text-center">Realisasi Vol</th>
                        <th className="border p-2 text-center">% Keu</th>
                        <th className="border p-2 text-center">% Fisik</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* LOOPING KEGIATAN */}
                      {dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).map(kegiatan => (
                        <React.Fragment key={kegiatan.id}>
                          {/* BARIS KEGIATAN */}
                          <tr className="bg-green-50 font-semibold text-green-900 border-b">
                            <td className="border p-2 text-center">-</td>
                            <td className="border p-2">{kegiatan.kode} - {kegiatan.nama}</td>
                            <td className="border p-2 italic">{kegiatan.indikator}</td>
                            <td className="border p-2 text-right">Rp {Number(kegiatan.targetAnggaran).toLocaleString('id-ID')}</td>
                            <td className="border p-2 text-center">-</td>
                            <td className="border p-2 text-center">-</td>
                            <td className="border p-2 text-right">Rp 0</td>
                            <td className="border p-2 text-center">-</td>
                            <td className="border p-2 text-center">0%</td>
                            <td className="border p-2 text-center">0%</td>
                          </tr>

                          {/* LOOPING SUBKEGIATAN */}
                          {dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).map((sub, idx) => {
                            const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === sub.id);
                            const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                            
                            const targetAnggaran = Number(sub.targetAnggaran);
                            const realisasiAnggaran = Number(sub.realisasiAnggaran || 0);
                            const persenKeu = targetAnggaran > 0 ? ((realisasiAnggaran / targetAnggaran) * 100).toFixed(2) : "0.00";
                            const targetVol = Number(sub.targetVolume);
                            const persenFisik = targetVol > 0 ? ((totalVolRealisasi / targetVol) * 100).toFixed(2) : "0.00";

                            return (
                              <tr key={sub.id} className="bg-[#fef3c7] hover:bg-yellow-100 border-b">
                                <td className="border p-2 text-center">{idx + 1}</td>
                                <td className="border p-2 pl-4">{sub.kode} - {sub.nama}</td>
                                <td className="border p-2">{sub.indikator}</td>
                                <td className="border p-2 text-right">Rp {targetAnggaran.toLocaleString('id-ID')}</td>
                                <td className="border p-2 text-center">{sub.targetVolume}</td>
                                <td className="border p-2 text-center">{sub.satuan}</td>
                                <td className="border p-2 text-right">Rp {realisasiAnggaran.toLocaleString('id-ID')}</td>
                                <td className="border p-2 text-center">{totalVolRealisasi}</td>
                                <td className="border p-2 text-center">{persenKeu}%</td>
                                <td className="border p-2 text-center">{persenFisik}%</td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {dataList.filter(d => d.tipe === "program").length === 0 && (
              <div className="text-center p-10 bg-white rounded-xl border border-dashed text-gray-500">
                Belum ada data Master Program. Silakan input di menu Master Data.
              </div>
            )}
          </div>
        )}

        {/* --- KONTEN: PENGUNCIAN PERIODE --- */}
        {activeTab === "periode" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-w-4xl">
            <h3 className="text-xl font-bold text-gray-800 mb-2">Pengaturan Kunci Periode</h3>
            <p className="text-sm text-gray-500 mb-6">Kunci periode bulanan agar Admin Bidang tidak dapat mengubah data realisasi.</p>
            
            <div className="mb-6 flex items-center gap-4">
              <label className="font-semibold text-gray-700">Pilih Tahun:</label>
              <select value={selectedTahun} onChange={(e) => setSelectedTahun(e.target.value)} className="border rounded p-2">
                <option value="2026">2026</option>
                <option value="2025">2025</option>
              </select>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {BULAN_LIST.map((bulan, index) => {
                const monthIndex = (index + 1).toString().padStart(2, '0');
                const periodKey = `${selectedTahun}-${monthIndex}`;
                const isLocked = lockedPeriods.includes(periodKey);
                
                const now = new Date();
                const currentYear = now.getFullYear();
                const currentMonth = now.getMonth();
                const isPast = (Number(selectedTahun) < currentYear) || (Number(selectedTahun) === currentYear && index < currentMonth);

                return (
                  <button 
                    key={bulan}
                    onClick={() => toggleLockPeriod(bulan)}
                    className={`p-4 rounded-lg border-2 flex flex-col items-center justify-center transition ${
                      isLocked || isPast 
                        ? "bg-red-50 border-red-300 text-red-700" 
                        : "bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
                    }`}
                  >
                    <span className="font-bold">{bulan}</span>
                    <span className="text-xs mt-1">
                      {isLocked ? "🔒 Terkunci Manual" : isPast ? "🔒 Terkunci Otomatis" : "🔓 Terbuka"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* --- KONTEN: LAPORAN (GABUNGAN EXCEL & PDF) --- */}
        {activeTab === "laporan" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:border-0 print:shadow-none print:p-0">
            
            {/* Header Tombol Aksi */}
            <div className="flex justify-between items-center mb-6 print:hidden">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Pratinjau & Cetak Laporan</h3>
                <p className="text-sm text-gray-500">Silakan unduh format Excel atau cetak sebagai PDF.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={handleDownloadExcel} className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded shadow transition flex items-center gap-2 text-sm">
                  📥 Download Excel
                </button>
                <button onClick={handleDownloadPDF} className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded shadow transition flex items-center gap-2 text-sm">
                  📄 Cetak PDF
                </button>
              </div>
            </div>

            {/* Tabel Pratinjau (WYSIWYG) */}
            <div className="bg-gray-200 p-4 md:p-8 rounded border overflow-x-auto flex justify-center print:bg-white print:p-0 print:border-0">
              <div id="report-preview" className="bg-white shadow-xl p-4 min-w-[1000px] w-full max-w-6xl print:shadow-none print:min-w-full">
                <div className="text-center mb-4">
                  <h1 className="text-lg font-bold uppercase">LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH</h1>
                </div>

                <div className="flex justify-between text-[10px] mb-2">
                  <div className="space-y-1">
                    <p><strong>KODE BIDANG URUSAN</strong> : 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN</p>
                    <p><strong>UNIT ORGANISASI</strong> : BKPSDM KABUPATEN BULELENG</p>
                    <p><strong>RKA/DPA TAHUN ANGGARAN</strong> : 2026</p>
                  </div>
                  <div className="border border-black p-2 space-y-1 w-48 bg-gray-50">
                    <div className="flex justify-between"><span>JUMLAH PROGRAM</span><span>: {dataList.filter(d => d.tipe === "program").length}</span></div>
                    <div className="flex justify-between"><span>JUMLAH KEGIATAN</span><span>: {dataList.filter(d => d.tipe === "kegiatan").length}</span></div>
                    <div className="flex justify-between"><span>JUMLAH SUB KEGIATAN</span><span>: {dataList.filter(d => d.tipe === "subkegiatan").length}</span></div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[9px] text-center border-collapse border border-black">
                    <thead>
                      <tr className="bg-[#b4c6e7]">
                        <th rowSpan={2} className="border border-black p-1 align-middle">KODE PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">NAMA PROGRAM, KEGIATAN & SUB KEGIATAN</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">INDIKATOR/TOLOK UKUR KINERJA</th>
                        <th colSpan={2} className="border border-black p-1">TARGET KINERJA</th>
                        <th colSpan={2} className="border border-black p-1">REALISASI KINERJA</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">SATUAN</th>
                        <th colSpan={2} className="border border-black p-1">CAPAIAN KINERJA (%)</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">KETERANGAN/RATA-RATA</th>
                      </tr>
                      <tr className="bg-[#b4c6e7]">
                        <th className="border border-black p-1">ANGGARAN (Rp)</th>
                        <th className="border border-black p-1">VOLUME</th>
                        <th className="border border-black p-1">ANGGARAN (Rp)</th>
                        <th className="border border-black p-1">VOLUME</th>
                        <th className="border border-black p-1">KEUANGAN</th>
                        <th className="border border-black p-1">OUTPUT</th>
                      </tr>
                      <tr className="bg-[#fff2cc] font-bold">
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
                      <tr className="bg-[#fce4d6] font-bold">
                        <td className="border border-black p-1">5.03</td>
                        <td colSpan={10} className="border border-black p-1 text-left">KEPEGAWAIAN</td>
                      </tr>
                      {dataList.map(item => {
                        const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === item.id);
                        const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                        
                        const aggTarget = Number(item.targetAnggaran);
                        const aggRealisasi = Number(item.realisasiAnggaran || 0);
                        const volTarget = Number(item.targetVolume);

                        const persenKeu = aggTarget > 0 ? ((aggRealisasi / aggTarget) * 100).toFixed(2) : "0.00";
                        const persenFisik = volTarget > 0 ? ((totalVolRealisasi / volTarget) * 100).toFixed(2) : "0.00";
                        const rataRata = ((Number(persenKeu) + Number(persenFisik)) / 2).toFixed(2);

                        return (
                          <tr key={item.id} className="align-top hover:bg-gray-50">
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">
                              <div>{item.kode}</div>
                            </td>
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">
                              <div className="font-bold">{item.nama}</div>
                            </td>
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">{item.indikator}</td>
                            <td className="border border-black p-1 text-right">{aggTarget.toLocaleString('id-ID')}</td>
                            <td className="border border-black p-1 text-center">{volTarget}</td>
                            <td className="border border-black p-1 text-right">{aggRealisasi.toLocaleString('id-ID')}</td>
                            <td className="border border-black p-1 text-center">{totalVolRealisasi}</td>
                            <td className="border border-black p-1">{item.satuan}</td>
                            <td className="border border-black p-1 text-center">{persenKeu}%</td>
                            <td className="border border-black p-1 text-center">{persenFisik}%</td>
                            <td className="border border-black p-1 text-center font-bold">{rataRata}%</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- KONTEN: MANAJEMEN AKUN --- */}
        {activeTab === "manajemen" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="font-bold text-gray-800 mb-4 text-lg">Form Tambah / Edit Akun</h3>
              <form onSubmit={handleSimpanAdmin} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm items-end">
                <div><label className="block text-gray-700 mb-1">Username</label><input type="text" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-gray-700 mb-1">Password</label><input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-gray-700 mb-1">Bidang</label>
                  <select value={newBidangId} onChange={(e) => setNewBidangId(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-- Pilih Bidang --</option>
                    {DAFTAR_BIDANG.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
                  </select>
                </div>
                <div className="md:col-span-3 flex gap-3 mt-2">
                  <button type="submit" className="bg-[#1e3a8a] text-white px-6 py-2 rounded shadow hover:bg-blue-900 transition font-medium">{editAdminId ? "Simpan Perubahan" : "Tambah Akun"}</button>
                  {editAdminId && <button type="button" onClick={() => { setEditAdminId(null); setNewUsername(""); setNewPassword(""); setNewBidangId(""); }} className="bg-gray-200 text-gray-700 px-6 py-2 rounded shadow hover:bg-gray-300 transition font-medium">Batal Edit</button>}
                </div>
              </form>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-800 text-lg mb-4">Daftar Akun Pengguna</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1e3a8a] text-white">
                      <th className="border p-3">ID User</th><th className="border p-3">Username</th><th className="border p-3">Password</th><th className="border p-3">Bidang</th><th className="border p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminList.map((adm) => (
                      <tr key={adm.id} className="bg-[#fef3c7] hover:bg-yellow-100 transition">
                        <td className="border p-3">{adm.id}</td>
                        <td className="border p-3 font-semibold text-[#1e3a8a]">{adm.username}</td>
                        <td className="border p-3">{adm.password}</td>
                        <td className="border p-3">{getNamaBidang(adm.bidang_id)}</td>
                        <td className="border p-3 text-center space-x-1">
                          <button onClick={() => handleEditAdmin(adm)} className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-xs font-medium">Edit</button>
                          <button onClick={() => handleHapusAdmin(adm.id)} className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-xs font-medium">Hapus</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- KONTEN: LOG AKTIVITAS --- */}
        {activeTab === "log" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="font-bold text-gray-800 mb-6">Log Aktivitas Sistem</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-gray-100 text-gray-700">
                  <tr><th className="border p-3">Waktu</th><th className="border p-3">Pengguna</th><th className="border p-3">Aksi</th><th className="border p-3">Detail</th></tr>
                </thead>
                <tbody>
                  {logList.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="border p-3 text-gray-500 whitespace-nowrap">{log.waktu}</td>
                      <td className="border p-3 font-medium text-[#1e3a8a]">{log.user}</td>
                      <td className="border p-3"><span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">{log.aksi}</span></td>
                      <td className="border p-3 text-gray-700">{log.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* ================= MODAL TAMBAH/EDIT DATA (DROPDOWN BERTINGKAT) ================= */}
      {modalTipe && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-[#1e3a8a] capitalize">{editMasterId ? `Edit ${modalTipe}` : `Tambah ${modalTipe}`}</h3>
              <button onClick={() => setModalTipe(null)} className="text-2xl text-gray-400 hover:text-red-500">&times;</button>
            </div>
            
            <form onSubmit={handleSimpanCepat} className="space-y-4 text-sm">
              
              {/* 1. DROPDOWN BIDANG (HANYA JIKA BUKAN EDIT) */}
              {modalTipe === "program" && !editMasterId && (
                <div>
                  <label className="block text-gray-700 mb-1 font-semibold">Pilih Bidang Penanggung Jawab</label>
                  <select 
                    value={formData.bidang_id} 
                    onChange={(e) => setFormData({...formData, bidang_id: e.target.value})} 
                    className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  >
                    {DAFTAR_BIDANG.map((b) => (
                      <option key={b.id} value={b.id}>{b.nama}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* 2. DROPDOWN PROGRAM (HANYA JIKA KEGIATAN BARU) */}
              {modalTipe === "kegiatan" && !editMasterId && (
                <div>
                  <label className="block text-gray-700 mb-1 font-semibold">Pilih Program Induk</label>
                  <select 
                    value={formData.program_id} 
                    onChange={(e) => setFormData({...formData, program_id: e.target.value})} 
                    className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  >
                    <option value="">-- Pilih Program --</option>
                    {dataList.filter(d => d.tipe === "program").map(p => (
                      <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* 3. DROPDOWN KEGIATAN (HANYA JIKA SUBKEGIATAN BARU) */}
              {modalTipe === "subkegiatan" && !editMasterId && (
                <div>
                  <label className="block text-gray-700 mb-1 font-semibold">Pilih Kegiatan Induk</label>
                  <select 
                    value={formData.kegiatan_id} 
                    onChange={(e) => setFormData({...formData, kegiatan_id: e.target.value})} 
                    className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    required
                  >
                    <option value="">-- Pilih Kegiatan --</option>
                    {dataList.filter(d => d.tipe === "kegiatan").map(k => (
                      <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* INPUT MANUAL KODE & NAMA (JIKA BUKAN EDIT) */}
              {!editMasterId && (
                <>
                  <div>
                    <label className="block text-gray-700 mb-1">Kode {modalTipe}</label>
                    <input type="text" value={formData.kode} onChange={e => setFormData({...formData, kode: e.target.value})} className="w-full border rounded p-2" required />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-1">Nama {modalTipe}</label>
                    <input type="text" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} className="w-full border rounded p-2" required />
                  </div>
                </>
              )}

              {/* INPUT INDIKATOR */}
              <div>
                <label className="block text-gray-700 mb-1 font-semibold text-blue-800">
                  Indikator / Tolok Ukur Kinerja {modalTipe}
                </label>
                <input 
                  type="text" 
                  value={formData.indikator} 
                  onChange={e => setFormData({...formData, indikator: e.target.value})} 
                  className="w-full border border-blue-300 rounded p-2 bg-blue-50" 
                  placeholder="Contoh: Persentase capaian kinerja..." 
                  required 
                />
              </div>

              {/* INPUT TARGET VOLUME, SATUAN, ANGGARAN */}
              {modalTipe === "subkegiatan" && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-gray-700 mb-1">Target Vol</label>
                    <input type="number" value={formData.targetVol} onChange={e => setFormData({...formData, targetVol: e.target.value})} className="w-full border rounded p-2" required />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-1">Satuan</label>
                    <input type="text" value={formData.satuan} onChange={e => setFormData({...formData, satuan: e.target.value})} className="w-full border rounded p-2" required />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-gray-700 mb-1">Pagu Anggaran (Rp)</label>
                <input type="number" value={formData.targetAnggaran} onChange={e => setFormData({...formData, targetAnggaran: e.target.value})} className="w-full border rounded p-2" required />
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button type="button" onClick={() => setModalTipe(null)} className="px-4 py-2 bg-gray-200 rounded">Batal</button>
                <button type="submit" className="px-4 py-2 bg-[#1e3a8a] text-white rounded">{editMasterId ? "Simpan Perubahan" : "Simpan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}