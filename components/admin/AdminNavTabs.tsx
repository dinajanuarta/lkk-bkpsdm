"use client";

interface AdminNavTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function AdminNavTabs({ activeTab, onTabChange }: AdminNavTabsProps) {
  return (
    <div className="bg-gray-100 border-b border-gray-300 px-4 sm:px-6 print:hidden">
      <div className="flex gap-2 sm:gap-4 max-w-[1400px] mx-auto overflow-x-auto">
        <button 
          onClick={() => onTabChange("beranda")} 
          className={`whitespace-nowrap py-3 px-3 sm:px-4 text-sm sm:text-base font-semibold border-b-4 transition cursor-pointer ${
            activeTab === "beranda" ? "border-[#1e3a8a] text-[#1e3a8a]" : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
           Beranda
        </button>
        <button 
          onClick={() => onTabChange("input")} 
          className={`whitespace-nowrap py-3 px-3 sm:px-4 text-sm sm:text-base font-semibold border-b-4 transition cursor-pointer ${
            activeTab === "input" ? "border-[#1e3a8a] text-[#1e3a8a]" : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
           Input Realisasi
        </button>
      </div>
    </div>
  );
}
