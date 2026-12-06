import { AdminAccount, CurrentUser } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";

const KEY_CURRENT_USER = "current_user";
const KEY_SUPERADMIN_PROFILE = "superadmin_profile";
const KEY_ADMIN_LIST = "admin_list";

export const DEFAULT_SUPERADMIN: CurrentUser = {
  id: "USR-001",
  nama: "Super Admin BKPSDM",
  username: "superadmin",
  email: "superadmin@gmail.com",
  nip: "198001012005011001",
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

export const getNamaBidang = (id: string): string => {
  if (id === "ALL") return "Semua Bidang";
  return DAFTAR_BIDANG.find((b) => b.id === id)?.nama || id;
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
  try {
    const raw = localStorage.getItem(KEY_SUPERADMIN_PROFILE);
    if (raw) {
      return { ...DEFAULT_SUPERADMIN, ...JSON.parse(raw), role: "Super Admin", bidang_id: "ALL" };
    }
    return DEFAULT_SUPERADMIN;
  } catch {
    return DEFAULT_SUPERADMIN;
  }
};

export const getCurrentUser = (fallbackRole?: "Super Admin" | "Admin Bidang"): CurrentUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY_CURRENT_USER);
    if (raw) {
      return JSON.parse(raw) as CurrentUser;
    }
    if (fallbackRole === "Super Admin") {
      return getSuperAdminProfile();
    }
    if (fallbackRole === "Admin Bidang") {
      const admins = getAdminList();
      const first = admins.find((a) => a.isActive !== false) || admins[0];
      if (first) {
        return {
          id: first.id,
          nama: first.nama || first.username,
          username: first.username,
          email: first.email || first.username,
          nip: first.nip,
          role: "Admin Bidang",
          bidang_id: first.bidang_id || "BID001",
          avatar: first.avatar || "",
          isActive: first.isActive !== false,
        };
      }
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
    username: user.role === "Admin Bidang" ? emailBersih : user.username,
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(updated));

    if (user.role === "Super Admin") {
      localStorage.setItem(KEY_SUPERADMIN_PROFILE, JSON.stringify(updated));
    } else {
      const admins = getAdminList();
      const nextAdmins = admins.map((adm) =>
        adm.id === user.id
          ? {
              ...adm,
              nama: updated.nama,
              nip: updated.nip,
              email: updated.email,
              username: updated.email,
            }
          : adm
      );
      localStorage.setItem(KEY_ADMIN_LIST, JSON.stringify(nextAdmins));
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
    adm.id === userId ? { ...adm, password: newPassword, wajibGantiPassword: false } : adm
  );
  localStorage.setItem(KEY_ADMIN_LIST, JSON.stringify(nextAdmins));
  return { ok: true, message: "Password berhasil diubah." };
};
