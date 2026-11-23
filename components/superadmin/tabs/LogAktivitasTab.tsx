"use client";

import { ActivityLog } from "@/types/lkk";

interface LogAktivitasTabProps {
  logList: ActivityLog[];
}

export default function LogAktivitasTab({ logList }: LogAktivitasTabProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-bold text-gray-800 mb-6">Log Aktivitas Sistem</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-100 text-gray-700">
            <tr>
              <th className="border p-3">Waktu</th>
              <th className="border p-3">Pengguna</th>
              <th className="border p-3">Aksi</th>
              <th className="border p-3">Detail</th>
            </tr>
          </thead>
          <tbody>
            {logList.length === 0 ? (
              <tr>
                <td colSpan={4} className="border p-4 text-center text-gray-500">
                  Belum ada log aktivitas.
                </td>
              </tr>
            ) : (
              logList.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="border p-3 text-gray-500 whitespace-nowrap">{log.waktu}</td>
                  <td className="border p-3 font-medium text-[#1e3a8a]">{log.user}</td>
                  <td className="border p-3">
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">
                      {log.aksi}
                    </span>
                  </td>
                  <td className="border p-3 text-gray-700">{log.detail}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
