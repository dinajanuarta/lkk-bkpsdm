"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  MasterData, 
  RealisasiItem, 
  ActivityLog,
  CurrentUser
} from "@/types/lkk";
import { DAFTAR_BIDANG, BULAN_LIST } from "@/lib/constants";
import {
  clearCurrentUser,
  DEFAULT_ADMINS,
  getCurrentUser,
  resetSuperAdminPassword,
  saveUserProfile,
} from "@/lib/auth";
import { useToast } from "@/lib/useToast";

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
import ProfileView from "@/components/common/ProfileView";
import ConfirmModal from "@/components/common/ConfirmModal";
import ToastBanner from "@/components/common/ToastBanner";
import type { AkunAdmin, FormAkun } from "@/components/superadmin/tabs/ManajemenAkunTab";
import type { TambahPayload, EditPayload } from "@/components/superadmin/modals/MasterDataModal";

// Anggaran sub kegiatan (+ indikator tambahan), kegiatan = jumlah sub kegiatannya, program = jumlah kegiatannya.
const hitungUlangTotal = (list: MasterData[]): MasterData[] => {
  const totalIndikatorSub: Record<string, { target: number; realisasi: number }> = {};
  list
    .filter(d => d.tipe === "indikator" && d.parent_id)
    .forEach(ind => {
      const id = ind.parent_id as string;
      const t = totalIndikatorSub[id] ?? { target: 0, realisasi: 0 };
      t.target += Number(ind.targetAnggaran || 0);
      t.realisasi += Number(ind.realisasiAnggaran || 0);
      totalIndikatorSub[id] = t;
    });

  const totalKegiatan: Record<string, { target: number; realisasi: number }> = {};
  list
    .filter(d => d.tipe === "subkegiatan" && d.parent_id)
    .forEach(s => {
      const id = s.parent_id as string;
      const extra = totalIndikatorSub[s.id] ?? { target: 0, realisasi: 0 };
      const t = totalKegiatan[id] ?? { target: 0, realisasi: 0 };
      t.target += Number(s.targetAnggaran || 0) + extra.target;
      t.realisasi += Number(s.realisasiAnggaran || 0) + extra.realisasi;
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
  const { toasts, showToast, dismissToast } = useToast();

  // State User Login
  const [currentUser, setCurrentUserState] = useState<CurrentUser | null>(null);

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

  // State Popup Konfirmasi (Logout & Toggle Status Akun)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confirmToggleAkun, setConfirmToggleAkun] = useState<AkunAdmin | null>(null);

  // Load Data
  useEffect(() => {
    const user = getCurrentUser("Super Admin");
    setCurrentUserState(user);

    const savedData = localStorage.getItem("master_program");
    if (savedData) setDataList(JSON.parse(savedData));

    const savedLogs = localStorage.getItem("log_aktivitas");
    if (savedLogs) setLogList(JSON.parse(savedLogs));

    const allRealisasi: RealisasiItem[] = [];
    const allCatatan: Record<string, CatatanBulananMap> = {};
    for (let i = 1; i <= 5; i++) {
      // PERUBAHAN: Ambil data realisasi berdasarkan tahun yang dipilih
      const savedR = localStorage.getItem(`realisasi_bidang${i}_${selectedTahun}`);
      if (savedR) allRealisasi.push(...JSON.parse(savedR));

      // PERUBAHAN: Ambil data catatan berdasarkan tahun yang dipilih
      const savedC = localStorage.getItem(`catatan_bulanan_bidang${i}_${selectedTahun}`);
      if (savedC) allCatatan[`BID${String(i).padStart(3, "0")}`] = JSON.parse(savedC);
    }
    setRiwayatRealisasi(allRealisasi);
    setCatatanPerBidang(allCatatan);

    const savedAdmins = localStorage.getItem("admin_list");
    if (savedAdmins) {
      setAdminList(JSON.parse(savedAdmins));
    } else {
      setAdminList(DEFAULT_ADMINS);
      localStorage.setItem("admin_list", JSON.stringify(DEFAULT_ADMINS));
    }

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
  }, [activeTab, selectedTahun]); // <-- selectedTahun ditambahkan agar data ter-refresh saat tahun diubah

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

  // Tambah program / kegiatan / sub kegiatan / indikator
  const handleTambah = (p: TambahPayload) => {
    const stempel = Date.now();
    const baru: MasterData[] = [];
    const ditambahkan: string[] = [];

    // Tambah Indikator baru di bawah Sub Kegiatan tertentu
    if (p.indikatorBaru) {
      const subParent = dataList.find((d) => d.id === p.indikatorBaru!.subkegiatanId);
      if (subParent) {
        baru.push({
          id: `I-${stempel}`,
          parent_id: subParent.id,
          bidang_id: subParent.bidang_id,
          tipe: "indikator",
          kode: p.indikatorBaru.kode,
          nama: subParent.nama,
          indikator: p.indikatorBaru.indikator,
          targetVolume: p.indikatorBaru.targetVolume,
          satuan: p.indikatorBaru.satuan,
          targetAnggaran: p.indikatorBaru.targetAnggaran,
          realisasiAnggaran: "0",
          isLocked: true,
          isActive: true,
        });
        ditambahkan.push("indikator");
      }
    }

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
        isActive: true,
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
        isActive: true,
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
        isActive: true,
      });
      ditambahkan.push("sub kegiatan");
    }

    if (baru.length === 0) return;

    simpanMaster(hitungUlangTotal([...dataList, ...baru]));
    showToast("success", `Berhasil menambahkan ${ditambahkan.join(", ")}!`);
  };

  // Edit satu item (kode, nama, indikator, dan target untuk sub kegiatan / indikator)
  const handleEdit = (id: string, payload: EditPayload) => {
    const diperbarui = dataList.map(item =>
      item.id !== id
        ? item
        : {
            ...item,
            kode: payload.kode,
            nama: payload.nama,
            indikator: payload.indikator,
            ...(item.tipe === "subkegiatan" || item.tipe === "indikator"
              ? {
                  targetVolume: payload.targetVolume ?? item.targetVolume,
                  satuan: payload.satuan ?? item.satuan,
                  targetAnggaran: payload.targetAnggaran ?? item.targetAnggaran,
                }
              : {}),
          }
    );
    simpanMaster(hitungUlangTotal(diperbarui));
    showToast("success", "Data berhasil diperbarui!");
  };

  // Hapus permanen satu item yang belum digunakan (tanpa cascading delete)
  const handleHapusPermanen = (id: string) => {
    const updatedList = dataList.filter(item => item.id !== id);
    simpanMaster(hitungUlangTotal(updatedList));
    showToast("success", "Data berhasil dihapus secara permanen.");
  };

  // Nonaktifkan / Aktifkan data master (soft delete)
  const handleToggleActiveMaster = (id: string, nextActive: boolean) => {
    const updatedList = dataList.map(item =>
      item.id === id ? { ...item, isActive: nextActive } : item
    );
    simpanMaster(updatedList);
    showToast(
      "success",
      nextActive
        ? "Data berhasil diaktifkan kembali."
        : "Data berhasil dinonaktifkan. Riwayat laporan lama tetap tersimpan."
    );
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
      showToast("success", "Akun berhasil diperbarui!");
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
        isActive: true,
      };
      updatedAdmins = [...adminList, akunBaru];
      showToast("success", `Akun berhasil ditambahkan untuk ${form.nama}.`);
    }

    setAdminList(updatedAdmins);
    localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
  };

  // Buka popup konfirmasi aktif/nonaktif akun
  const handleToggleStatus = (adm: AkunAdmin) => {
    setConfirmToggleAkun(adm);
  };

  const handleConfirmToggleStatus = () => {
    if (!confirmToggleAkun) return;
    const isCurrentlyActive = confirmToggleAkun.isActive !== false;
    const updatedAdmins = adminList.map(a =>
      a.id === confirmToggleAkun.id ? { ...a, isActive: !isCurrentlyActive } : a
    );
    setAdminList(updatedAdmins);
    localStorage.setItem("admin_list", JSON.stringify(updatedAdmins));
    showToast(
      "success",
      `Akun ${confirmToggleAkun.nama || confirmToggleAkun.username} berhasil ${
        isCurrentlyActive ? "dinonaktifkan" : "diaktifkan"
      }.`
    );
    setConfirmToggleAkun(null);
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
      user: currentUser?.username || "superadmin",
      aksi: "Ubah Kunci Periode",
      detail: `Periode ${periodKey} telah ${isCurrentlyLocked ? 'dibuka' : 'dikunci'}.`
    };
    const existingLogs: ActivityLog[] = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));
    setLogList([logBaru, ...existingLogs]);
    showToast(
      "info",
      `Periode ${bulan} ${selectedTahun} berhasil ${isCurrentlyLocked ? "dibuka" : "dikunci"}.`
    );
  };

  // Simpan Profil Super Admin
  const handleSaveProfile = (updates: {
    nama: string;
    nip: string;
    email: string;
  }) => {
    if (!currentUser) return;
    const updatedUser = saveUserProfile(currentUser, updates);
    setCurrentUserState(updatedUser);
    showToast("success", "Profil Super Admin berhasil diperbarui!");
  };

  // Reset Password Super Admin
  const handleResetPassword = (newPassword: string) => {
    resetSuperAdminPassword(newPassword);
    showToast("success", "Password Super Admin berhasil direset!");
  };

  // Proses Logout setelah konfirmasi
  const handleConfirmLogout = () => {
    setIsLoggingOut(true);
    clearCurrentUser();
    setIsLogoutModalOpen(false);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />

      {/* SIDEBAR */}
      <SuperAdminSidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={() => setIsLogoutModalOpen(true)} 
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
            onHapusPermanen={handleHapusPermanen}
            onToggleActive={handleToggleActiveMaster}
            onIsiDataAwal={handleIsiDataAwal}
            onNotify={showToast}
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
            riwayatRealisasi={riwayatRealisasi}
            catatanPerBidang={catatanPerBidang}
            filterBulan={filterBulan} 
            setFilterBulan={setFilterBulan} 
            filterBidang={filterBidang}
            setFilterBidang={setFilterBidang}
            getRealisasiByPeriode={getRealisasiByPeriode}
            selectedTahun={selectedTahun} 
            setSelectedTahun={setSelectedTahun} // <-- INI YANG MEMBUAT DROPDOWN TAHUN BERFUNGSI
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

        {activeTab === "profil" && currentUser && (
          <ProfileView
            key={currentUser.id}
            user={currentUser}
            onSaveProfile={handleSaveProfile}
            onResetPassword={handleResetPassword}
          />
        )}
      </main>

      {/* POPUP KONFIRMASI LOGOUT */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar dari akun?"
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />

      {/* POPUP KONFIRMASI AKTIF/NONAKTIF AKUN */}
      <ConfirmModal
        isOpen={!!confirmToggleAkun}
        title={
          confirmToggleAkun?.isActive === false
            ? "Konfirmasi Aktifkan Akun"
            : "Konfirmasi Nonaktifkan Akun"
        }
        message={
          confirmToggleAkun?.isActive === false
            ? "Apakah Anda yakin ingin mengaktifkan kembali akun pengguna ini?"
            : "Apakah Anda yakin ingin menonaktifkan akun pengguna ini? Pengguna tidak akan bisa login selama akun nonaktif."
        }
        itemName={
          confirmToggleAkun
            ? `${confirmToggleAkun.nama || confirmToggleAkun.username} (${confirmToggleAkun.email || "-"})`
            : undefined
        }
        confirmLabel={
          confirmToggleAkun?.isActive === false ? "Ya, Aktifkan" : "Ya, Nonaktifkan"
        }
        cancelLabel="Batal"
        variant={confirmToggleAkun?.isActive === false ? "primary" : "warning"}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setConfirmToggleAkun(null)}
      />
    </div>
  );
}