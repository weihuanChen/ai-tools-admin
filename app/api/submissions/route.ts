import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "pending";
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tool_submissions")
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("tool_submissions query error:", error);
      throw error;
    }

    // 追加用户信息（用户名/邮箱）
    const userIds = Array.from(new Set((data || []).map((d: any) => d.user_id))).filter(Boolean);
    let usersMap: Record<string, { email: string | null; name: string | null }> = {};
    if (userIds.length > 0) {
      // 首选查询 auth.users 表
      const { data: users, error: usersErr } = await admin
        .from("auth.users")
        .select("id, email, raw_user_meta_data")
        .in("id", userIds);

      if (!usersErr && users) {
        usersMap = (users || []).reduce((acc: any, u: any) => {
          const meta = (u?.raw_user_meta_data as any) || {};
          const name = meta.name || meta.full_name || null;
          acc[u.id] = { email: u.email ?? null, name };
          return acc;
        }, {} as Record<string, { email: string | null; name: string | null }>);
      } else {
        // 回退：逐个使用 Auth Admin 获取，保证兼容性
        console.warn("auth.users 查询失败，回退到 auth.admin：", usersErr);
        const authAdmin = (admin as any).auth?.admin;
        if (authAdmin) {
          const results = await Promise.all(
            userIds.map(async (uid) => {
              try {
                const { data: u } = await authAdmin.getUserById(uid);
                const meta = (u?.user?.user_metadata as any) || {};
                const name = meta.name || meta.full_name || null;
                return [uid, { email: u?.user?.email ?? null, name }] as const;
              } catch (e) {
                console.error("getUserById error", uid, e);
                return [uid, { email: null, name: null }] as const;
              }
            }),
          );
          usersMap = Object.fromEntries(results);
        }
      }
    }

    const enriched = (data || []).map((d: any) => ({
      ...d,
      user_email: usersMap[d.user_id]?.email ?? null,
      user_name: usersMap[d.user_id]?.name ?? null,
    }));

    return NextResponse.json({ success: true, data: enriched });
  } catch (err: unknown) {
    try {
      console.error("/api/submissions error", err);
    } catch {}
    const message =
      err && typeof err === "object"
        ? ("message" in (err as any) ? (err as any).message : JSON.stringify(err))
        : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


