import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const submissionId = Number(params.id);
    if (!Number.isFinite(submissionId)) {
      return NextResponse.json({ success: false, message: "ID 无效" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("tool_submissions")
      .update({ status: "rejected" })
      .eq("id", submissionId);
    if (error) throw error;
    return NextResponse.json({ success: true, message: "已拒绝" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}


