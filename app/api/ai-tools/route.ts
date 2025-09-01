import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    
    const admin = createAdminClient();

    // 如果是查询特定slug，用于验证唯一性
    if (slug) {
      // 检查ai_tools表中是否存在该slug
      const { data: aiToolData, error: aiToolError } = await admin
        .from("ai_tools")
        .select("id,slug")
        .eq("slug", slug)
        .maybeSingle();
      
      if (aiToolError) throw aiToolError;

      // 检查tool_submissions表中是否存在该slug
      const { data: submissionData, error: submissionError } = await admin
        .from("tool_submissions")
        .select("id,slug")
        .eq("slug", slug)
        .maybeSingle();
      
      if (submissionError) throw submissionError;

      // 如果任一表中存在该slug，则认为已被使用
      const exists = !!aiToolData || !!submissionData;
      
      return NextResponse.json({ 
        success: true, 
        exists,
        data: exists ? [aiToolData || submissionData] : [],
        source: aiToolData ? 'ai_tools' : submissionData ? 'tool_submissions' : null
      });
    }

    // 正常的分页查询
    const page = Number(searchParams.get("page") || 1);
    const pageSize = Number(searchParams.get("pageSize") || 10);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await admin
      .from("ai_tools")
      .select("id,name,slug,category_id,status,created_at,updated_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (error) throw error;

    return NextResponse.json({ success: true, data, page, pageSize, total: count ?? 0 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      slug,
      description,
      short_description,
      category_id,
      website_url,
      icon,
      features,
      tags,
      preview_images,
      status = "active"
    } = body;

    // 验证必填字段
    if (!name || !slug || !description || !category_id) {
      return NextResponse.json(
        { success: false, message: "工具名称、Slug、描述和分类为必填项" },
        { status: 400 }
      );
    }

    // 验证功能特性
    if (!features || features.length === 0) {
      return NextResponse.json(
        { success: false, message: "请至少添加一个功能特性" },
        { status: 400 }
      );
    }

    // 验证标签
    if (!tags || tags.length === 0) {
      return NextResponse.json(
        { success: false, message: "请至少选择一个标签" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 检查slug是否已存在（检查ai_tools和tool_submissions表）
    const { data: existingTool, error: toolCheckError } = await admin
      .from("ai_tools")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (toolCheckError) throw toolCheckError;
    
    const { data: existingSubmission, error: submissionCheckError } = await admin
      .from("tool_submissions")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (submissionCheckError) throw submissionCheckError;

    if (existingTool || existingSubmission) {
      const source = existingTool ? "已发布工具" : "待审核提交";
      return NextResponse.json(
        { success: false, message: `该Slug已被${source}使用` },
        { status: 400 }
      );
    }

    // 检查分类是否存在
    const { data: category, error: categoryError } = await admin
      .from("tool_categories")
      .select("id")
      .eq("id", category_id)
      .eq("is_active", true)
      .maybeSingle();

    if (categoryError) throw categoryError;
    if (!category) {
      return NextResponse.json(
        { success: false, message: "选择的分类不存在或已停用" },
        { status: 400 }
      );
    }

    // 插入新工具
    const { error } = await admin
      .from("ai_tools")
      .insert({
        name,
        slug,
        description,
        short_description: short_description || null,
        category_id,
        website_url: website_url || null,
        icon: icon || null,
        features: features || [],
        tags: tags || [],
        preview_images: preview_images || [],
        status,
        is_featured: false,
        is_new: true, // 新添加的工具标记为新工具
        view_count: 0,
        favorite_count: 0,
        rating_count: 0
      });

    if (error) throw error;

    return NextResponse.json({ success: true, message: "AI工具添加成功" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id || !Number.isFinite(Number(id))) {
      return NextResponse.json(
        { success: false, message: "工具ID无效" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 检查工具是否存在
    const { data: existingTool, error: checkError } = await admin
      .from("ai_tools")
      .select("id,name")
      .eq("id", Number(id))
      .maybeSingle();

    if (checkError) throw checkError;
    if (!existingTool) {
      return NextResponse.json(
        { success: false, message: "工具不存在" },
        { status: 404 }
      );
    }

    // 删除工具
    const { error: deleteError } = await admin
      .from("ai_tools")
      .delete()
      .eq("id", Number(id));

    if (deleteError) throw deleteError;

    return NextResponse.json({ 
      success: true, 
      message: `工具"${existingTool.name}"删除成功` 
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


