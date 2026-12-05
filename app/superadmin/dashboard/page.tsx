"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  MasterData, 
  RealisasiItem, 
  AdminAccount, 
  ActivityLog
} from "@/types/lkk";
import { DAFTAR_BIDANG, BULAN_LIST } from "@/lib/constants";

// Catatan evaluasi tiap bidang disimpan per bulan
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

import SuperAdminSidebar from "@/components/superadmin/SuperAdminSidebar";
import SuperAdminHeader from "@/components/superadmin/SuperAdminHeader";
import BerandaTab from "@/components/superadmin/tabs/BerandaTab";
import MasterDataTab from "@/components/superadmin/tabs/MasterDataTab";
import KunciPeriodeTab from "@/components/superadmin/tabs/KunciPeriodeTab";
import LaporanTab from "@/components/superadmin/tabs/LaporanTab";
import ManajemenAkunTab from "@/components/superadmin/tabs/ManajemenAkunTab";
import LogAktivitasTab from "@/components/superadmin/tabs/LogAktivitasTab";
import type { AkunAdmin, FormAkun } from "@/components/superadmin/tabs/ManajemenAkunTab";
import type { TambahPayload, EditPayload } from "@/components/superadmin/modals/MasterDataModal";

// Anggaran kegiatan = jumlah sub kegiatannya, anggaran program = jumlah kegiatannya.
// Dipanggil setiap kali data Master Data berubah supaya angkanya selalu cocok.
const hitungUlangTotal = (list: MasterData[]): MasterData[] => {
  const totalKegiatan: Record<string, { target: number; realisasi: number }> = {};
  list
    .filter(d => d.tipe === "subkegiatan" && d.parent_id)
    .forEach(s => {
      const id = s.parent_id as string;
      const t = totalKegiatan[id] ?? { target: 0, realisasi: 0 };
      t.target += Number(s.targetAnggaran || 0);
      t.realisasi += Number(s.realisasiAnggaran || 0);
      totalKegiatan[id] = t;
    });

  const totalProgram: Record<string, { target: number; realisasi: number }> = {};
  list
    .filter(d => d.tipe === "kegiatan" && d.parent_id)
    .forEach(k => {
      const dariSub = totalKegiatan[k.id] ?? { target: 0, realisasi: 0 };
      const id = k.parent_id as string;
      const t = totalProgram[id] ?? { target: 0, realisasi: 0 };
      t.target += dariSub.target;
      t.realisasi += dariSub.realisasi;
      totalProgram[id] = t;
    });

  return list.map(d => {
    if (d.tipe === "kegiatan") {
      const t = totalKegiatan[d.id] ?? { target: 0, realisasi: 0 };
      return { ...d, targetAnggaran: String(t.target), realisasiAnggaran: String(t.realisasi) };
    }
    if (d.tipe === "program") {
      const t = totalProgram[d.id] ?? { target: 0, realisasi: 0 };
      return { ...d, targetAnggaran: String(t.target), realisasiAnggaran: String(t.realisasi) };
    }
    return d;
  });
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  
  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");

  // State Data Utama
  const [dataList, setDataList] = useState<MasterData[]>([]);
  const [logList, setLogList] = useState<ActivityLog[]>([]);
  const [riwayatRealisasi, setRiwayatRealisasi] = useState<RealisasiItem[]>([]);
  const [catatanPerBidang, setCatatanPerBidang] = useState<Record<string, CatatanBulananMap>>({});
  const [adminList, setAdminList] = useState<AkunAdmin[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  
  // State Filter
  const [filterBidang, setFilterBidang] = useState("");
  const [filterBulan, setFilterBulan] = useState("Semua"); 
  const [selectedTahun, setSelectedTahun] = useState("2026");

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

  // Filter Realisasi by Bulan
  const getRealisasiByPeriode = (targetId: string) => {
    if (filterBulan === "Semua") {
      return riwayatRealisasi.filter(r => r.target_id === targetId);
    }
    return riwayatRealisasi.filter(r => r.target_id === targetId && r.bulan === filterBulan);
  };

  // ============================================================
  // MASTER DATA
  // ============================================================
  const simpanMaster = (list: MasterData[]) => {
    setDataList(list);
    localStorage.setItem("master_program", JSON.stringify(list));
  };

  // Mengisi data contoh saat Master Data masih kosong
  const handleIsiDataAwal = (data: MasterData[]) => {
    simpanMaster(data);
  };

  // Tambah program / kegiatan / sub kegiatan dari popup "Tambah program & indikator"
  const handleTambah = (p: TambahPayload) => {
    const stempel = Date.now();
    const baru: MasterData[] = [];
    const ditambahkan: string[] = [];

    let programId = p.programId;
    if (!programId && p.programBaru) {
      programId = `P-${stempel}`;
      baru.push({
        id: programId,
        parent_id: null,
        bidang_id: p.bidang_id,
        urusan_id: p.urusan_id,
        tipe: "program",
        kode: p.programBaru.kode,
        nama: p.programBaru.nama,
        indikator: p.programBaru.indikator,
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
        isLocked: true,
      });
      ditambahkan.push("program");
    }

    let kegiatanId = p.kegiatanId;
    if (!kegiatanId && p.kegiatanBaru && programId) {
      kegiatanId = `K-${stempel}`;
      baru.push({
        id: kegiatanId,
        parent_id: programId,
        bidang_id: p.bidang_id,
        tipe: "kegiatan",
        kode: p.kegiatanBaru.kode,
        nama: p.kegiatanBaru.nama,
        indikator: p.kegiatanBaru.indikator,
        targetVolume: "0",
        satuan: "-",
        targetAnggaran: "0",
        realisasiAnggaran: "0",
        isLocked: true,
      });
      ditambahkan.push("kegiatan");
    }

    if (p.subBaru && kegiatanId) {
      baru.push({
        id: `S-${stempel}`,
        parent_id: kegiatanId,
        bidang_id: p.bidang_id,
        tipe: "subkegiatan",
        kode: p.subBaru.kode,
        nama: p.subBaru.nama,
        indikator: p.subBaru.indikator,
        targetVolume: p.subBaru.targetVolume,
        satuan: p.subBaru.satuan,
        targetAnggaran: p.subBaru.targetAnggaran,
        realisasiAnggaran: "0",
        isLocked: true,
      });
      ditambahkan.push("sub kegiatan");
    }

    if (baru.length === 0) return;

    simpanMaster(hitungUlangTotal([...dataList, ...baru]));
    alert(`Berhasil menambahkan ${ditambahkan.join(", ")}!`);
  };

  // Edit satu item (kode, nama, indikator, dan target untuk sub kegiatan)
  const handleEdit = (id: string, payload: EditPayload) => {
    const diperbarui = dataList.map(item =>
      item.id !== id
        ? item
        : {
            ...item,
            kode: payload.kode,
            nama: payload.nama,
            indikator: payload.indikator,
            ...(item.tipe === "subkegiatan"
              ? {
                  targetVolume: payload.targetVolume ?? item.targetVolume,
                  satuan: payload.satuan ?? item.satuan,
                  targetAnggaran: payload.targetAnggaran ?? item.targetAnggaran,
                }
              : {}),
          }
    );
    simpanMaster(hitungUlangTotal(diperbarui));
    alert("Data berhasil diperbarui!");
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
      
      simpanMaster(hitungUlangTotal(updatedList));
    }
  };

  // Manajemen Akun Admin
  const handleSimpanAkun = (form: FormAkun, editId: string | null) => {
    let updatedAdmins: AkunAdmin[];

    if (editId) {
      updatedAdmins = adminList.map(adm =>
        adm.id !== editId
          ? adm
          : {
              ...adm,
              nama: form.nama,
              nip: form.nip,
              email: form.email,
              username: form.email, 
              bidang_id: form.bidang_id,
              ...(form.passwordSementara
                ? { password: form.passwordSementara, wajibGantiPassword: true }
                : {}),
            }
      );
      alert("Akun berhasil diperbarui!");
    } else {
      const akunBaru: AkunAdmin = {
        id: `USR-${Date.now()}`,
        username: form.email, 
        password: form.passwordSementara,
        bidang_id: form.bidang_id,
        nama: form.nama,
        nip: form.nip,
        email: form.email,
        role: "Admin Bidang",
        wajibGantiPassword: true,
        isActive: true, // Default aktif
      };
      updatedAdmins = [...adminList, akunBaru];
      alert(`Akun berhasil ditambahkan! Berikan email dan password sementara kepada ${form.nama}.`);
    }

    setAdminList(updatedAdmins);
    localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
  };

  // Toggle Status Aktif/Nonaktif
  const handleToggleStatus = (adm: AkunAdmin) => {
    const isCurrentlyActive = adm.isActive !== false;
    if (confirm(`Yakin ingin ${isCurrentlyActive ? 'menonaktifkan' : 'mengaktifkan'} akun ${adm.nama || adm.username}?`)) {
      const updatedAdmins = adminList.map(a => 
        a.id === adm.id ? { ...a, isActive: !isCurrentlyActive } : a
      );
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
            riwayatRealisasi={riwayatRealisasi}
            onTambah={handleTambah}
            onEdit={handleEdit}
            onHapus={handleHapus}
            onIsiDataAwal={handleIsiDataAwal}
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
            filterBulan={filterBulan} 
            setFilterBulan={setFilterBulan} 
            getRealisasiByPeriode={getRealisasiByPeriode}
          />
        )}

        {activeTab === "manajemen" && (
          <ManajemenAkunTab 
            adminList={adminList}
            onSimpanAkun={handleSimpanAkun}
            onToggleStatus={handleToggleStatus}
            getNamaBidang={getNamaBidang}
          />
        )}

        {activeTab === "log" && (
          <LogAktivitasTab logList={logList} />
        )}
      </main>
    </div>
  );
}
