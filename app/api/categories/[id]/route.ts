import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { is_active } = body;

    if (typeof is_active !== "boolean") {
      return NextResponse.json(
        { success: false, message: "is_active 字段必须为布尔值" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 更新分类状态
    const { error } = await admin
      .from("tool_categories")
      .update({ is_active })
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ 
      success: true, 
      message: `分类已${is_active ? "启用" : "禁用"}` 
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
