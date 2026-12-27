"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  MasterData,
  RealisasiItem,
  ActivityLog,
  CurrentUser,
  Urusan,
} from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import {
  clearCurrentUser,
  getCurrentUser,
  saveUserProfile,
} from "@/lib/auth";
import { useToast } from "@/lib/useToast";
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api";

type CatatanBulananMap = Record<
  string,
  { permasalahan: string; upaya: string }
>;

interface BerandaDashboardResponse {
  message: string;
  periode: {
    id_periode: string;
    nama_periode: string;
    bulan: number;
    tahun: number;
  };
  jumlah_program: number;
  jumlah_sub_kegiatan: number;
  data: unknown[];
  grand_total_target_anggaran: number;
}

const ambilDaftarRealisasi = (result: any): any[] => {
  if (Array.isArray(result?.data?.data)) {
    return result.data.data;
  }

  if (Array.isArray(result?.data)) {
    return result.data;
  }

  return [];
};

const ambilNamaIndikatorRealisasi = (targetKinerja: any): string => {
  const indikator = targetKinerja?.indikator;

  if (Array.isArray(indikator)) {
    return String(indikator[0]?.nama_indikator ?? "");
  }

  return String(indikator?.nama_indikator ?? "");
};

import SuperAdminSidebar from "@/components/superadmin/SuperAdminSidebar";
import SuperAdminHeader from "@/components/superadmin/SuperAdminHeader";
import BerandaTab from "@/components/superadmin/tabs/BerandaTab";
import MasterDataTab from "@/components/superadmin/tabs/MasterDataTab";
import KunciPeriodeTab, {
  PeriodeItem,
} from "@/components/superadmin/tabs/KunciPeriodeTab";
import LaporanTab from "@/components/superadmin/tabs/LaporanTab";
import ManajemenAkunTab from "@/components/superadmin/tabs/ManajemenAkunTab";
import LogAktivitasTab from "@/components/superadmin/tabs/LogAktivitasTab";
import ProfileView from "@/components/common/ProfileView";
import ConfirmModal from "@/components/common/ConfirmModal";
import ToastBanner from "@/components/common/ToastBanner";
import type {
  AkunAdmin,
  FormAkun,
} from "@/components/superadmin/tabs/ManajemenAkunTab";
import type {
  TambahPayload,
  EditPayload,
} from "@/components/superadmin/modals/MasterDataModal";

// Menghitung total anggaran berdasarkan Sub Kegiatan dan Indikator.
const hitungUlangTotal = (list: MasterData[]): MasterData[] => {
  const totalIndikatorSub: Record<
    string,
    { target: number; realisasi: number }
  > = {};

  list
    .filter((d) => d.tipe === "indikator" && d.parent_id)
    .forEach((ind) => {
      const id = ind.parent_id as string;
      const t = totalIndikatorSub[id] ?? {
        target: 0,
        realisasi: 0,
      };

      t.target += Number(ind.targetAnggaran || 0);
      t.realisasi += Number(ind.realisasiAnggaran || 0);
      totalIndikatorSub[id] = t;
    });

  const totalKegiatan: Record<
    string,
    { target: number; realisasi: number }
  > = {};

  list
    .filter((d) => d.tipe === "subkegiatan" && d.parent_id)
    .forEach((s) => {
      const id = s.parent_id as string;
      const extra = totalIndikatorSub[s.id] ?? {
        target: 0,
        realisasi: 0,
      };

      const t = totalKegiatan[id] ?? {
        target: 0,
        realisasi: 0,
      };

      t.target += Number(s.targetAnggaran || 0) + extra.target;
      t.realisasi +=
        Number(s.realisasiAnggaran || 0) + extra.realisasi;
      totalKegiatan[id] = t;
    });

  const totalProgram: Record<
    string,
    { target: number; realisasi: number }
  > = {};

  list
    .filter((d) => d.tipe === "kegiatan" && d.parent_id)
    .forEach((k) => {
      const dariSub = totalKegiatan[k.id] ?? {
        target: 0,
        realisasi: 0,
      };

      const id = k.parent_id as string;
      const t = totalProgram[id] ?? {
        target: 0,
        realisasi: 0,
      };

      t.target += dariSub.target;
      t.realisasi += dariSub.realisasi;
      totalProgram[id] = t;
    });

  return list.map((d) => {
    if (d.tipe === "kegiatan") {
      const t = totalKegiatan[d.id] ?? {
        target: 0,
        realisasi: 0,
      };

      return {
        ...d,
        targetAnggaran: String(t.target),
        realisasiAnggaran: String(t.realisasi),
      };
    }

    if (d.tipe === "program") {
      const t = totalProgram[d.id] ?? {
        target: 0,
        realisasi: 0,
      };

      return {
        ...d,
        targetAnggaran: String(t.target),
        realisasiAnggaran: String(t.realisasi),
      };
    }

    return d;
  });
};

