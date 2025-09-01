import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    // 仅统计启用中的工具
    const { count: toolCount, error: toolsErr } = await admin
      .from("ai_tools")
      .select("id", { count: "exact", head: true })
      .eq("status", "active");
    if (toolsErr) throw toolsErr;

    // 仅统计启用中的分类
    console.time("admin-dashboard:fetch-categories-count");
    const { count: categoryCount, error: catErr } = await admin
      .from("tool_categories")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);
    if (catErr) throw catErr;
    console.timeEnd("admin-dashboard:fetch-categories-count");
    console.log("admin-dashboard:categories-count", categoryCount);

    const { count: submissionsToday, error: subTodayErr } = await admin
      .from("tool_submissions")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(new Date().toDateString()).toISOString());
    if (subTodayErr) throw subTodayErr;

    const { count: pendingSubmissions, error: pendingErr } = await admin
      .from("tool_submissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    if (pendingErr) throw pendingErr;

    return NextResponse.json({
      success: true,
      data: { toolCount, categoryCount, submissionsToday, pendingSubmissions },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


