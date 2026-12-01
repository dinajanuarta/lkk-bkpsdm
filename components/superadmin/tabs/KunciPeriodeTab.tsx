"use client";

import { BULAN_LIST } from "@/lib/constants";

interface KunciPeriodeTabProps {
  selectedTahun: string;
  setSelectedTahun: (tahun: string) => void;
  lockedPeriods: string[];
  toggleLockPeriod: (bulan: string) => void;
}

export default function KunciPeriodeTab({
  selectedTahun,
  setSelectedTahun,
  lockedPeriods,
  toggleLockPeriod,
}: KunciPeriodeTabProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-w-4xl">
      <h3 className="text-xl font-bold text-gray-800 mb-2">Pengaturan Kunci Periode</h3>
      <p className="text-sm text-gray-500 mb-6">
        Kunci periode bulanan secara manual. Admin Bidang tidak dapat mengubah data realisasi di periode yang sudah dikunci.
      </p>
      
      <div className="mb-6 flex items-center gap-4">
        <label className="font-semibold text-gray-700">Pilih Tahun:</label>
        <select 
          value={selectedTahun} 
          onChange={(e) => setSelectedTahun(e.target.value)} 
          className="border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        >
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {BULAN_LIST.map((bulan) => {
          const monthIndex = (BULAN_LIST.indexOf(bulan) + 1).toString().padStart(2, '0');
          const periodKey = `${selectedTahun}-${monthIndex}`;
          
          // Cek apakah periode ini ada di dalam list lockedPeriods
          const isLocked = lockedPeriods.includes(periodKey);

          return (
            <button 
              key={bulan}
              onClick={() => toggleLockPeriod(bulan)}
              className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
                isLocked 
                  ? "bg-red-50 border-red-300 text-red-700" 
                  : "bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
              }`}
            >
              <span className="font-bold text-base">{bulan}</span>
              <span className="text-xs mt-1 font-semibold">
                {isLocked ? "🔒 Terkunci" : "🔓 Terbuka"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}