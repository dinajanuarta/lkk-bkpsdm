"use client";

import { useMemo, useState } from "react";
import { ActivityLog } from "@/types/lkk";

interface LogAktivitasTabProps {
  logList: ActivityLog[];
  isLoading: boolean;
}

export default function LogAktivitasTab({
  logList,
  isLoading,
}: LogAktivitasTabProps) {
  const [kataKunci, setKataKunci] = useState("");

  // Format waktu WITA: 30 Nov 2026, 17.30
  const formatWaktu = (waktu: string) => {
    if (!waktu) return "-";

    const tanggal = new Date(waktu);

    if (isNaN(tanggal.getTime())) {
      return waktu;
    }

    const bagianWaktu = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(tanggal);

    const ambil = (jenis: string) =>
      bagianWaktu.find((bagian) => bagian.type === jenis)?.value ?? "";

    return `${ambil("day")} ${ambil("month")} ${ambil("year")}, ${ambil("hour")}.${ambil("minute")}`;
  };

  // Menyesuaikan label Role dari Backend.
  const formatRole = (role?: string | null) => {
    if (!role) return "-";

    const roleNormal = role.toLowerCase().replace(/[\s-]+/g, "_");

    if (roleNormal === "super_admin") return "Super Admin";
    if (roleNormal === "admin_bidang") return "Admin Bidang";

    return role;
  };

  // Warna badge Role.
  const warnaRole = (role?: string | null) => {
    if (!role) return "bg-gray-100 text-gray-600";

    const roleNormal = role.toLowerCase().replace(/[\s-]+/g, "_");

    if (roleNormal === "super_admin") {
      return "bg-blue-50 text-blue-700";
    }

    if (roleNormal === "admin_bidang") {
      return "bg-gray-100 text-gray-600";
    }

    return "bg-gray-100 text-gray-600";
  };

  // Warna badge berdasarkan jenis aktivitas.
  const warnaAktivitas = (aksi: string) => {
    const aktivitas = aksi.toLowerCase();

    if (aktivitas.includes("create") || aktivitas.includes("tambah")) {
      return "bg-emerald-50 text-emerald-700";
    }

    if (aktivitas.includes("update") || aktivitas.includes("ubah")) {
      return "bg-amber-50 text-amber-700";
    }

    if (aktivitas.includes("delete") || aktivitas.includes("hapus")) {
      return "bg-red-50 text-red-700";
    }

    if (
      aktivitas.includes("reset") ||
      aktivitas.includes("password") ||
      aktivitas.includes("kunci")
    ) {
      return "bg-amber-50 text-amber-700";
    }

    return "bg-blue-50 text-blue-700";
  };

  // Pencarian berdasarkan seluruh kolom tabel.
  const logTerfilter = useMemo(() => {
    const kataKunciNormal = kataKunci.trim().toLowerCase();

    if (!kataKunciNormal) return logList;

    return logList.filter((log) => {
      const dataPencarian = [
        formatWaktu(log.waktu),
        log.waktu,
        log.user,
        formatRole(log.role),
        log.role,
        log.aksi,
        log.detail,
      ];

      return dataPencarian.some((data) =>
        String(data ?? "").toLowerCase().includes(kataKunciNormal)
      );
    });
  }, [logList, kataKunci]);

  const jumlahId = new Map<string, number>();

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-800">
          Log Aktivitas Sistem
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          Riwayat aktivitas pengguna dalam sistem.
        </p>
      </div>

      {/* Kolom pencarian */}
      <div className="mb-5">
        <div className="relative w-full max-w-md">
          <input
            type="search"
            value={kataKunci}
            onChange={(e) => setKataKunci(e.target.value)}
            placeholder="Cari waktu, pengguna, role, aktivitas, atau detail..."
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div className="w-full overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full min-w-[720px] table-fixed text-sm text-left border-collapse">
          <colgroup>
            <col className="w-[18%]" />
            <col className="w-[19%]" />
            <col className="w-[13%]" />
            <col className="w-[20%]" />
            <col className="w-[30%]" />
          </colgroup>

          <thead>
            <tr className="bg-[#1D4ED8] text-white uppercase tracking-wide text-xs">
              <th className="px-2 py-4 font-semibold whitespace-normal break-words align-middle">
                Waktu Aktivitas
              </th>
              <th className="px-2 py-4 font-semibold whitespace-normal break-words align-middle">
                Nama Pengguna
              </th>
              <th className="px-2 py-4 font-semibold whitespace-normal break-words align-middle">
                Role
              </th>
              <th className="px-2 py-4 font-semibold whitespace-normal break-words align-middle">
                Aktivitas
              </th>
              <th className="px-2 py-4 font-semibold whitespace-normal break-words align-middle">
                Detail Perubahan
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-blue-100">
            {logTerfilter.length > 0 ? (
              <>
                {logTerfilter.map((log, index) => {
                  const id = String(log.id);
                  const jumlahSebelumnya = jumlahId.get(id) ?? 0;

                  jumlahId.set(id, jumlahSebelumnya + 1);

                  const uniqueKey =
                    jumlahSebelumnya === 0
                      ? id
                      : `${id}-${jumlahSebelumnya}-${index}`;

                  return (
                    <tr
                      key={uniqueKey}
                      className="odd:bg-white even:bg-blue-50/50 hover:bg-blue-100/60 transition-colors"
                    >
                      <td className="px-2 py-4 text-gray-700 font-medium whitespace-normal break-words align-top tabular-nums">
                        {formatWaktu(log.waktu)}
                      </td>

                      <td className="px-2 py-4 text-gray-800 font-semibold whitespace-normal break-words align-top">
                        {log.user || "Pengguna tidak diketahui"}
                      </td>

                      <td className="px-2 py-4 whitespace-normal break-words align-top">
                        <span
                          className={`inline-block max-w-full px-3 py-1 rounded-full text-xs font-semibold text-center leading-relaxed break-words ${warnaRole(log.role)}`}
                        >
                          {formatRole(log.role)}
                        </span>
                      </td>

                      <td className="px-2 py-4 whitespace-normal break-words align-top">
                        <span
                          className={`inline-block max-w-full px-3 py-1 rounded-full text-xs font-bold text-center leading-relaxed break-words ${warnaAktivitas(log.aksi || "")}`}
                        >
                          {log.aksi || "-"}
                        </span>
                      </td>

                      <td className="px-2 py-4 text-gray-600 leading-relaxed whitespace-normal break-words align-top">
                        {log.detail || "-"}
                      </td>
                    </tr>
                  );
                })}

                {isLoading && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-5 text-center text-gray-500"
                    >
                      Memuat log aktivitas lainnya...
                    </td>
                  </tr>
                )}
              </>
            ) : isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-gray-500"
                >
                  Memuat log aktivitas...
                </td>
              </tr>
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-gray-500"
                >
                  {kataKunci.trim()
                    ? "Log aktivitas yang kamu cari tidak ditemukan."
                    : "Belum ada log aktivitas."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}