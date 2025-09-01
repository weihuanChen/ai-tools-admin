import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("admin_users")
      .select("id,user_id,role,created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId: string | undefined = body?.user_id;
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "缺少参数：user_id" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    // 防止重复添加（唯一索引已约束，这里先查再插）
    const { data: exists, error: existsErr } = await admin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (existsErr) throw existsErr;
    if (exists) {
      return NextResponse.json({ success: true, message: "该用户已是管理员" });
    }

    const { error } = await admin
      .from("admin_users")
      .insert({ user_id: userId, role: "admin" });
    if (error) throw error;

    return NextResponse.json({ success: true, message: "添加管理员成功" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("user_id");
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "缺少参数：user_id" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("admin_users")
      .delete()
      .eq("user_id", userId);
    if (error) throw error;

    return NextResponse.json({ success: true, message: "移除管理员成功" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


