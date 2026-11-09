"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";

const DAFTAR_BIDANG = [
  { id: "BID001", nama: "Sekretariat" },
  { id: "BID002", nama: "Mutasi & Penghargaan" },
  { id: "BID003", nama: "PPI" },
  { id: "BID004", nama: "PKAP" },
  { id: "BID005", nama: "PKA" },
];

type MasterData = {
  id: string;
  bidang_id: string;
  kode_rekening: string;
  kode_program: string;
  nama_program: string;
  kode_kegiatan: string;
  nama_kegiatan: string;
  kode_subkegiatan: string;
  nama_subkegiatan: string;
  indikator: string;
  targetAnggaran: string;
  targetVolume: string;
  satuan: string;
  realisasiAnggaran: string;
  isLocked: boolean;
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  
  // State Navigasi Sidebar
  const [activeTab, setActiveTab] = useState("beranda");

  // State Form Master
  const [bidangId, setBidangId] = useState("");
  const [kodeRekening, setKodeRekening] = useState("");
  const [kodeProgram, setKodeProgram] = useState("");
  const [namaProgram, setNamaProgram] = useState("");
  const [kodeKegiatan, setKodeKegiatan] = useState("");
  const [namaKegiatan, setNamaKegiatan] = useState("");
  const [kodeSubkegiatan, setKodeSubkegiatan] = useState("");
  const [namaSubkegiatan, setNamaSubkegiatan] = useState("");
  const [indikator, setIndikator] = useState("");
  const [targetVolume, setTargetVolume] = useState("");
  const [targetAnggaran, setTargetAnggaran] = useState("");
  const [satuan, setSatuan] = useState("");

  const [dataList, setDataList] = useState<MasterData[]>([]);
  const [logList, setLogList] = useState<any[]>([]);
  const [riwayatRealisasi, setRiwayatRealisasi] = useState<any[]>([]);
  const [filterBidang, setFilterBidang] = useState("");
  
  // State Manajemen Admin
  const [adminList, setAdminList] = useState<any[]>([]);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newBidangId, setNewBidangId] = useState("");
  const [editAdminId, setEditAdminId] = useState<string | null>(null);

  // State untuk Edit Cepat Realisasi Anggaran di Tabel
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineAnggaran, setInlineAnggaran] = useState("");

  useEffect(() => {
    const savedData = localStorage.getItem("master_program");
    if (savedData) setDataList(JSON.parse(savedData));

    const savedLogs = localStorage.getItem("log_aktivitas");
    if (savedLogs) setLogList(JSON.parse(savedLogs));

    // Ambil realisasi dari semua bidang
    const allRealisasi: any[] = [];
    for (let i = 1; i <= 5; i++) {
      const savedR = localStorage.getItem(`realisasi_bidang${i}`);
      if (savedR) {
        allRealisasi.push(...JSON.parse(savedR));
      }
    }
    setRiwayatRealisasi(allRealisasi);
    
    // Ambil data admin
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
  }, [activeTab]);

  const getNamaBidang = (id: string) => DAFTAR_BIDANG.find(b => b.id === id)?.nama || id;

  // === FITUR DOWNLOAD EXCEL ===
  const handleDownloadExcel = () => {
    const headerLaporan = [
      ["LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH"],
      ["KODE BIDANG URUSAN", ": 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"],
      ["UNIT ORGANISASI", ": BKPSDM KABUPATEN BULELENG"],
      ["TAHUN ANGGARAN", ": 2026"],
      [],
      ["KODE PROGRAM, KEGIATAN & SUB KEGIATAN", "NAMA PROGRAM, KEGIATAN & SUB KEGIATAN", "INDIKATOR / TOLOK UKUR KINERJA", "TARGET ANGGARAN (Rp)", "TARGET VOLUME", "SATUAN", "REALISASI ANGGARAN (Rp)", "REALISASI VOLUME", "CAPAIAN KEUANGAN (%)", "CAPAIAN OUTPUT (%)", "PENJELASAN REALISASI KEUANGAN", "PENJELASAN REALISASI FISIK"]
    ];

    const rows = dataList.map(item => {
      const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === item.id);
      const totalRealisasiVolume = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
      const aggRealisasi = Number(item.realisasiAnggaran || 0);
      
      const persenKeuangan = item.targetAnggaran !== "0" ? ((aggRealisasi / Number(item.targetAnggaran)) * 100).toFixed(2) : "0.00";
      const persenOutput = item.targetVolume !== "0" ? ((totalRealisasiVolume / Number(item.targetVolume)) * 100).toFixed(2) : "0.00";

      return [
        `${item.kode_program || ""} ${item.kode_kegiatan || ""} ${item.kode_subkegiatan || ""}`.trim(),
        `${item.nama_program || ""} ${item.nama_kegiatan || ""} ${item.nama_subkegiatan || ""}`.trim(),
        item.indikator,
        Number(item.targetAnggaran),
        Number(item.targetVolume),
        item.satuan,
        aggRealisasi,
        totalRealisasiVolume,
        persenKeuangan,
        persenOutput,
        realisasiTerkait[0]?.penjelasanKeuangan || "-",
        realisasiTerkait[0]?.penjelasanFisik || "-"
      ];
    });

    const excelData = [...headerLaporan, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan LKK");

    worksheet["!cols"] = [
      { wch: 20 }, { wch: 30 }, { wch: 40 }, { wch: 15 }, { wch: 10 }, 
      { wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, 
      { wch: 25 }, { wch: 25 }
    ];

    XLSX.writeFile(workbook, `Laporan_LKK_BKPSDM_2026.xlsx`);
  };

  // === FITUR DOWNLOAD PDF ===
  const handleDownloadPDF = () => {
    window.print();
  };

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidangId || !kodeProgram || !namaProgram || !indikator) return alert("Lengkapi data minimal: Bidang, Kode Program, Nama Program, dan Indikator!");

    const newData: MasterData = {
      id: Date.now().toString(), 
      bidang_id: bidangId, 
      kode_rekening: kodeRekening,
      kode_program: kodeProgram, 
      nama_program: namaProgram,
      kode_kegiatan: kodeKegiatan, 
      nama_kegiatan: namaKegiatan, 
      kode_subkegiatan: kodeSubkegiatan, 
      nama_subkegiatan: namaSubkegiatan,
      indikator, 
      targetAnggaran: targetAnggaran || "0", 
      targetVolume: targetVolume || "0", 
      satuan: satuan || "-", 
      realisasiAnggaran: "0", 
      isLocked: false,
    };

    const updatedList = [...dataList, newData];
    setDataList(updatedList);
    localStorage.setItem("master_program", JSON.stringify(updatedList));

    setKodeRekening(""); setKodeProgram(""); setNamaProgram(""); setKodeKegiatan(""); setNamaKegiatan(""); 
    setKodeSubkegiatan(""); setNamaSubkegiatan(""); setIndikator(""); 
    setTargetAnggaran(""); setTargetVolume(""); setSatuan("");
    alert("Data berhasil disimpan!");
  };

  const toggleLock = (id: string) => {
    const updatedList = dataList.map(item => item.id === id ? { ...item, isLocked: !item.isLocked } : item);
    setDataList(updatedList);
    localStorage.setItem("master_program", JSON.stringify(updatedList));
  };

  const handleHapus = (id: string) => {
    if (confirm("Yakin ingin menghapus data ini?")) {
      const updatedList = dataList.filter((item) => item.id !== id);
      setDataList(updatedList);
      localStorage.setItem("master_program", JSON.stringify(updatedList));
    }
  };

  // === SIMPAN INLINE REALISASI ANGGARAN ===
  const handleSimpanInline = (id: string) => {
    const updatedList = dataList.map(item => 
      item.id === id 
        ? { ...item, realisasiAnggaran: inlineAnggaran || "0" } 
        : item
    );
    setDataList(updatedList);
    localStorage.setItem("master_program", JSON.stringify(updatedList));
    setInlineEditId(null);
    setInlineAnggaran("");
  };

  // === MANAJEMEN ADMIN ===
  const handleSimpanAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword || !newBidangId) return alert("Lengkapi semua data!");

    let updatedAdmins;
    if (editAdminId) {
      updatedAdmins = adminList.map(adm => 
        adm.id === editAdminId ? { ...adm, username: newUsername, password: newPassword, bidang_id: newBidangId } : adm
      );
      setEditAdminId(null);
      alert("Admin berhasil diperbarui!");
    } else {
      if (adminList.some(a => a.username === newUsername)) return alert("Username sudah dipakai!");
      const newAdmin = { id: `USR-${Date.now()}`, username: newUsername, password: newPassword, bidang_id: newBidangId };
      updatedAdmins = [...adminList, newAdmin];
      alert("Admin baru berhasil ditambahkan!");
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
    if (confirm("Yakin ingin menghapus admin ini?")) {
      const updatedAdmins = adminList.filter(a => a.id !== id);
      setAdminList(updatedAdmins);
      localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    }
  };

  const filteredData = filterBidang ? dataList.filter(item => item.bidang_id === filterBidang) : dataList;

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      
      {/* ================= SIDEBAR ================= */}
      <aside className="w-64 bg-[#1e3a8a] text-white flex flex-col shadow-lg fixed h-full z-10 print:hidden">
        <div className="p-6 border-b border-blue-800">
          <h1 className="text-xl font-bold leading-tight">LKK BKPSDM</h1>
          <p className="text-xs text-blue-300">Kabupaten Buleleng</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-4">
          <button onClick={() => setActiveTab("beranda")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "beranda" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>🏠 Beranda</button>
          <button onClick={() => setActiveTab("input")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "input" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📝 Input Data Master</button>
          <button onClick={() => setActiveTab("download")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "download" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📥 Download Laporan</button>
          <button onClick={() => setActiveTab("review")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "review" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>🖨️ Review & Cetak PDF</button>
          <button onClick={() => setActiveTab("log")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "log" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>📋 Log Aktivitas</button>
          <button onClick={() => setActiveTab("manajemen")} className={`w-full text-left px-4 py-3 rounded-lg transition font-medium flex items-center gap-3 ${activeTab === "manajemen" ? "bg-blue-800 text-white shadow-inner" : "text-blue-200 hover:bg-blue-800/50"}`}>👥 Manajemen Admin</button>
        </nav>

        <div className="p-4 border-t border-blue-800">
          <button onClick={() => router.push("/")} className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded transition">Keluar</button>
        </div>
      </aside>

      {/* ================= KONTEN UTAMA ================= */}
      <main className="flex-1 ml-64 p-8 print:ml-0 print:p-0">
        <div className="flex justify-between items-center mb-6 border-b pb-4 print:hidden">
          <h2 className="text-2xl font-bold text-gray-800 capitalize">
            {activeTab === "beranda" ? "Beranda" : 
             activeTab === "input" ? "Input Data Master" : 
             activeTab === "download" ? "Download Laporan" : 
             activeTab === "review" ? "Review & Cetak PDF" : 
             activeTab === "log" ? "Log Aktivitas" : 
             activeTab === "manajemen" ? "Manajemen Admin Bidang" : "Beranda"}
          </h2>
          <span className="text-sm text-gray-500">Tahun Anggaran 2026</span>
        </div>

        {/* --- KONTEN: BERANDA --- */}
        {activeTab === "beranda" && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Total Target Program</h3>
                <p className="text-3xl font-bold text-[#1e3a8a] mt-2">{dataList.length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Target Terkunci</h3>
                <p className="text-3xl font-bold text-red-600 mt-2">{dataList.filter(d => d.isLocked).length}</p>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-gray-500 text-sm font-medium">Target Terbuka</h3>
                <p className="text-3xl font-bold text-green-600 mt-2">{dataList.filter(d => !d.isLocked).length}</p>
              </div>
            </div>

            {DAFTAR_BIDANG.map((bidang) => {
              const targetBidangIni = dataList.filter(d => d.bidang_id === bidang.id && d.isLocked);
              if (targetBidangIni.length === 0) return null;

              let totalTargetVolBidang = 0, totalRealisasiVolBidang = 0;
              let totalTargetAnggaranBidang = 0, totalRealisasiAnggaranBidang = 0;

              targetBidangIni.forEach(t => {
                totalTargetVolBidang += Number(t.targetVolume);
                totalTargetAnggaranBidang += Number(t.targetAnggaran);
                totalRealisasiAnggaranBidang += Number(t.realisasiAnggaran || 0);
                const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === t.id);
                realisasiTerkait.forEach(r => { totalRealisasiVolBidang += Number(r.volume); });
              });

              const persenKeuBidang = totalTargetAnggaranBidang > 0 ? ((totalRealisasiAnggaranBidang / totalTargetAnggaranBidang) * 100).toFixed(2) : "0.00";
              const persenOutputBidang = totalTargetVolBidang > 0 ? ((totalRealisasiVolBidang / totalTargetVolBidang) * 100).toFixed(2) : "0.00";
              const rataRataBidang = ((Number(persenKeuBidang) + Number(persenOutputBidang)) / 2).toFixed(2);

              return (
                <div key={bidang.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="font-bold text-lg text-[#1e3a8a] mb-4 uppercase">{bidang.id} - {bidang.nama}</h3>
                  <div className="overflow-x-auto border border-black">
                    <table className="w-full text-[10px] text-center border-collapse border border-black">
                      <thead className="bg-[#fcd5b4] text-black">
                        <tr>
                          <th rowSpan={3} className="border border-black p-1 align-middle w-8">No</th>
                          <th rowSpan={3} className="border border-black p-1 align-middle w-32">Kode Rekening</th>
                          <th rowSpan={3} className="border border-black p-1 align-middle w-48 text-left">Sub Kegiatan</th>
                          <th rowSpan={3} className="border border-black p-1 align-middle min-w-[150px] text-left">Indikator/Tolok Ukur Kinerja</th>
                          <th colSpan={2} className="border border-black p-1">Target Kinerja</th>
                          <th colSpan={2} className="border border-black p-1">Realisasi Kinerja</th>
                          <th rowSpan={3} className="border border-black p-1 align-middle w-10">Satuan</th>
                          <th colSpan={2} className="border border-black p-1">Capaian Kinerja (%)</th>
                          <th rowSpan={3} className="border border-black p-1 align-middle w-16">Keterangan/Rata-rata</th>
                        </tr>
                        <tr>
                          <th rowSpan={2} className="border border-black p-1 w-20">Anggaran (Rp)</th>
                          <th rowSpan={2} className="border border-black p-1 w-10">Volume</th>
                          <th rowSpan={2} className="border border-black p-1 w-20">Anggaran (Rp)</th>
                          <th rowSpan={2} className="border border-black p-1 w-10">Volume</th>
                          <th rowSpan={2} className="border border-black p-1 w-16">Keuangan</th>
                          <th rowSpan={2} className="border border-black p-1 w-16">Output</th>
                        </tr>
                      </thead>
                      <tbody>
                        {targetBidangIni.map((target, index) => {
                          const realisasiTerkait = riwayatRealisasi.filter(r => r.target_id === target.id);
                          let totalRealisasiVolBaris = 0;
                          realisasiTerkait.forEach(r => totalRealisasiVolBaris += Number(r.volume));

                          const aggTarget = Number(target.targetAnggaran);
                          const aggRealisasi = Number(target.realisasiAnggaran || 0);
                          const volTarget = Number(target.targetVolume);

                          const persenKeuBaris = aggTarget > 0 ? ((aggRealisasi / aggTarget) * 100).toFixed(2) : "0.00";
                          const persenOutputBaris = volTarget > 0 ? ((totalRealisasiVolBaris / volTarget) * 100).toFixed(2) : "0.00";
                          const rataRataBaris = ((Number(persenKeuBaris) + Number(persenOutputBaris)) / 2).toFixed(2);

                          return (
                            <tr key={target.id} className="hover:bg-gray-50 bg-white">
                              <td className="border border-black p-1">{index + 1}</td>
                              <td className="border border-black p-1">{target.kode_rekening || "-"}</td>
                              <td className="border border-black p-1 text-left">{target.nama_subkegiatan || target.nama_program}</td>
                              <td className="border border-black p-1 text-left">{target.indikator}</td>
                              <td className="border border-black p-1 text-right">Rp {aggTarget.toLocaleString('id-ID')}</td>
                              <td className="border border-black p-1">{volTarget}</td>
                              <td className="border border-black p-1 text-right">Rp {aggRealisasi.toLocaleString('id-ID')}</td>
                              <td className="border border-black p-1">{totalRealisasiVolBaris}</td>
                              <td className="border border-black p-1">{target.satuan}</td>
                              <td className="border border-black p-1 font-bold">{persenKeuBaris}%</td>
                              <td className="border border-black p-1 font-bold">{persenOutputBaris}%</td>
                              <td className="border border-black p-1 font-bold">{rataRataBaris}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#fce4d6] font-bold">
                          <td colSpan={4} className="border border-black p-2 text-center">JUMLAH TOTAL {bidang.nama.toUpperCase()}</td>
                          <td className="border border-black p-2 text-right">Rp {totalTargetAnggaranBidang.toLocaleString('id-ID')}</td>
                          <td className="border border-black p-2">{totalTargetVolBidang}</td>
                          <td className="border border-black p-2 text-right">Rp {totalRealisasiAnggaranBidang.toLocaleString('id-ID')}</td>
                          <td className="border border-black p-2">{totalRealisasiVolBidang}</td>
                          <td className="border border-black p-2"></td>
                          <td className="border border-black p-2">{persenKeuBidang}%</td>
                          <td className="border border-black p-2">{persenOutputBidang}%</td>
                          <td className="border border-black p-2">{rataRataBidang}%</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })}
            
            {dataList.filter(d => d.isLocked).length === 0 && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-6 rounded text-center">
                Belum ada target yang dikunci oleh Super Admin. Silakan input dan kunci target di menu <strong>Input Data Master</strong>.
              </div>
            )}
          </div>
        )}

        {/* --- KONTEN: INPUT DATA --- */}
        {activeTab === "input" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border-2 border-dashed border-gray-300 p-6">
              <h3 className="font-bold text-gray-800 mb-6 text-lg">Form Master Program, Kegiatan, Subkegiatan & Indikator</h3>
              
              <form onSubmit={handleSimpan} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-gray-700 mb-1 font-semibold">Bidang Penanggung Jawab</label>
                  <select value={bidangId} onChange={(e) => setBidangId(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Pilih Bidang</option>
                    {DAFTAR_BIDANG.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Tahun Anggaran</label>
                  <input type="text" defaultValue="2026" className="w-full border border-gray-300 rounded p-2 bg-gray-50 outline-none" readOnly />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-gray-700 mb-1">Kode Rekening</label>
                  <input type="text" value={kodeRekening} onChange={(e) => setKodeRekening(e.target.value)} placeholder="Contoh: 5.03.01.2.01.0001" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Kode Program</label>
                  <input type="text" value={kodeProgram} onChange={(e) => setKodeProgram(e.target.value)} placeholder="Contoh: 5.03" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Nama Program</label>
                  <input type="text" value={namaProgram} onChange={(e) => setNamaProgram(e.target.value)} placeholder="Program Penunjang Urusan..." className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Kode Kegiatan</label>
                  <input type="text" value={kodeKegiatan} onChange={(e) => setKodeKegiatan(e.target.value)} placeholder="Contoh: 5.03.01" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Nama Kegiatan</label>
                  <input type="text" value={namaKegiatan} onChange={(e) => setNamaKegiatan(e.target.value)} placeholder="Perencanaan, Penganggaran..." className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Kode Subkegiatan</label>
                  <input type="text" value={kodeSubkegiatan} onChange={(e) => setKodeSubkegiatan(e.target.value)} placeholder="Contoh: 5.03.01.2.01.0001" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Nama Subkegiatan</label>
                  <input type="text" value={namaSubkegiatan} onChange={(e) => setNamaSubkegiatan(e.target.value)} placeholder="Nama Subkegiatan" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-gray-700 mb-1">Indikator / Tolok Ukur Kinerja</label>
                  <input type="text" value={indikator} onChange={(e) => setIndikator(e.target.value)} placeholder="Nama Indikator Kinerja" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Target Volume</label>
                  <input type="number" value={targetVolume} onChange={(e) => setTargetVolume(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Satuan</label>
                  <input type="text" value={satuan} onChange={(e) => setSatuan(e.target.value)} placeholder="Dokumen, Laporan, Orang" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-gray-700 mb-1">Target Anggaran (Rp)</label>
                  <input type="number" value={targetAnggaran} onChange={(e) => setTargetAnggaran(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="col-span-1 md:col-span-2 mt-4 flex gap-3">
                  <button type="submit" className="bg-[#1e3a8a] text-white px-6 py-2 rounded shadow hover:bg-blue-900 transition font-medium">Simpan Master Data</button>
                  <button type="reset" className="bg-gray-200 text-gray-700 px-6 py-2 rounded shadow hover:bg-gray-300 transition font-medium">Batal</button>
                </div>
              </form>
            </div>

            {/* TABEL MASTER DATA DENGAN INLINE EDIT */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-800 text-lg">Tabel Master Data</h3>
                <select value={filterBidang} onChange={(e) => setFilterBidang(e.target.value)} className="border border-gray-300 rounded p-1.5 text-sm outline-none">
                  <option value="">Semua Bidang</option>
                  {DAFTAR_BIDANG.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1e3a8a] text-white">
                      <th className="border p-2">BIDANG</th>
                      <th className="border p-2">KODE REKENING</th>
                      <th className="border p-2">KODE & NAMA</th>
                      <th className="border p-2">INDIKATOR</th>
                      <th className="border p-2 text-right">TARGET ANGGARAN</th>
                      <th className="border p-2 text-right">REALISASI ANGGARAN</th>
                      <th className="border p-2 text-center">STATUS</th>
                      <th className="border p-2 text-center">AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.map((row) => (
                      <tr key={row.id} className="bg-[#fef3c7] hover:bg-yellow-100 transition align-top">
                        <td className="border p-2 font-semibold text-[#1e3a8a]">{getNamaBidang(row.bidang_id)}</td>
                        <td className="border p-2">{row.kode_rekening || "-"}</td>
                        <td className="border p-2">
                          <div className="font-medium">{row.kode_program} - {row.nama_program}</div>
                          {row.kode_kegiatan && <div className="pl-2 text-gray-600">{row.kode_kegiatan} - {row.nama_kegiatan}</div>}
                          {row.kode_subkegiatan && <div className="pl-4 text-gray-500 italic">{row.kode_subkegiatan} - {row.nama_subkegiatan}</div>}
                        </td>
                        <td className="border p-2">{row.indikator}</td>
                        <td className="border p-2 text-right">Rp {Number(row.targetAnggaran).toLocaleString('id-ID')} / {row.targetVolume} {row.satuan}</td>
                        
                        {/* KOLOM INLINE EDIT REALISASI */}
                        <td className="border p-2 text-right">
                          {inlineEditId === row.id ? (
                            <div className="flex items-center gap-1">
                              <input 
                                type="number" 
                                value={inlineAnggaran} 
                                onChange={(e) => setInlineAnggaran(e.target.value)} 
                                className="w-24 border border-blue-500 rounded p-1 text-xs text-right outline-none" 
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleSimpanInline(row.id)}
                              />
                              <button onClick={() => handleSimpanInline(row.id)} className="bg-green-600 text-white px-2 py-1 rounded text-[10px]">OK</button>
                              <button onClick={() => setInlineEditId(null)} className="bg-gray-400 text-white px-2 py-1 rounded text-[10px]">X</button>
                            </div>
                          ) : (
                            <div 
                              onClick={() => { setInlineEditId(row.id); setInlineAnggaran(row.realisasiAnggaran || ""); }}
                              className="cursor-pointer hover:bg-blue-100 p-1 rounded transition border border-transparent hover:border-blue-300"
                              title="Klik untuk edit realisasi anggaran"
                            >
                              Rp {Number(row.realisasiAnggaran || 0).toLocaleString('id-ID')}
                            </div>
                          )}
                        </td>

                        <td className="border p-2 text-center">
                          {row.isLocked ? <span className="bg-red-100 text-red-700 px-2 py-1 rounded font-bold">🔒 Terkunci</span> : <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-bold">✅ Terbuka</span>}
                        </td>
                        <td className="border p-2 text-center space-y-1">
                          <button onClick={() => toggleLock(row.id)} className={`block w-full px-3 py-1 rounded text-xs font-medium ${row.isLocked ? 'bg-yellow-500 text-white' : 'bg-blue-600 text-white'}`}>
                            {row.isLocked ? "Buka" : "Kunci"}
                          </button>
                          {!row.isLocked && <button onClick={() => handleHapus(row.id)} className="block w-full bg-red-600 text-white px-3 py-1 rounded text-xs">Hapus</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* --- KONTEN: DOWNLOAD LAPORAN --- */}
        {activeTab === "download" && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 text-center max-w-2xl mx-auto">
              <div className="text-6xl mb-4">📊</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Download Laporan LKK</h3>
              <p className="text-gray-600 mb-8">Unduh rekapitulasi data target dan realisasi (format Excel) yang siap diserahkan ke pimpinan.</p>
              <button onClick={handleDownloadExcel} className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-3 rounded-lg shadow-md transition flex items-center justify-center gap-3 w-full md:w-auto mx-auto text-lg">
                📥 Download File Excel (.xlsx)
              </button>
            </div>
          </div>
        )}

        {/* --- KONTEN: REVIEW & CETAK PDF --- */}
        {activeTab === "review" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:border-0 print:shadow-none print:p-0">
            <div className="flex justify-between items-center mb-6 print:hidden">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Pratinjau Dokumen Laporan</h3>
                <p className="text-sm text-gray-500">Pastikan data sudah benar sebelum mengunduh PDF.</p>
              </div>
              <button onClick={handleDownloadPDF} className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded shadow transition flex items-center gap-2">
                📄 Download PDF
              </button>
            </div>

            <div className="bg-gray-200 p-4 md:p-8 rounded border overflow-x-auto flex justify-center print:bg-white print:p-0 print:border-0">
              <div id="report-preview" className="bg-white shadow-xl p-4 min-w-[1000px] w-full max-w-6xl print:shadow-none print:min-w-full">
                <div className="text-center mb-4">
                  <h1 className="text-lg font-bold uppercase">LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH</h1>
                </div>

                <div className="flex justify-between text-[10px] mb-2">
                  <div className="space-y-1">
                    <p><strong>KODE BIDANG URUSAN</strong> : 5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN</p>
                    <p><strong>UNIT ORGANISASI</strong> : BKPSDM KABUPATEN BULELENG</p>
                    <p><strong>LAPORAN CAPAIAN BULAN</strong> : AGUSTUS</p>
                    <p><strong>RKA/DPA TAHUN ANGGARAN</strong> : 2026</p>
                  </div>
                  <div className="border border-black p-2 space-y-1 w-48 bg-gray-50">
                    <div className="flex justify-between"><span>JUMLAH PROGRAM</span><span>: {dataList.length}</span></div>
                    <div className="flex justify-between"><span>JUMLAH KEGIATAN</span><span>: {dataList.filter(d => d.kode_kegiatan).length}</span></div>
                    <div className="flex justify-between"><span>JUMLAH SUB KEGIATAN</span><span>: {dataList.filter(d => d.kode_subkegiatan).length}</span></div>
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
                        <th rowSpan={2} className="border border-black p-1 align-middle">KETERANGAN/RATA-RATA CAPAIAN KINERJA (%)</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">Penjelasan Realisasi Keuangan</th>
                        <th rowSpan={2} className="border border-black p-1 align-middle">Penjelasan Realisasi Fisik</th>
                      </tr>
                      <tr className="bg-[#b4c6e7]">
                        <th className="border border-black p-1">ANGGARAN (Rp)</th>
                        <th className="border border-black p-1">KOEFISIEN / VOLUME</th>
                        <th className="border border-black p-1">ANGGARAN (Rp)</th>
                        <th className="border border-black p-1">KOEFISIEN / VOLUME</th>
                        <th className="border border-black p-1">ANGGARAN/ KEUANGAN</th>
                        <th className="border border-black p-1">OUTCOME/ OUTPUT</th>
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
                        <td className="border border-black p-0.5">(9) = (6)/(4)*100</td>
                        <td className="border border-black p-0.5">(10) = (7)/(5)*100</td>
                        <td className="border border-black p-0.5">(11)</td>
                        <td className="border border-black p-0.5">(12)</td>
                        <td className="border border-black p-0.5">(13)</td>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-[#fce4d6] font-bold">
                        <td className="border border-black p-1">5.03</td>
                        <td colSpan={12} className="border border-black p-1 text-left">KEPEGAWAIAN</td>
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
                              <div>{item.kode_program}</div>
                              {item.kode_kegiatan && <div className="pl-2">{item.kode_kegiatan}</div>}
                              {item.kode_subkegiatan && <div className="pl-4">{item.kode_subkegiatan}</div>}
                            </td>
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">
                              <div className="font-bold">{item.nama_program}</div>
                              {item.nama_kegiatan && <div className="pl-2">{item.nama_kegiatan}</div>}
                              {item.nama_subkegiatan && <div className="pl-4 italic">{item.nama_subkegiatan}</div>}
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
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">{realisasiTerkait[0]?.penjelasanKeuangan || "-"}</td>
                            <td className="border border-black p-1 text-left whitespace-pre-wrap">{realisasiTerkait[0]?.penjelasanFisik || "-"}</td>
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

        {/* --- KONTEN: MANAJEMEN ADMIN --- */}
        {activeTab === "manajemen" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="font-bold text-gray-800 mb-4 text-lg">Form Tambah / Edit Admin Bidang</h3>
              <form onSubmit={handleSimpanAdmin} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm items-end">
                <div>
                  <label className="block text-gray-700 mb-1">Username</label>
                  <input type="text" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="Contoh: admin_bidang3" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Password</label>
                  <input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Password" className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Bidang</label>
                  <select value={newBidangId} onChange={(e) => setNewBidangId(e.target.value)} className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-- Pilih Bidang --</option>
                    {DAFTAR_BIDANG.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
                  </select>
                </div>
                <div className="md:col-span-3 flex gap-3 mt-2">
                  <button type="submit" className="bg-[#1e3a8a] text-white px-6 py-2 rounded shadow hover:bg-blue-900 transition font-medium">
                    {editAdminId ? "Simpan Perubahan" : "Tambah Admin"}
                  </button>
                  {editAdminId && (
                    <button type="button" onClick={() => { setEditAdminId(null); setNewUsername(""); setNewPassword(""); setNewBidangId(""); }} className="bg-gray-200 text-gray-700 px-6 py-2 rounded shadow hover:bg-gray-300 transition font-medium">
                      Batal Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-800 text-lg mb-4">Daftar Admin Bidang</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#1e3a8a] text-white">
                      <th className="border p-3">ID User</th>
                      <th className="border p-3">Username</th>
                      <th className="border p-3">Password</th>
                      <th className="border p-3">Bidang yang Diampu</th>
                      <th className="border p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminList.length === 0 ? (
                      <tr><td colSpan={5} className="border p-4 text-center text-gray-500">Belum ada data admin.</td></tr>
                    ) : (
                      adminList.map((adm) => (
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
                      ))
                    )}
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
    </div>
  );
}