// Mengambil ID Sub Kegiatan dari response alokasi Bidang.
const ambilIdSubKegiatanAlokasi = (data: any): string[] => {
  if (!data) return [];

  const selectedIds = data.selected_ids;

  if (Array.isArray(selectedIds)) {
    return [
      ...new Set(
        selectedIds
          .filter((id: unknown) => id !== null && id !== undefined)
          .map((id: unknown) => String(id))
      ),
    ];
  }

  return [];
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { toasts, showToast, dismissToast } = useToast();

  // State User Login
  const [currentUser, setCurrentUserState] =
    useState<CurrentUser | null>(null);

  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [dataList, setDataList] = useState<MasterData[]>([]);
  const [urusanList, setUrusanList] = useState<Urusan[]>([]);
  const [hasLoadedMaster, setHasLoadedMaster] = useState(false);

  const [logList, setLogList] = useState<ActivityLog[]>([]);
  const [hasLoadedLog, setHasLoadedLog] = useState(false);
  const [isLoadingLog, setIsLoadingLog] = useState(false);

  const [riwayatRealisasi, setRiwayatRealisasi] = useState<
    RealisasiItem[]
  >([]);

  const [catatanPerBidang, setCatatanPerBidang] = useState<
    Record<string, CatatanBulananMap>
  >({});

  const [adminList, setAdminList] = useState<AkunAdmin[]>([]);

  // State data Beranda dari Backend
  const [berandaData, setBerandaData] =
    useState<BerandaDashboardResponse | null>(null);

  // State daftar bidang dari Backend
  const [bidangList, setBidangList] = useState<
    { id: number; nama_bidang: string }[]
  >([]);

  const [hasLoadedManajemen, setHasLoadedManajemen] =
    useState(false);

  const [isLoadingManajemen, setIsLoadingManajemen] =
    useState(false);

  // State Penguncian Periode dari Backend
  const [periods, setPeriods] = useState<PeriodeItem[]>([]);
  const [hasLoadedPeriods, setHasLoadedPeriods] = useState(false);
  const [hasLoadedBeranda, setHasLoadedBeranda] = useState(false);
  const [isLoadingPeriode, setIsLoadingPeriode] = useState(false);
  const [updatingPeriod, setUpdatingPeriod] =
    useState<string | null>(null);

  const [filterBidang, setFilterBidang] = useState("");
  const [filterBulan, setFilterBulan] = useState("1");
  const [selectedTahun, setSelectedTahun] = useState("2026");

  useEffect(() => {
    setFilterBulan(String(new Date().getMonth() + 1));
  }, []);

  // State Tahun Anggaran dari Backend
  const [tahunAnggaran, setTahunAnggaran] = useState("Memuat...");

  // State Popup Konfirmasi
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [confirmToggleAkun, setConfirmToggleAkun] =
    useState<AkunAdmin | null>(null);

  const [isTogglingAkun, setIsTogglingAkun] = useState(false);

  const [confirmHapusAkun, setConfirmHapusAkun] =
    useState<AkunAdmin | null>(null);

  const [isDeletingAkun, setIsDeletingAkun] = useState(false);

  // ============================================================
  // AMBIL TAHUN ANGGARAN DARI BACKEND (/api/me)
  // ============================================================
  useEffect(() => {
    let isMounted = true;

    const ambilTahunAnggaran = async () => {
      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const response = await fetch(`${API_BASE_URL}/me`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Gagal mengambil tahun anggaran dari Backend."
          );
        }

        if (isMounted) {
          setTahunAnggaran(
            String(result.data?.tahun_anggaran ?? "-")
          );
        }
      } catch (error) {
        console.error("Gagal mengambil tahun anggaran:", error);

        if (isMounted) {
          setTahunAnggaran("-");
        }
      }
    };

    ambilTahunAnggaran();

    return () => {
      isMounted = false;
    };
  }, []);

  // ============================================================
  // LOAD DATA REALISASI DAN CATATAN DARI BACKEND
  // ============================================================
  useEffect(() => {
    let isMounted = true;

    const ambilRealisasiDanCatatan = async () => {
      const user = getCurrentUser("Super Admin");
      setCurrentUserState(user);

      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        };

        // Ambil halaman pertama Realisasi dari Backend.
        const response = await fetch(
          API_ENDPOINTS.superAdminRealisasi,
          { headers }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Gagal mengambil data Realisasi dari Backend."
          );
        }

        // Simpan data halaman pertama.
        const paginator = result.data;
        const semuaRows = [...ambilDaftarRealisasi(result)];
        const lastPage = Number(paginator?.last_page ?? 1);

        // Ambil seluruh halaman berikutnya jika tersedia.
        for (let page = 2; page <= lastPage; page++) {
          const pageResponse = await fetch(
            `${API_ENDPOINTS.superAdminRealisasi}?page=${page}`,
            { headers }
          );

          const pageResult = await pageResponse.json();

          if (!pageResponse.ok) {
            throw new Error(
              pageResult.message ||
                `Gagal mengambil data Realisasi halaman ${page}.`
            );
          }

          semuaRows.push(...ambilDaftarRealisasi(pageResult));
        }

        if (!isMounted) return;

        // Filter Realisasi sesuai tahun yang dipilih.
        const tahunDipilih = Number(selectedTahun);

        const rowsTahunIni = semuaRows.filter(
          (row: any) =>
            Number(row.periode?.tahun) === tahunDipilih
        );

        const hasilRealisasi: RealisasiItem[] = [];

        const catatanSementara: Record<
          string,
          Record<
            string,
            { permasalahan: string[]; upaya: string[] }
          >
        > = {};

        rowsTahunIni.forEach((row: any) => {
          const targetKinerja = row.target_kinerja;
          const indikator = targetKinerja?.indikator;

          const idIndikator = Array.isArray(indikator)
            ? indikator[0]?.id_indikator
            : indikator?.id_indikator;

          const targetId =
            idIndikator ?? targetKinerja?.id_indikator;

          const bulan = Number(row.periode?.bulan);

          // Pastikan ID Indikator dan bulan tersedia.
          if (
            !targetId ||
            !Number.isInteger(bulan) ||
            bulan < 1 ||
            bulan > 12
          ) {
            console.warn(
              "Data Realisasi tidak memiliki ID Indikator atau bulan yang valid:",
              row
            );
            return;
          }

          // Bentuk data Realisasi sesuai tipe yang digunakan FE.
          hasilRealisasi.push({
            id: String(row.id_realisasi),
            target_id: String(targetId),
            nama_indikator:
              ambilNamaIndikatorRealisasi(targetKinerja),
            bulan: String(bulan),
            volume: String(row.realisasi_volume ?? "0"),
            timestamp: String(row.created_at ?? ""),
          });

          // Ambil ID Bidang dari relasi Target Kinerja.
          const bidangId =
            targetKinerja?.bidang?.id_bidang ??
            targetKinerja?.bidang_id;

          if (!bidangId) return;

          const keyBidang = `BID${String(bidangId).padStart(3, "0")}`;
          const namaBulan = BULAN_LIST[bulan - 1];

          if (!catatanSementara[keyBidang]) {
            catatanSementara[keyBidang] = {};
          }

          if (!catatanSementara[keyBidang][namaBulan]) {
            catatanSementara[keyBidang][namaBulan] = {
              permasalahan: [],
              upaya: [],
            };
          }

          // Ambil catatan permasalahan dan upaya tindak lanjut.
          const permasalahan = String(
            row.permasalahan ?? ""
          ).trim();

          const upaya = String(
            row.upaya_tindak_lanjut ?? ""
          ).trim();

          // Hindari catatan yang sama muncul berulang.
          if (
            permasalahan &&
            !catatanSementara[keyBidang][namaBulan]
              .permasalahan.includes(permasalahan)
          ) {
            catatanSementara[keyBidang][namaBulan]
              .permasalahan.push(permasalahan);
          }

          if (
            upaya &&
            !catatanSementara[keyBidang][namaBulan]
              .upaya.includes(upaya)
          ) {
            catatanSementara[keyBidang][namaBulan]
              .upaya.push(upaya);
          }
        });

        // Ubah kumpulan catatan menjadi format yang digunakan BerandaTab.
        const hasilCatatan: Record<string, CatatanBulananMap> = {};

        Object.entries(catatanSementara).forEach(
          ([keyBidang, catatanBulan]) => {
            hasilCatatan[keyBidang] = {};

            Object.entries(catatanBulan).forEach(
              ([namaBulan, catatan]) => {
                hasilCatatan[keyBidang][namaBulan] = {
                  permasalahan: catatan.permasalahan.join("\n"),
                  upaya: catatan.upaya.join("\n"),
                };
              }
            );
          }
        );

        if (!isMounted) return;

        setRiwayatRealisasi(hasilRealisasi);
        setCatatanPerBidang(hasilCatatan);
      } catch (error) {
        console.error(
          "Gagal mengambil data Realisasi dan catatan:",
          error
        );

        if (isMounted) {
          setRiwayatRealisasi([]);
          setCatatanPerBidang({});

          showToast(
            "error",
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan saat mengambil data Realisasi."
          );
        }
      }
    };

    ambilRealisasiDanCatatan();

    return () => {
      isMounted = false;
    };
  }, [activeTab, selectedTahun]);

  // ============================================================
  // AMBIL MASTER DATA DARI BACKEND
  // ============================================================
  useEffect(() => {
    if (activeTab !== "input" || hasLoadedMaster) return;

    let isMounted = true;

    const ambilArray = (result: any): any[] => {
      if (Array.isArray(result?.data)) {
        return result.data;
      }

      if (Array.isArray(result?.data?.data)) {
        return result.data.data;
      }

      return [];
    };

    const ambilNamaIndikator = (indikator: any): string => {
      if (!indikator) return "";

      if (Array.isArray(indikator)) {
        return String(indikator[0]?.nama_indikator ?? "");
      }

      return String(indikator.nama_indikator ?? "");
    };

    const ambilMasterData = async () => {
      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [
          responseUrusan,
          responseProgram,
          responseKegiatan,
          responseSubKegiatan,
          responseBidang,
        ] = await Promise.all([
          fetch(API_ENDPOINTS.urusan, { headers }),
          fetch(API_ENDPOINTS.program, { headers }),
          fetch(API_ENDPOINTS.kegiatan, { headers }),
          fetch(API_ENDPOINTS.subKegiatan, { headers }),
          fetch(API_ENDPOINTS.daftarBidang, { headers }),
        ]);

        const [
          resultUrusan,
          resultProgram,
          resultKegiatan,
          resultSubKegiatan,
          resultBidang,
        ] = await Promise.all([
          responseUrusan.json(),
          responseProgram.json(),
          responseKegiatan.json(),
          responseSubKegiatan.json(),
          responseBidang.json(),
        ]);

        if (!responseUrusan.ok) {
          throw new Error(
            resultUrusan.message || "Gagal mengambil data Urusan."
          );
        }

        if (!responseProgram.ok) {
          throw new Error(
            resultProgram.message || "Gagal mengambil data Program."
          );
        }

        if (!responseKegiatan.ok) {
          throw new Error(
            resultKegiatan.message || "Gagal mengambil data Kegiatan."
          );
        }

        if (!responseSubKegiatan.ok) {
          throw new Error(
            resultSubKegiatan.message ||
              "Gagal mengambil data Sub Kegiatan."
          );
        }

        if (!responseBidang.ok) {
          throw new Error(
            resultBidang.message || "Gagal mengambil data Bidang."
          );
        }

        const urusanRows = ambilArray(resultUrusan);
        const programRows = ambilArray(resultProgram);
        const kegiatanRows = ambilArray(resultKegiatan);
        const subKegiatanRows = ambilArray(resultSubKegiatan);
        const bidangRows = ambilArray(resultBidang);

        // Bentuk daftar Bidang terlebih dahulu.
        const bidangs = bidangRows.map((b: any) => ({
          id: Number(b.id_bidang ?? b.id),
          nama_bidang: String(b.nama_bidang ?? ""),
        }));

        // Ambil alokasi Sub Kegiatan setiap Bidang.
        const alokasiPerBidang = await Promise.all(
          bidangs.map(async (bidang) => {
            const response = await fetch(
              `${API_BASE_URL}/super-admin/bidang/${bidang.id}/sub-kegiatan`,
              { headers }
            );

            const result = await response.json();

            if (!response.ok) {
              throw new Error(
                result.message ||
                  `Gagal mengambil alokasi Sub Kegiatan bidang ${bidang.nama_bidang}.`
              );
            }

            return {
              bidang_id: String(bidang.id),
              sub_kegiatan_ids: ambilIdSubKegiatanAlokasi(
                result.data
              ),
            };
          })
        );

        // Hubungkan ID Sub Kegiatan dengan ID Bidang.
        const bidangSubKegiatan = new Map<string, string>();

        alokasiPerBidang.forEach((alokasi) => {
          alokasi.sub_kegiatan_ids.forEach((id) => {
            bidangSubKegiatan.set(id, alokasi.bidang_id);
          });
        });

        const urusans: Urusan[] = urusanRows.map((u: any) => ({
          id: String(u.id_urusan),
          kode: String(u.kode_urusan ?? ""),
          nama: String(u.nama_urusan ?? ""),
        }));

        const program: MasterData[] = programRows.map((p: any) => ({
          id: String(p.id_program),
          parent_id: null,
          bidang_id: "",
          urusan_id: String(
            p.id_urusan ?? p.urusan?.id_urusan ?? ""
          ),
          tipe: "program",
          kode: String(p.kode_program ?? ""),
          nama: String(p.nama_program ?? ""),
          indikator: ambilNamaIndikator(p.indikator),
          targetAnggaran: "0",
          targetVolume: "0",
          satuan: "-",
          realisasiAnggaran: "0",
          isLocked: false,
          isActive: true,
        }));

        const kegiatan: MasterData[] = kegiatanRows.map((k: any) => ({
          id: String(k.id_kegiatan),
          parent_id: String(
            k.id_program ?? k.program?.id_program ?? ""
          ),
          bidang_id: "",
          tipe: "kegiatan",
          kode: String(k.kode_kegiatan ?? ""),
          nama: String(k.nama_kegiatan ?? ""),
          indikator: ambilNamaIndikator(k.indikator),
          targetAnggaran: "0",
          targetVolume: "0",
          satuan: "-",
          realisasiAnggaran: "0",
          isLocked: false,
          isActive: true,
        }));

        const subKegiatan: MasterData[] = subKegiatanRows.map(
          (s: any) => ({
            id: String(s.id_sub_kegiatan),
            parent_id: String(
              s.id_kegiatan ?? s.kegiatan?.id_kegiatan ?? ""
            ),
            bidang_id:
              bidangSubKegiatan.get(String(s.id_sub_kegiatan)) ?? "",
            tipe: "subkegiatan",
            kode: String(s.kode_sub_kegiatan ?? ""),
            nama: String(s.nama_sub_kegiatan ?? ""),
            indikator: ambilNamaIndikator(s.indikator),
            targetAnggaran: "0",
            targetVolume: "0",
            satuan: "-",
            realisasiAnggaran: "0",
            isLocked: false,
            isActive: true,
          })
        );

        if (!isMounted) return;

        setUrusanList(urusans);
        setBidangList(bidangs);
        setDataList([...program, ...kegiatan, ...subKegiatan]);
        setHasLoadedMaster(true);
      } catch (error) {
        console.error("Gagal mengambil data Master Data:", error);

        if (isMounted) {
          showToast(
            "error",
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan saat mengambil data Master Data."
          );
        }
      }
    };

    ambilMasterData();

    return () => {
      isMounted = false;
    };
  }, [activeTab, hasLoadedMaster, showToast]);

  // AMBIL DATA PERIODE DAN BERANDA DARI BACKEND
  useEffect(() => {
    if (activeTab !== "periode" && activeTab !== "beranda") {
      return;
    }

    if (activeTab === "periode" && hasLoadedPeriods) {
      return;
    }

    if (activeTab === "beranda" && hasLoadedBeranda) {
      return;
    }

    let isMounted = true;
    let periodeBaru: PeriodeItem[] | null = null;

    const ambilDataPeriode = async () => {
      if (activeTab === "periode" && !hasLoadedPeriods) {
        setIsLoadingPeriode(true);
      }

      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        };

        let semuaPeriode: PeriodeItem[] = hasLoadedPeriods
          ? periods
          : [];

        if (!hasLoadedPeriods) {
          const response = await fetch(API_ENDPOINTS.periode, {
            headers,
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.message || "Gagal mengambil data periode."
            );
          }

          const paginator = result.data;
          semuaPeriode = [...(paginator?.data || [])];

          const lastPage = paginator?.last_page || 1;

          for (let page = 2; page <= lastPage; page++) {
            const pageResponse = await fetch(
              `${API_ENDPOINTS.periode}?page=${page}`,
              { headers }
            );

            const pageResult = await pageResponse.json();

            if (!pageResponse.ok) {
              throw new Error(
                pageResult.message ||
                  `Gagal mengambil data periode halaman ${page}.`
              );
            }

            semuaPeriode.push(
              ...(pageResult.data?.data || [])
            );
          }

          periodeBaru = semuaPeriode;
        }

        if (!isMounted) return;

        if (activeTab === "beranda" && !hasLoadedBeranda) {
          const sekarang = new Date();
          const bulanSaatIni = sekarang.getMonth() + 1;
          const tahunSaatIni = sekarang.getFullYear();

          const periodeBerjalan = semuaPeriode.find(
            (item) =>
              Number(item.bulan) === bulanSaatIni &&
              Number(item.tahun) === tahunSaatIni
          );

          if (!periodeBerjalan) {
            throw new Error(
              `Periode ${bulanSaatIni}/${tahunSaatIni} belum tersedia di Backend.`
            );
          }

          const berandaResponse = await fetch(
            `${API_ENDPOINTS.berandaSuperAdmin}?id_periode=${encodeURIComponent(
              periodeBerjalan.id_periode
            )}`,
            { headers }
          );

          const berandaResult: BerandaDashboardResponse =
            await berandaResponse.json();

          if (!berandaResponse.ok) {
            throw new Error(
              berandaResult.message ||
                "Gagal mengambil data Beranda Super Admin."
            );
          }

          if (isMounted) {
            setBerandaData(berandaResult);
            setHasLoadedBeranda(true);
          }
        }
      } catch (error) {
        console.error(
          "Gagal mengambil data periode atau Beranda:",
          error
        );

        if (isMounted) {
          showToast(
            "error",
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan saat mengambil data."
          );
        }
      } finally {
        if (isMounted) {
          if (periodeBaru) {
            setPeriods(periodeBaru);
            setHasLoadedPeriods(true);
          }

          if (activeTab === "periode") {
            setIsLoadingPeriode(false);
          }
        }
      }
    };

    ambilDataPeriode();

    return () => {
      isMounted = false;
    };
  }, [
    activeTab,
    hasLoadedPeriods,
    hasLoadedBeranda,
    periods,
    showToast,
  ]);

  // ============================================================
  // MANAJEMEN AKUN ADMIN BIDANG
  // ============================================================
  useEffect(() => {
    if (activeTab !== "manajemen" || hasLoadedManajemen) {
      return;
    }

    const ambilDataManajemen = async () => {
      setIsLoadingManajemen(true);

      const token = localStorage.getItem("lkk_token");

      if (!token) {
        alert("Token login tidak ditemukan. Silakan login kembali.");
        setIsLoadingManajemen(false);
        return;
      }

      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const ambilBidang = async () => {
        const response = await fetch(API_ENDPOINTS.daftarBidang, {
          headers,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil daftar bidang."
          );
        }

        setBidangList(
          (result.data || []).map((b: any) => ({
            id: Number(b.id_bidang ?? b.id),
            nama_bidang: String(b.nama_bidang ?? ""),
          }))
        );
      };

      const ambilAkun = async () => {
        const response = await fetch(API_ENDPOINTS.adminBidang, {
          headers,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil daftar akun."
          );
        }

        setAdminList(
          (result.data || []).map((akun: any) => ({
            id: String(akun.id),
            username: akun.email,
            nama: akun.name,
            nip: akun.nip || "",
            email: akun.email,
            role: akun.role,
            bidang_id: String(akun.bidang_id),
            wajibGantiPassword: akun.wajib_ganti_password,
            isActive: akun.status_akun === "Aktif",
          }))
        );
      };

      const hasil = await Promise.allSettled([
        ambilBidang(),
        ambilAkun(),
      ]);

      hasil.forEach((item) => {
        if (item.status === "rejected") {
          console.error(
            "Gagal mengambil data manajemen akun:",
            item.reason
          );

          alert(
            item.reason instanceof Error
              ? item.reason.message
              : "Terjadi kesalahan saat mengambil data."
          );
        }
      });

      if (hasil.every((item) => item.status === "fulfilled")) {
        setHasLoadedManajemen(true);
      }

      setIsLoadingManajemen(false);
    };

    ambilDataManajemen();
  }, [activeTab, hasLoadedManajemen]);

  // LOG AKTIVITAS
  useEffect(() => {
    if (activeTab !== "log" || hasLoadedLog) return;

    const ambilLogAktivitas = async () => {
      setIsLoadingLog(true);

      const token = localStorage.getItem("lkk_token");

      if (!token) {
        alert("Token login tidak ditemukan. Silakan login kembali.");
        setIsLoadingLog(false);
        return;
      }

      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const mapLog = (logs: any[]): ActivityLog[] =>
        logs.map((log: any) => ({
          id: String(log.id),
          waktu: log.waktu_aktivitas,
          user: log.user?.name || "Pengguna tidak diketahui",
          role: String(log.user?.role ?? log.role ?? "-"),
          aksi: log.aktivitas,
          detail: log.keterangan || "-",
        }));

      try {
        const response = await fetch(API_ENDPOINTS.auditLog, {
          headers,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil log aktivitas."
          );
        }

        const paginator = result.data;
        const semuaLogs = [...(paginator?.data || [])];

        setLogList(mapLog(semuaLogs));

        const lastPage = paginator?.last_page || 1;

        for (let page = 2; page <= lastPage; page++) {
          const pageResponse = await fetch(
            `${API_ENDPOINTS.auditLog}?page=${page}`,
            { headers }
          );

          const pageResult = await pageResponse.json();

          if (!pageResponse.ok) {
            throw new Error(
              pageResult.message ||
                `Gagal mengambil log aktivitas halaman ${page}.`
            );
          }

          const logsHalaman = pageResult.data?.data || [];

          semuaLogs.push(...logsHalaman);
          setLogList(mapLog(semuaLogs));
        }

        setHasLoadedLog(true);
      } catch (error) {
        console.error("Gagal mengambil log aktivitas:", error);

        alert(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil log aktivitas."
        );
      } finally {
        setIsLoadingLog(false);
      }
    };

    ambilLogAktivitas();
  }, [activeTab, hasLoadedLog]);

  const getNamaBidangAPI = (id: string) =>
    bidangList.find((b) => String(b.id) === id)?.nama_bidang || id;

  const getRealisasiByPeriode = (targetId: string) => {
    if (filterBulan === "Semua") {
      return riwayatRealisasi.filter(
        (r) => r.target_id === targetId
      );
    }

    return riwayatRealisasi.filter(
      (r) =>
        r.target_id === targetId && r.bulan === filterBulan
    );
  };

  // MASTER DATA
  const simpanMaster = (list: MasterData[]) => {
    setDataList(list);
  };

  // TAMBAH URUSAN / PROGRAM / KEGIATAN / SUB KEGIATAN
  const handleTambah = async (
    p: TambahPayload
  ): Promise<void> => {
    const dataBerhasil: MasterData[] = [];
    const urusanBerhasil: Urusan[] = [];
    const ditambahkan: string[] = [];

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const kirimPost = async (
        endpoint: string,
        payload: Record<string, unknown>,
        namaData: string
      ): Promise<any> => {
        const response = await fetch(
          `${API_BASE_URL}/super-admin/${endpoint}`,
          {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
          }
        );

        let result: any = {};

        try {
          result = await response.json();
        } catch {
          result = {};
        }

        if (!response.ok) {
          const pesanValidasi = result.errors
            ? Object.values(result.errors).flat().join("\n")
            : result.message;

          throw new Error(
            pesanValidasi || `Gagal menyimpan ${namaData}.`
          );
        }

        if (!result.data) {
          throw new Error(
            `Respons Backend tidak memuat data ${namaData}.`
          );
        }

        return result.data;
      };

      // 1. TAMBAH URUSAN
      let urusanId = p.urusan_id;

      if (p.urusanBaru) {
        const urusanResponse = await kirimPost(
          "urusan",
          {
            kode_urusan: p.urusanBaru.kode,
            nama_urusan: p.urusanBaru.nama,
          },
          "Urusan"
        );

        urusanId = String(urusanResponse.id_urusan ?? "");

        if (!urusanId) {
          throw new Error(
            "ID Urusan tidak ditemukan pada respons Backend."
          );
        }

        urusanBerhasil.push({
          id: urusanId,
          kode: String(
            urusanResponse.kode_urusan ?? p.urusanBaru.kode
          ),
          nama: String(
            urusanResponse.nama_urusan ?? p.urusanBaru.nama
          ),
        });

        ditambahkan.push("Urusan");
      }

      // 2. TAMBAH PROGRAM SECARA GLOBAL
      let programId = p.programId;

      if (p.programBaru) {
        if (!urusanId) {
          throw new Error(
            "Urusan harus dipilih sebelum menambahkan Program."
          );
        }

        const programResponse = await kirimPost(
          "program",
          {
            id_urusan: urusanId,
            kode_program: p.programBaru.kode,
            nama_program: p.programBaru.nama,
            indikator: {
              nama_indikator: p.programBaru.indikator,
            },
          },
          "Program"
        );

        programId = String(programResponse.id_program ?? "");

        if (!programId) {
          throw new Error(
            "ID Program tidak ditemukan pada respons Backend."
          );
        }

        dataBerhasil.push({
          id: programId,
          parent_id: null,
          bidang_id: "",
          urusan_id: urusanId,
          tipe: "program",
          kode: String(
            programResponse.kode_program ?? p.programBaru.kode
          ),
          nama: String(
            programResponse.nama_program ?? p.programBaru.nama
          ),
          indikator: p.programBaru.indikator,
          targetVolume: "0",
          satuan: "-",
          targetAnggaran: "0",
          realisasiAnggaran: "0",
          isLocked: true,
          isActive: true,
        });

        ditambahkan.push("Program");
      }

      // 3. TAMBAH KEGIATAN
      let kegiatanId = p.kegiatanId;

      if (p.kegiatanBaru) {
        if (!programId) {
          throw new Error(
            "Program harus dipilih sebelum menambahkan Kegiatan."
          );
        }

        const kegiatanResponse = await kirimPost(
          "kegiatan",
          {
            id_program: programId,
            kode_kegiatan: p.kegiatanBaru.kode,
            nama_kegiatan: p.kegiatanBaru.nama,
            indikator: {
              nama_indikator: p.kegiatanBaru.indikator,
            },
          },
          "Kegiatan"
        );

        kegiatanId = String(
          kegiatanResponse.id_kegiatan ?? ""
        );

        if (!kegiatanId) {
          throw new Error(
            "ID Kegiatan tidak ditemukan pada respons Backend."
          );
        }

        dataBerhasil.push({
          id: kegiatanId,
          parent_id: programId,
          bidang_id: "",
          tipe: "kegiatan",
          kode: String(
            kegiatanResponse.kode_kegiatan ?? p.kegiatanBaru.kode
          ),
          nama: String(
            kegiatanResponse.nama_kegiatan ?? p.kegiatanBaru.nama
          ),
          indikator: p.kegiatanBaru.indikator,
          targetVolume: "0",
          satuan: "-",
          targetAnggaran: "0",
          realisasiAnggaran: "0",
          isLocked: true,
          isActive: true,
        });

        ditambahkan.push("Kegiatan");
      }

      // 4. TAMBAH SUB KEGIATAN SECARA GLOBAL
      if (p.subBaru) {
        if (!kegiatanId) {
          throw new Error(
            "Kegiatan harus dipilih sebelum menambahkan Sub Kegiatan."
          );
        }

        const subResponse = await kirimPost(
          "sub-kegiatan",
          {
            id_kegiatan: kegiatanId,
            kode_sub_kegiatan: p.subBaru.kode,
            nama_sub_kegiatan: p.subBaru.nama,
            indikator: {
              nama_indikator: p.subBaru.indikator,
            },
          },
          "Sub Kegiatan"
        );

        const subKegiatanId = String(
          subResponse.id_sub_kegiatan ?? ""
        );

        if (!subKegiatanId) {
          throw new Error(
            "ID Sub Kegiatan tidak ditemukan pada respons Backend."
          );
        }

        dataBerhasil.push({
          id: subKegiatanId,
          parent_id: kegiatanId,
          bidang_id: "",
          tipe: "subkegiatan",
          kode: String(
            subResponse.kode_sub_kegiatan ?? p.subBaru.kode
          ),
          nama: String(
            subResponse.nama_sub_kegiatan ?? p.subBaru.nama
          ),
          indikator: p.subBaru.indikator,
          targetVolume: p.subBaru.targetVolume ?? "0",
          satuan: p.subBaru.satuan ?? "-",
          targetAnggaran: p.subBaru.targetAnggaran ?? "0",
          realisasiAnggaran: "0",
          isLocked: true,
          isActive: true,
        });

        ditambahkan.push("Sub Kegiatan");
      }

      if (
        dataBerhasil.length === 0 &&
        urusanBerhasil.length === 0
      ) {
        return;
      }

      if (urusanBerhasil.length > 0) {
        setUrusanList((current) => [
          ...current,
          ...urusanBerhasil,
        ]);
      }

      if (dataBerhasil.length > 0) {
        simpanMaster(
          hitungUlangTotal([...dataList, ...dataBerhasil])
        );
      }

      showToast(
        "success",
        `${ditambahkan.join(", ")} berhasil ditambahkan.`
      );
    } catch (error) {
      console.error("Gagal menambahkan Master Data:", error);

      if (urusanBerhasil.length > 0) {
        setUrusanList((current) => [
          ...current,
          ...urusanBerhasil,
        ]);
      }

      if (dataBerhasil.length > 0) {
        simpanMaster(
          hitungUlangTotal([...dataList, ...dataBerhasil])
        );
      }

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan Master Data."
      );

      throw error;
    }
  };

  // EDIT SATU ITEM
  const handleEdit = async (
    id: string,
    payload: EditPayload
  ) => {
    const itemEdit = dataList.find((item) => item.id === id);

    if (!itemEdit) {
      showToast(
        "error",
        "Data yang akan diperbarui tidak ditemukan."
      );
      throw new Error("Data tidak ditemukan.");
    }

    // Integrasi Backend khusus Edit Program.
    if (itemEdit.tipe === "program") {
      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const response = await fetch(
          `${API_BASE_URL}/super-admin/program/${id}`,
          {
            method: "PUT",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              kode_program: payload.kode,
              nama_program: payload.nama,
              indikator: {
                nama_indikator: payload.indikator,
              },
            }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          const pesanValidasi = result.errors
            ? Object.values(result.errors).flat().join("\n")
            : result.message;

          throw new Error(
            pesanValidasi || "Gagal memperbarui data Program."
          );
        }

        const programBaru = result.data;

        if (!programBaru) {
          throw new Error(
            "Respons Backend tidak memuat data Program."
          );
        }

        const indikatorBaru = Array.isArray(
          programBaru.indikator
        )
          ? programBaru.indikator[0]?.nama_indikator ?? ""
          : programBaru.indikator?.nama_indikator ?? "";

        const diperbarui = dataList.map((item) =>
          item.id !== id
            ? item
            : {
                ...item,
                kode: String(
                  programBaru.kode_program ?? item.kode
                ),
                nama: String(
                  programBaru.nama_program ?? item.nama
                ),
                indikator: indikatorBaru,
              }
        );

        simpanMaster(hitungUlangTotal(diperbarui));

        showToast(
          "success",
          result.message || "Program berhasil diperbarui."
        );

        return;
      } catch (error) {
        const pesan =
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memperbarui Program.";

        showToast("error", pesan);
        throw error;
      }
    }

    // Perilaku lama untuk tipe data selain Program.
    const diperbarui = dataList.map((item) =>
      item.id !== id
        ? item
        : {
            ...item,
            kode: payload.kode ?? item.kode,
            nama: payload.nama ?? item.nama,
            indikator: payload.indikator ?? item.indikator,
            ...(item.tipe === "subkegiatan" ||
            item.tipe === "indikator"
              ? {
                  targetVolume:
                    payload.targetVolume ?? item.targetVolume,
                  satuan: payload.satuan ?? item.satuan,
                  targetAnggaran:
                    payload.targetAnggaran ?? item.targetAnggaran,
                }
              : {}),
          }
    );

    simpanMaster(hitungUlangTotal(diperbarui));
    showToast("success", "Data berhasil diperbarui!");
  };

  // ============================================================
  // EDIT URUSAN MELALUI BACKEND
  // ============================================================
  const handleEditUrusan = async (
    id: string,
    payload: {
      kode_urusan: string;
      nama_urusan: string;
    }
  ): Promise<void> => {
    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/super-admin/urusan/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      let result: any = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        const pesanValidasi = result.errors
          ? Object.values(result.errors).flat().join("\n")
          : result.message;

        throw new Error(
          pesanValidasi || "Gagal memperbarui data Urusan."
        );
      }

      const urusanBaru = result.data;

      if (!urusanBaru) {
        throw new Error(
          "Respons Backend tidak memuat data Urusan."
        );
      }

      setUrusanList((current) =>
        current.map((item) =>
          item.id !== id
            ? item
            : {
                ...item,
                kode: String(
                  urusanBaru.kode_urusan ?? payload.kode_urusan
                ),
                nama: String(
                  urusanBaru.nama_urusan ?? payload.nama_urusan
                ),
              }
        )
      );

      showToast(
        "success",
        result.message || "Urusan berhasil diperbarui."
      );
    } catch (error) {
      console.error("Gagal memperbarui Urusan:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui Urusan."
      );

      throw error;
    }
  };

  // HAPUS URUSAN MELALUI BACKEND
  const handleHapusUrusan = async (
    id: string
  ): Promise<boolean> => {
    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(
        `${API_BASE_URL}/super-admin/urusan/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      let result: any = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        const pesanValidasi = result.errors
          ? Object.values(result.errors).flat().join("\n")
          : result.message;

        throw new Error(
          pesanValidasi || "Gagal menghapus data Urusan."
        );
      }

      const idTerhapus = new Set<string>([id]);

      dataList
        .filter(
          (item) =>
            item.tipe === "program" && item.urusan_id === id
        )
        .forEach((item) => idTerhapus.add(item.id));

      let adaPerubahan = true;

      while (adaPerubahan) {
        adaPerubahan = false;

        dataList.forEach((item) => {
          if (
            item.parent_id &&
            idTerhapus.has(item.parent_id) &&
            !idTerhapus.has(item.id)
          ) {
            idTerhapus.add(item.id);
            adaPerubahan = true;
          }
        });
      }

      setUrusanList((current) =>
        current.filter((item) => item.id !== id)
      );

      const dataTersisa = dataList.filter(
        (item) => !idTerhapus.has(item.id)
      );

      simpanMaster(hitungUlangTotal(dataTersisa));

      showToast(
        "success",
        result.message || "Urusan berhasil dihapus."
      );

      return true;
    } catch (error) {
      console.error("Gagal menghapus Urusan:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghapus Urusan."
      );

      return false;
    }
  };

  // ============================================================
  // HAPUS PERMANEN SATU ITEM MELALUI BACKEND
  // ============================================================
  const handleHapusPermanen = async (
    id: string,
    tipe: MasterData["tipe"]
  ): Promise<boolean> => {
    const endpointMap: Partial<
      Record<MasterData["tipe"], string>
    > = {
      program: "program",
      kegiatan: "kegiatan",
      subkegiatan: "sub-kegiatan",
    };

    const endpoint = endpointMap[tipe];

    if (!endpoint) {
      return false;
    }

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        showToast(
          "error",
          "Token login tidak ditemukan. Silakan login kembali."
        );
        return false;
      }

      const response = await fetch(
        `${API_BASE_URL}/super-admin/${endpoint}/${encodeURIComponent(
          id
        )}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      let result: any = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        const pesanValidasi = result.errors
          ? Object.values(result.errors).flat().join("\n")
          : result.message;

        showToast(
          "error",
          pesanValidasi || "Data gagal dihapus."
        );
        return false;
      }

      const updatedList = dataList.filter(
        (item) => item.id !== id
      );

      simpanMaster(hitungUlangTotal(updatedList));

      showToast(
        "success",
        result.message || "Data berhasil dihapus."
      );

      return true;
    } catch (error) {
      console.error("Gagal menghapus master data:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghapus data."
      );

      return false;
    }
  };

  // Nonaktifkan / Aktifkan data master.
  const handleToggleActiveMaster = (
    id: string,
    nextActive: boolean
  ) => {
    const updatedList = dataList.map((item) =>
      item.id === id
        ? { ...item, isActive: nextActive }
        : item
    );

    simpanMaster(updatedList);

    showToast(
      "success",
      nextActive
        ? "Data berhasil diaktifkan kembali."
        : "Data berhasil dinonaktifkan. Riwayat laporan lama tetap tersimpan."
    );
  };

  // ============================================================
  // MANAJEMEN AKUN ADMIN
  // ============================================================
  const handleSimpanAkun = async (
    form: FormAkun,
    editId: string | null
  ): Promise<string | null> => {
    const token = localStorage.getItem("lkk_token");

    if (!token) {
      throw new Error(
        "Token login tidak ditemukan. Silakan login kembali."
      );
    }

    const payload = {
      name: form.nama,
      nip: form.nip,
      email: form.email,
      bidang_id: Number(form.bidang_id),
    };

    try {
      const response = await fetch(
        editId
          ? `${API_ENDPOINTS.adminBidang}/${editId}`
          : API_ENDPOINTS.adminBidang,
        {
          method: editId ? "PUT" : "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const pesanValidasi = result.errors
          ? Object.values(result.errors).flat().join("\n")
          : result.message;

        throw new Error(
          pesanValidasi || "Gagal menyimpan akun."
        );
      }

      const mapAkun = (akun: any): AkunAdmin => ({
        id: String(akun.id),
        username: akun.email,
        nama: akun.name,
        nip: akun.nip || "",
        email: akun.email,
        role: akun.role,
        bidang_id: String(akun.bidang_id),
        wajibGantiPassword: akun.wajib_ganti_password,
        isActive: akun.status_akun === "Aktif",
      });

      if (result.data) {
        setAdminList((current) => {
          if (editId) {
            return current.map((akun) =>
              akun.id === editId ? mapAkun(result.data) : akun
            );
          }

          return [...current, mapAkun(result.data)];
        });
      }

      try {
        const refreshResponse = await fetch(
          API_ENDPOINTS.adminBidang,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const refreshResult = await refreshResponse.json();

        if (refreshResponse.ok) {
          setAdminList(
            (refreshResult.data || []).map(
              (akun: any) => mapAkun(akun)
            )
          );
        } else {
          console.warn(
            "Akun berhasil disimpan, tetapi daftar akun gagal diperbarui:",
            refreshResult.message
          );
        }
      } catch (refreshError) {
        console.warn(
          "Akun berhasil disimpan, tetapi gagal mengambil ulang daftar akun:",
          refreshError
        );
      }

      if (!editId) {
        return result.password_sementara || null;
      }

      alert("Akun berhasil diperbarui!");
      return null;
    } catch (error) {
      console.error("Gagal menyimpan akun:", error);
      throw error;
    }
  };

  const handleToggleStatus = (adm: AkunAdmin) => {
    setConfirmToggleAkun(adm);
  };

  const handleConfirmToggleStatus = async () => {
    if (!confirmToggleAkun) return;

    setIsTogglingAkun(true);

    const isCurrentlyActive =
      confirmToggleAkun.isActive !== false;

    const aksi = isCurrentlyActive
      ? "menonaktifkan"
      : "mengaktifkan";

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const endpoint = isCurrentlyActive
        ? "nonaktifkan"
        : "aktifkan";

      const response = await fetch(
        `${API_ENDPOINTS.adminBidang}/${confirmToggleAkun.id}/${endpoint}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || `Gagal ${aksi} akun.`
        );
      }

      const refreshResponse = await fetch(
        API_ENDPOINTS.adminBidang,
        {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const refreshResult = await refreshResponse.json();

      if (!refreshResponse.ok) {
        throw new Error(
          refreshResult.message ||
            "Gagal memperbarui daftar akun."
        );
      }

      setAdminList(
        (refreshResult.data || []).map((akun: any) => ({
          id: String(akun.id),
          username: akun.email,
          nama: akun.name,
          nip: akun.nip || "",
          email: akun.email,
          role: akun.role,
          bidang_id: String(akun.bidang_id),
          wajibGantiPassword: akun.wajib_ganti_password,
          isActive: akun.status_akun === "Aktif",
        }))
      );

      showToast(
        "success",
        result.message || `Berhasil ${aksi} akun.`
      );

      setConfirmToggleAkun(null);
    } catch (error) {
      console.error("Gagal mengubah status akun:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengubah status akun."
      );
    } finally {
      setIsTogglingAkun(false);
    }
  };

  // Buka popup konfirmasi hapus akun.
  const handleDeleteAccount = (adm: AkunAdmin) => {
    setConfirmHapusAkun(adm);
  };

  // Hapus akun Admin Bidang melalui Backend.
  const handleConfirmHapusAkun = async () => {
    if (!confirmHapusAkun) return;

    setIsDeletingAkun(true);

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(
        `${API_ENDPOINTS.adminBidang}/${confirmHapusAkun.id}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      let result: any = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menghapus akun Admin Bidang."
        );
      }

      const akunTerhapusId = confirmHapusAkun.id;

      setAdminList((current) =>
        current.filter((akun) => akun.id !== akunTerhapusId)
      );

      showToast(
        "success",
        result.message || "Akun Admin Bidang berhasil dihapus."
      );

      setConfirmHapusAkun(null);
    } catch (error) {
      console.error("Gagal menghapus akun:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghapus akun."
      );
    } finally {
      setIsDeletingAkun(false);
    }
  };

  // ============================================================
  // PENGUNCIAN PERIODE
  // ============================================================
  const toggleLockPeriod = async (bulan: string) => {
    const monthIndex =
      (BULAN_LIST as readonly string[]).indexOf(bulan) + 1;

    const periode = periods.find(
      (item) =>
        Number(item.tahun) === Number(selectedTahun) &&
        Number(item.bulan) === monthIndex
    );

    if (!periode) {
      showToast(
        "error",
        `Periode ${bulan} ${selectedTahun} belum tersedia di database.`
      );
      return;
    }

    if (updatingPeriod !== null) return;

    const statusBaru =
      periode.status === "Terkunci" ? "Terbuka" : "Terkunci";

    setUpdatingPeriod(periode.id_periode);

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(
        `${API_ENDPOINTS.periode}/${periode.id_periode}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: statusBaru,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengubah status periode."
        );
      }

      setPeriods((current) =>
        current.map((item) =>
          item.id_periode === periode.id_periode
            ? {
                ...item,
                status: statusBaru,
              }
            : item
        )
      );

      showToast(
        "success",
        result.message ||
          `Periode ${bulan} ${selectedTahun} berhasil ${
            statusBaru === "Terkunci" ? "dikunci" : "dibuka"
          }.`
      );
    } catch (error) {
      console.error("Gagal mengubah status periode:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengubah status periode."
      );
    } finally {
      setUpdatingPeriod(null);
    }
  };

  // ============================================================
  // PROFIL SUPER ADMIN
  // ============================================================
  const handleSaveProfile = async (updates: {
    nama: string;
    nip: string;
    email: string;
  }): Promise<void> => {
    if (!currentUser) {
      throw new Error("Sesi pengguna tidak ditemukan.");
    }

    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(API_ENDPOINTS.updateProfile, {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: updates.nama.trim(),
          nip: updates.nip.trim(),
          email: updates.email.trim().toLowerCase(),
        }),
      });

      let result: any = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok) {
        const pesanValidasi = result.errors
          ? Object.values(result.errors).flat().join("\n")
          : result.message;

        throw new Error(
          pesanValidasi ||
            "Gagal memperbarui profil Super Admin."
        );
      }

      const dataProfil = result.data;

      const updatedUser = saveUserProfile(currentUser, {
        nama: dataProfil?.name ?? updates.nama,
        nip: dataProfil?.nip ?? updates.nip,
        email: dataProfil?.email ?? updates.email,
      });

      setCurrentUserState(updatedUser);

      showToast(
        "success",
        result.message ||
          "Profil Super Admin berhasil diperbarui!"
      );
    } catch (error) {
      console.error(
        "Gagal memperbarui profil Super Admin:",
        error
      );

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui profil."
      );

      throw error;
    }
  };

  const handleChangePassword = async (
    oldPass: string,
    newPass: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const token = localStorage.getItem("lkk_token");

      if (!token) {
        return {
          ok: false,
          message: "Token login tidak ditemukan. Silakan login kembali.",
        };
      }

      const response = await fetch(API_ENDPOINTS.gantiPassword, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          password_lama: oldPass,
          password_baru: newPass,
          password_baru_confirmation: newPass,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const firstError = result.errors
          ? Object.values(result.errors).flat()[0]
          : null;

        return {
          ok: false,
          message:
            (firstError as string) ||
            result.message ||
            "Gagal mengganti password.",
        };
      }

      return {
        ok: true,
        message: result.message || "Password berhasil diubah!",
      };
    } catch {
      return {
        ok: false,
        message: "Tidak dapat terhubung ke server. Silakan coba lagi.",
      };
    }
  };

  // LOGOUT
  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);

    const token = localStorage.getItem("lkk_token");

    try {
      if (token) {
        await fetch(API_ENDPOINTS.logout, {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error(
        "Gagal menghubungi server saat logout:",
        error
      );
    } finally {
      clearCurrentUser();
      localStorage.removeItem("lkk_token");
      localStorage.removeItem("lkk_user");
      setIsLogoutModalOpen(false);
      router.replace("/");
    }
  };

  // TAMPILAN
  return (
    <div className="min-h-screen bg-gray-100 font-sans flex">
      <ToastBanner
        toasts={toasts}
        onDismiss={dismissToast}
      />

      <SuperAdminSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={() => setIsLogoutModalOpen(true)}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex-1 min-w-0 lg:ml-64 p-4 sm:p-6 lg:p-8 print:ml-0 print:p-0">
        <SuperAdminHeader
          activeTab={activeTab}
          tahunAnggaran={tahunAnggaran}
          onOpenMenu={() => setIsSidebarOpen(true)}
        />

        <div className={activeTab === "beranda" ? "block" : "hidden"}>
          <BerandaTab
            catatanPerBidang={catatanPerBidang}
            filterBidang={filterBidang}
            setFilterBidang={setFilterBidang}
            selectedTahun={selectedTahun}
            jumlahProgram={berandaData?.jumlah_program ?? null}
            jumlahSubkegiatan={
              berandaData?.jumlah_sub_kegiatan ?? null
            }
            totalAnggaran={
              berandaData?.grand_total_target_anggaran ?? null
            }
          />
        </div>

        {activeTab === "input" && (
          <MasterDataTab
            dataList={dataList}
            riwayatRealisasi={riwayatRealisasi}
            urusans={urusanList}
            bidangList={bidangList}
            onTambah={handleTambah}
            onEdit={handleEdit}
            onHapusPermanen={handleHapusPermanen}
            onNotify={showToast}
            filterBulan={filterBulan}
            filterBidang={filterBidang}
            selectedTahun={selectedTahun}
            onSimpanEditUrusan={handleEditUrusan}
            onHapusUrusan={handleHapusUrusan}
          />
        )}

        {activeTab === "periode" && (
          <KunciPeriodeTab
            selectedTahun={selectedTahun}
            setSelectedTahun={setSelectedTahun}
            periods={periods}
            toggleLockPeriod={toggleLockPeriod}
            isLoading={isLoadingPeriode}
            updatingPeriod={updatingPeriod}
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
            selectedTahun={selectedTahun}
            setSelectedTahun={setSelectedTahun}
          />
        )}

        {activeTab === "manajemen" && (
          <ManajemenAkunTab
            adminList={adminList}
            bidangList={bidangList}
            onSimpanAkun={handleSimpanAkun}
            onToggleStatus={handleToggleStatus}
            onDeleteAccount={handleDeleteAccount}
            getNamaBidang={getNamaBidangAPI}
            isLoading={isLoadingManajemen}
          />
        )}

        {activeTab === "log" && (
          <LogAktivitasTab
            logList={logList}
            isLoading={isLoadingLog}
          />
        )}

        {activeTab === "profil" && currentUser && (
          <ProfileView
            key={currentUser.id}
            user={currentUser}
            onSaveProfile={handleSaveProfile}
            onChangePassword={handleChangePassword}
          />
        )}
      </main>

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
          confirmToggleAkun?.isActive === false
            ? "Ya, Aktifkan"
            : "Ya, Nonaktifkan"
        }
        cancelLabel="Batal"
        variant={
          confirmToggleAkun?.isActive === false
            ? "primary"
            : "warning"
        }
        isLoading={isTogglingAkun}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setConfirmToggleAkun(null)}
      />

      <ConfirmModal
        isOpen={!!confirmHapusAkun}
        title="Konfirmasi Hapus Akun"
        message="Yakin ingin menghapus akun Admin Bidang ini?"
        itemName={
          confirmHapusAkun
            ? `Nama: ${confirmHapusAkun.nama || confirmHapusAkun.username} | Bidang: ${getNamaBidangAPI(confirmHapusAkun.bidang_id)} | Email: ${confirmHapusAkun.email || "-"}`
            : undefined
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Tidak"
        variant="danger"
        isLoading={isDeletingAkun}
        onConfirm={handleConfirmHapusAkun}
        onCancel={() => setConfirmHapusAkun(null)}
      />
    </div>
  );
}