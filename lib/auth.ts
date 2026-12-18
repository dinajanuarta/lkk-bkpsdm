import { AdminAccount, CurrentUser } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";

const KEY_CURRENT_USER = "current_user";
const KEY_SUPERADMIN_PROFILE = "superadmin_profile";
const KEY_ADMIN_LIST = "admin_list";
const KEY_BACKEND_USER = "lkk_user";

export const DEFAULT_SUPERADMIN: CurrentUser = {
  id: "1",
  nama: "Bobby",
  username: "bobby",
  email: "bobby@example.com",
  nip: "",
  role: "Super Admin",
  bidang_id: "ALL",
  avatar: "",
  isActive: true,
};

const KEY_SUPERADMIN_PASSWORD = "superadmin_password";

export const DEFAULT_ADMINS: AdminAccount[] = [
  {
    id: "USR-002",
    username: "admin_bidang1",
    password: "bidang123",
    bidang_id: "BID001",
    nama: "Admin Bidang 1",
    nip: "199001012015011001",
    email: "admin_bidang1@bulelengkab.go.id",
    role: "Admin Bidang",
    wajibGantiPassword: false,
    isActive: true,
    avatar: "",
  },
  {
    id: "USR-003",
    username: "admin_bidang2",
    password: "bidang123",
    bidang_id: "BID002",
    nama: "Admin Bidang 2",
    nip: "199102022016012002",
    email: "admin_bidang2@bulelengkab.go.id",
    role: "Admin Bidang",
    wajibGantiPassword: false,
    isActive: true,
    avatar: "",
  },
];

type BackendUser = {
  id: number | string;
  name: string;
  email: string;
  nip?: string | null;
  role: string;
  status_akun?: string;
  bidang_id?: number | string | null;
  bidang?: {
    id: number | string;
    nama_bidang: string;
  } | null;
};

const mapBackendSuperAdmin = (user: BackendUser): CurrentUser | null => {
  if (user.role !== "super_admin") {
    return null;
  }

  return {
    id: String(user.id),
    nama: user.name || "Bobby",
    username: user.email || "bobby",
    email: user.email || "bobby@example.com",
    nip: user.nip || "",
    role: "Super Admin",
    bidang_id: "ALL",
    avatar: "",
    isActive: user.status_akun === "Aktif",
  };
};

const mapBackendAdmin = (user: BackendUser): CurrentUser | null => {
  if (user.role !== "admin_bidang") {
    return null;
  }

  const bidangId =
    user.bidang?.id ?? user.bidang_id;

  const bidangIdFrontend =
    bidangId != null
      ? `BID${String(bidangId).padStart(3, "0")}`
      : "";

  return {
    id: String(user.id),
    nama: user.name || "",
    username: user.email || "",
    email: user.email || "",
    nip: user.nip || "",
    role: "Admin Bidang",
    bidang_id: bidangIdFrontend,
    bidang_nama: user.bidang?.nama_bidang || "",
    avatar: "",
    isActive: user.status_akun === "Aktif",
  };
};

const getBackendUser = (): BackendUser | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(KEY_BACKEND_USER);
    if (!raw) return null;

    return JSON.parse(raw) as BackendUser;
  } catch {
    return null;
  }
};

const getBackendSuperAdmin = (): CurrentUser | null => {
  const backendUser = getBackendUser();

  if (!backendUser) return null;

  return mapBackendSuperAdmin(backendUser);
};

const getBackendAdmin = (): CurrentUser | null => {
  const backendUser = getBackendUser();

  if (!backendUser) return null;

  return mapBackendAdmin(backendUser);
};

export const getNamaBidang = (id: string): string => {
  if (id === "ALL") return "Semua Bidang";

  const bidang = DAFTAR_BIDANG.find(
    (b) => b.id === id
  );

  if (bidang) return bidang.nama;

  const bidangDariBackend = getBackendUser()?.bidang;

  if (
    bidangDariBackend &&
    (
      String(bidangDariBackend.id) === id ||
      bidangDariBackend.nama_bidang === id
    )
  ) {
    return bidangDariBackend.nama_bidang;
  }

  return id;
};

export const getAdminList = (): AdminAccount[] => {
  if (typeof window === "undefined") return DEFAULT_ADMINS;

  try {
    const raw = localStorage.getItem(KEY_ADMIN_LIST);

    if (raw) return JSON.parse(raw);

    localStorage.setItem(KEY_ADMIN_LIST, JSON.stringify(DEFAULT_ADMINS));
    return DEFAULT_ADMINS;
  } catch {
    return DEFAULT_ADMINS;
  }
};

