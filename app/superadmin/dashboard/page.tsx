"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  MasterData, 
  MasterDataTipe, 
  RealisasiItem, 
  AdminAccount, 
  ActivityLog,
  MasterFormData
} from "@/types/lkk";
import { DAFTAR_BIDANG, BULAN_LIST, TRIWULAN_MAP } from "@/lib/constants";
// Catatan evaluasi tiap bidang disimpan per bulan
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

import SuperAdminSidebar from "@/components/superadmin/SuperAdminSidebar";
import SuperAdminHeader from "@/components/superadmin/SuperAdminHeader";
import BerandaTab from "@/components/superadmin/tabs/BerandaTab";
import MasterDataTab from "@/components/superadmin/tabs/MasterDataTab";
import RekapitulasiTab from "@/components/superadmin/tabs/RekapitulasiTab";
import KunciPeriodeTab from "@/components/superadmin/tabs/KunciPeriodeTab";
import LaporanTab from "@/components/superadmin/tabs/LaporanTab";
import ManajemenAkunTab from "@/components/superadmin/tabs/ManajemenAkunTab";
import LogAktivitasTab from "@/components/superadmin/tabs/LogAktivitasTab";
import MasterDataModal from "@/components/superadmin/modals/MasterDataModal";

export default function SuperAdminDashboard() {
  const router = useRouter();
  
  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");

  // State Data Utama
  const [dataList, setDataList] = useState<MasterData[]>([]);
  const [logList, setLogList] = useState<ActivityLog[]>([]);
  const [riwayatRealisasi, setRiwayatRealisasi] = useState<RealisasiItem[]>([]);
  const [catatanPerBidang, setCatatanPerBidang] = useState<Record<string, CatatanBulananMap>>({});
  const [adminList, setAdminList] = useState<AdminAccount[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  
  // State Filter
  const [filterBidang, setFilterBidang] = useState("");
  const [filterTriwulan, setFilterTriwulan] = useState("Semua");
  const [selectedTahun, setSelectedTahun] = useState("2026");
  
  // State Manajemen Akun
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newBidangId, setNewBidangId] = useState("");
  const [editAdminId, setEditAdminId] = useState<string | null>(null);

  // State Modal Tambah/Edit Data
  const [modalTipe, setModalTipe] = useState<MasterDataTipe | null>(null);
  const [editMasterId, setEditMasterId] = useState<string | null>(null);
  
  // Form Data Master
  const [formData, setFormData] = useState<MasterFormData>({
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

  // Load Data
  useEffect(() => {
    const savedData = localStorage.getItem("master_program");
    if (savedData) setDataList(JSON.parse(savedData));

    const savedLogs = localStorage.getItem("log_aktivitas");
    if (savedLogs) setLogList(JSON.parse(savedLogs));

    const allRealisasi: RealisasiItem[] = [];
    const allCatatan: Record<string, CatatanBulananMap> = {};
    for (let i = 1; i <= 5; i++) {
      const savedR = localStorage.getItem(`realisasi_bidang${i}`);
      if (savedR) allRealisasi.push(...JSON.parse(savedR));

      // Catatan evaluasi bulanan tiap bidang (bidang ke-i = BID00i)
      const savedC = localStorage.getItem(`catatan_bulanan_bidang${i}`);
      if (savedC) allCatatan[`BID${String(i).padStart(3, "0")}`] = JSON.parse(savedC);
    }
    setRiwayatRealisasi(allRealisasi);
    setCatatanPerBidang(allCatatan);

    const savedAdmins = localStorage.getItem("admin_list");
    if (savedAdmins) {
      setAdminList(JSON.parse(savedAdmins));
    } else {
      const defaultAdmins: AdminAccount[] = [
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

  // Filter Realisasi by Periode (Triwulan)
  const getRealisasiByPeriode = (targetId: string) => {
    if (filterTriwulan === "Semua") {
      return riwayatRealisasi.filter(r => r.target_id === targetId);
    }
    const bulanTW = TRIWULAN_MAP[filterTriwulan] || [];
    return riwayatRealisasi.filter(r => r.target_id === targetId && bulanTW.includes(r.bulan));
  };

  // Modal Master Data Open / Edit Handlers
  const handleEditMaster = (item: MasterData) => {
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

  const handleTambahProgram = () => {
    setModalTipe("program");
    setEditMasterId(null);
    setFormData({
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
  };

  const handleTambahKegiatan = (program: MasterData) => {
    setModalTipe("kegiatan");
    setEditMasterId(null);
    setFormData({
      ...formData,
      bidang_id: program.bidang_id,
      program_id: program.id
    });
  };

  const handleTambahSubkegiatan = (programId: string, kegiatan: MasterData) => {
    setModalTipe("subkegiatan");
    setEditMasterId(null);
    setFormData({
      ...formData,
      bidang_id: kegiatan.bidang_id,
      program_id: programId,
      kegiatan_id: kegiatan.id
    });
  };

  // Simpan Master Data Cepat
  const handleSimpanCepat = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (modalTipe === "subkegiatan") {
      if (!formData.targetVol || !formData.satuan || !formData.targetAnggaran) {
        return alert("Target Volume, Satuan, dan Anggaran wajib diisi!");
      }
    }

    let parentId: string | null = null;
    let bidangId = formData.bidang_id;
    const kode = formData.kode;
    const nama = formData.nama;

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
          ? { 
              ...item, 
              indikator: formData.indikator, 
              targetVolume: formData.targetVol, 
              satuan: formData.satuan, 
              targetAnggaran: formData.targetAnggaran 
            } 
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
        tipe: modalTipe as MasterDataTipe,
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
    setFormData({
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
  };

  // Hapus Data (Cascading)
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

  // Manajemen Akun Admin
  const handleSimpanAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword || !newBidangId) return alert("Lengkapi semua data!");

    let updatedAdmins: AdminAccount[];
    if (editAdminId) {
      updatedAdmins = adminList.map(adm => 
        adm.id === editAdminId 
          ? { ...adm, username: newUsername, password: newPassword, bidang_id: newBidangId } 
          : adm
      );
      setEditAdminId(null);
      alert("Akun berhasil diperbarui!");
    } else {
      if (adminList.some(a => a.username === newUsername)) return alert("Username sudah dipakai!");
      const newAdmin: AdminAccount = {
        id: `USR-${Date.now()}`,
        username: newUsername,
        password: newPassword,
        bidang_id: newBidangId
      };
      updatedAdmins = [...adminList, newAdmin];
      alert("Akun baru berhasil ditambahkan!");
    }

    setAdminList(updatedAdmins);
    localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    setNewUsername(""); 
    setNewPassword(""); 
    setNewBidangId("");
  };

  const handleEditAdmin = (adm: AdminAccount) => {
    setEditAdminId(adm.id);
    setNewUsername(adm.username);
    setNewPassword(adm.password || "");
    setNewBidangId(adm.bidang_id);
  };

  const handleHapusAdmin = (id: string) => {
    if (confirm("Yakin ingin menghapus akun ini?")) {
      const updatedAdmins = adminList.filter(a => a.id !== id);
      setAdminList(updatedAdmins);
      localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    }
  };

  // Penguncian Periode
  const toggleLockPeriod = (bulan: string) => {
    const monthIndex = (BULAN_LIST as readonly string[]).indexOf(bulan) + 1;
    const periodKey = `${selectedTahun}-${monthIndex.toString().padStart(2, '0')}`;
    
    let updated: string[];
    const isCurrentlyLocked = lockedPeriods.includes(periodKey);
    if (isCurrentlyLocked) {
      updated = lockedPeriods.filter(p => p !== periodKey);
    } else {
      updated = [...lockedPeriods, periodKey];
    }
    setLockedPeriods(updated);
    localStorage.setItem("locked_periods", JSON.stringify(updated));
    
    const logBaru: ActivityLog = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString('id-ID'),
      user: "superadmin",
      aksi: "Ubah Kunci Periode",
      detail: `Periode ${periodKey} telah ${isCurrentlyLocked ? 'dibuka' : 'dikunci'}.`
    };
    const existingLogs: ActivityLog[] = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));
    setLogList([logBaru, ...existingLogs]);
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      {/* SIDEBAR */}
      <SuperAdminSidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={() => router.push("/")} 
      />

      {/* KONTEN UTAMA */}
      <main className="flex-1 ml-64 p-8 print:ml-0 print:p-0">
        <SuperAdminHeader activeTab={activeTab} tahunAnggaran={selectedTahun} />

        {activeTab === "beranda" && (
          <BerandaTab 
            dataList={dataList}
            riwayatRealisasi={riwayatRealisasi}
            catatanPerBidang={catatanPerBidang}
            filterBidang={filterBidang}
            setFilterBidang={setFilterBidang}
          />
        )}

        {activeTab === "input" && (
          <MasterDataTab 
            dataList={dataList}
            getNamaBidang={getNamaBidang}
            onTambahProgram={handleTambahProgram}
            onTambahKegiatan={handleTambahKegiatan}
            onTambahSubkegiatan={handleTambahSubkegiatan}
            onEdit={handleEditMaster}
            onHapus={handleHapus}
          />
        )}

        {activeTab === "rekap" && (
          <RekapitulasiTab 
            dataList={dataList}
            filterBidang={filterBidang}
            setFilterBidang={setFilterBidang}
            filterTriwulan={filterTriwulan}
            setFilterTriwulan={setFilterTriwulan}
            getRealisasiByPeriode={getRealisasiByPeriode}
          />
        )}

        {activeTab === "periode" && (
          <KunciPeriodeTab 
            selectedTahun={selectedTahun}
            setSelectedTahun={setSelectedTahun}
            lockedPeriods={lockedPeriods}
            toggleLockPeriod={toggleLockPeriod}
          />
        )}

        {activeTab === "laporan" && (
          <LaporanTab 
            dataList={dataList}
            filterTriwulan={filterTriwulan}
            setFilterTriwulan={setFilterTriwulan}
            getRealisasiByPeriode={getRealisasiByPeriode}
          />
        )}

        {activeTab === "manajemen" && (
          <ManajemenAkunTab 
            adminList={adminList}
            newUsername={newUsername}
            setNewUsername={setNewUsername}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            newBidangId={newBidangId}
            setNewBidangId={setNewBidangId}
            editAdminId={editAdminId}
            onBatalEdit={() => {
              setEditAdminId(null);
              setNewUsername("");
              setNewPassword("");
              setNewBidangId("");
            }}
            onSimpanAdmin={handleSimpanAdmin}
            onEditAdmin={handleEditAdmin}
            onHapusAdmin={handleHapusAdmin}
            getNamaBidang={getNamaBidang}
          />
        )}

        {activeTab === "log" && (
          <LogAktivitasTab logList={logList} />
        )}
      </main>

      {/* MODAL MASTER DATA */}
      <MasterDataModal 
        modalTipe={modalTipe}
        editMasterId={editMasterId}
        formData={formData}
        setFormData={setFormData}
        dataList={dataList}
        onClose={() => setModalTipe(null)}
        onSubmit={handleSimpanCepat}
      />
    </div>
  );
}