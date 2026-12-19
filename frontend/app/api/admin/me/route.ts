import { NextResponse } from "next/server";
import { isServerAdmin } from "@/lib/adminAuth";

export async function GET() {
  const isAdmin = await isServerAdmin();
  return NextResponse.json({ isAdmin });
}
