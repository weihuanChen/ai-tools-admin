import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const submissionId = Number(params.id);
    if (!Number.isFinite(submissionId)) {
      return NextResponse.json({ success: false, message: "ID 无效" }, { status: 400 });
    }

    const admin = createAdminClient();
    // 获取当前审核管理员
    const supa = await createServerClient();
    const { data: claimsData } = await supa.auth.getClaims();
    const reviewerId = claimsData?.claims?.sub ?? null;

    // 读取提交记录详情
    const { data: submission, error: subErr } = await admin
      .from("tool_submissions")
      .select("*")
      .eq("id", submissionId)
      .maybeSingle();
    if (subErr) throw subErr;
    if (!submission) {
      return NextResponse.json({ success: false, message: "提交不存在" }, { status: 404 });
    }

    // 检查ai_tools表中是否已存在该slug
    const { data: existingTool, error: slugCheckError } = await admin
      .from("ai_tools")
      .select("id")
      .eq("slug", submission.slug)
      .maybeSingle();

    if (slugCheckError) throw slugCheckError;
    if (existingTool) {
      return NextResponse.json(
        { success: false, message: `Slug "${submission.slug}" 已在ai_tools表中存在，无法审核通过` },
        { status: 400 }
      );
    }

    // 将提交记录写入 ai_tools
    const toInsert: Record<string, any> = {
      name: submission.tool_name,
      slug: submission.slug,
      description: submission.description,
      short_description: submission.short_description ?? null,
      category_id: submission.category_id,
      icon: submission.icon_path ?? null,
      website_url: submission.website_url ?? null,
      features: submission.features ?? null,
      tags: submission.tags ?? null,
      preview_images: submission.preview_images ?? null,
      status: "active",
      approved_by: reviewerId,
      approved_at: new Date().toISOString(),
    };

    const { data: toolRow, error: insertErr } = await admin
      .from("ai_tools")
      .insert(toInsert)
      .select("id")
      .maybeSingle();
    if (insertErr) throw insertErr;

    const approvedToolId = toolRow?.id ?? null;

    // 回写提交记录的审核信息
    const { error: updErr } = await admin
      .from("tool_submissions")
      .update({
        status: "approved",
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
        approved_tool_id: approvedToolId,
        review_notes: null,
        reject_reason: null,
      })
      .eq("id", submissionId);
    if (updErr) throw updErr;

    return NextResponse.json({ success: true, message: "已通过并创建工具", tool_id: approvedToolId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


