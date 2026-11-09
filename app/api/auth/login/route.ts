import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (username === "superadmin" && password === "admin123") {
      return NextResponse.json({
        status: "success",
        message: "Login berhasil",
        data: { username: "superadmin", role: "Super Admin", bidang_id: "ALL" }
      });
    } 
    
    if (username === "admin_bidang1" && password === "bidang123") {
      return NextResponse.json({
        status: "success",
        message: "Login berhasil",
        data: { username: "admin_bidang1", role: "Admin Bidang", bidang_id: "BID001" }
      });
    }

    return NextResponse.json(
      { status: "error", message: "Username atau password salah!" },
      { status: 401 }
    );

  } catch (error) {
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}