export const getSuperAdminProfile = (): CurrentUser => {
  if (typeof window === "undefined") return DEFAULT_SUPERADMIN;

  return getBackendSuperAdmin() || DEFAULT_SUPERADMIN;
};

export const getCurrentUser = (
  fallbackRole?: "Super Admin" | "Admin Bidang"
): CurrentUser | null => {
  if (typeof window === "undefined") return null;

  try {
    if (fallbackRole === "Super Admin") {
      return getBackendSuperAdmin();
    }

    if (fallbackRole === "Admin Bidang") {
      return getBackendAdmin();
    }

    const backendUser = getBackendUser();

    if (backendUser) {
      const superAdmin = mapBackendSuperAdmin(backendUser);
      if (superAdmin) return superAdmin;

      const admin = mapBackendAdmin(backendUser);
      if (admin) return admin;
    }

    const raw = localStorage.getItem(KEY_CURRENT_USER);

    if (raw) {
      return JSON.parse(raw) as CurrentUser;
    }

    return null;
  } catch {
    return null;
  }
};

export const setCurrentUser = (user: CurrentUser) => {
  if (typeof window === "undefined") return;

  localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(user));
};

export const clearCurrentUser = () => {
  if (typeof window === "undefined") return;

  localStorage.removeItem(KEY_CURRENT_USER);
  localStorage.removeItem("user");
};

export const saveUserProfile = (
  user: CurrentUser,
  updates: { nama: string; nip: string; email: string }
): CurrentUser => {
  const emailBersih = updates.email.trim().toLowerCase();

  const updated: CurrentUser = {
    ...user,
    nama: updates.nama.trim(),
    nip: updates.nip.trim(),
    email: emailBersih,
    username:
      user.role === "Admin Bidang" ? emailBersih : user.username,
  };

  if (typeof window !== "undefined") {
    try {
      const rawCurrentUser = localStorage.getItem(KEY_CURRENT_USER);

      if (rawCurrentUser) {
        const savedUser = JSON.parse(rawCurrentUser) as CurrentUser;

        if (
          String(savedUser.id) === String(user.id) &&
          savedUser.role === user.role
        ) {
          localStorage.setItem(
            KEY_CURRENT_USER,
            JSON.stringify(updated)
          );
        }
      }
    } catch {
      // Data current_user lama tidak digunakan jika formatnya tidak valid.
    }

    try {
      const rawBackendUser = localStorage.getItem(KEY_BACKEND_USER);

      if (rawBackendUser) {
        const backendUser = JSON.parse(rawBackendUser) as BackendUser;

        const roleCocok =
          (user.role === "Super Admin" &&
            backendUser.role === "super_admin") ||
          (user.role === "Admin Bidang" &&
            backendUser.role === "admin_bidang");

        if (
          String(backendUser.id) === String(user.id) &&
          roleCocok
        ) {
          localStorage.setItem(
            KEY_BACKEND_USER,
            JSON.stringify({
              ...backendUser,
              name: updated.nama,
              nip: updated.nip || null,
              email: updated.email,
            })
          );
        }
      }
    } catch {
      // Data Backend lokal tidak diubah jika formatnya tidak valid.
    }

    if (user.role === "Super Admin") {
      localStorage.setItem(
        KEY_SUPERADMIN_PROFILE,
        JSON.stringify(updated)
      );
    }
  }

  return updated;
};

export const getSuperAdminPassword = (): string => {
  if (typeof window === "undefined") return "admin123";

  return localStorage.getItem(KEY_SUPERADMIN_PASSWORD) || "admin123";
};

export const resetSuperAdminPassword = (newPassword: string): void => {
  if (typeof window === "undefined") return;

  localStorage.setItem(KEY_SUPERADMIN_PASSWORD, newPassword);
};

export const changeAdminPassword = (
  userId: string,
  oldPassword: string,
  newPassword: string
): { ok: boolean; message: string } => {
  if (typeof window === "undefined") {
    return { ok: false, message: "Tidak tersedia di server." };
  }

  const admins = getAdminList();
  const target = admins.find((a) => a.id === userId);

  if (!target) {
    return { ok: false, message: "Akun tidak ditemukan." };
  }

  if ((target.password || "") !== oldPassword) {
    return { ok: false, message: "Password lama tidak sesuai." };
  }

  const nextAdmins = admins.map((adm) =>
    adm.id === userId
      ? { ...adm, password: newPassword, wajibGantiPassword: false }
      : adm
  );

  localStorage.setItem(KEY_ADMIN_LIST, JSON.stringify(nextAdmins));

  return { ok: true, message: "Password berhasil diubah." };
};