import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tool_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, slug, description, icon, sort_order, is_active } = body;

    // 验证必填字段
    if (!name || !slug) {
      return NextResponse.json(
        { success: false, message: "分类名称和Slug为必填项" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 检查slug是否已存在
    const { data: existing, error: checkError } = await admin
      .from("tool_categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (checkError) throw checkError;
    if (existing) {
      return NextResponse.json(
        { success: false, message: "该Slug已存在" },
        { status: 400 }
      );
    }

    // 插入新分类
    const { error } = await admin
      .from("tool_categories")
      .insert({
        name,
        slug,
        description: description || null,
        icon: icon || null,
        sort_order: sort_order || 0,
        is_active: is_active !== false, // 默认为true
      });

    if (error) throw error;

    return NextResponse.json({ success: true, message: "分类创建成功" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
