"use client";

import { useState, useEffect } from "react";

interface Notifikasi {
  id: string;
  tipe: "info" | "warning" | "success";
  pesan: string;
  waktu: string;
  isRead: boolean;
}

export default function AdminNotifikasi() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notifikasi[]>([]);

  useEffect(() => {
    const savedNotifs = localStorage.getItem("notifikasi_admin_bidang1");
    if (savedNotifs) {
      setNotifs(JSON.parse(savedNotifs));
    } else {
      const dummy: Notifikasi[] = [
        { id: "1", tipe: "info", pesan: "Selamat datang di Sistem LKK BKPSDM.", waktu: new Date().toLocaleString('id-ID'), isRead: false },
        { id: "2", tipe: "warning", pesan: "Jangan lupa isi realisasi bulan ini sebelum tanggal 5!", waktu: new Date().toLocaleString('id-ID'), isRead: false },
      ];
      setNotifs(dummy);
      localStorage.setItem("notifikasi_admin_bidang1", JSON.stringify(dummy));
    }
  }, []);

  const unreadCount = notifs.filter(n => !n.isRead).length;

  const markAllAsRead = () => {
    const updated = notifs.map(n => ({ ...n, isRead: true }));
    setNotifs(updated);
    localStorage.setItem("notifikasi_admin_bidang1", JSON.stringify(updated));
  };

  return (
    // Pastikan pembungkusnya relative
    <div className="relative">
      <button 
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) markAllAsRead(); 
        }}
        className="relative p-2 text-white hover:bg-white/10 rounded-full transition cursor-pointer"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {/* DROPDOWN NOTIFIKASI */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 max-w-sm bg-white rounded-xl shadow-2xl border border-gray-200 z-[999] overflow-hidden">
          <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
            <h3 className="font-bold text-gray-800">Notifikasi</h3>
            <span className="text-xs text-blue-600 cursor-pointer hover:underline" onClick={markAllAsRead}>
              Tandai semua dibaca
            </span>
          </div>
          
          <div className="max-h-80 overflow-y-auto">
            {notifs.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-sm">Tidak ada notifikasi.</div>
            ) : (
              notifs.map((n) => (
                <div key={n.id} className={`p-4 border-b hover:bg-gray-50 transition ${!n.isRead ? 'bg-blue-50/50' : ''}`}>
                  <div className="flex gap-3">
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${n.tipe === 'warning' ? 'bg-yellow-500' : n.tipe === 'success' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                    <div>
                      <p className={`text-sm ${!n.isRead ? 'font-bold text-gray-800' : 'text-gray-600'}`}>{n.pesan}</p>
                      <p className="text-xs text-gray-400 mt-1">{n.waktu}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}