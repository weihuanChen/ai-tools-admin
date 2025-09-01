import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || 1);
    const pageSize = Number(searchParams.get("pageSize") || 20);

    const admin = createAdminClient();

    // 获取所有用户
    const { data: users, error: usersError, count } = await admin.auth.admin.listUsers({
      page: page,
      perPage: pageSize,
    });

    if (usersError) throw usersError;

    // 获取管理员列表
    const { data: adminUsers, error: adminError } = await admin
      .from("admin_users")
      .select("user_id");

    if (adminError) throw adminError;

    const adminUserIds = new Set(adminUsers?.map(u => u.user_id) || []);

    // 格式化用户数据并标记管理员状态
    const formattedUsers = users?.users?.map(user => ({
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at,
      is_admin: adminUserIds.has(user.id),
    })) || [];

    return NextResponse.json({
      success: true,
      data: formattedUsers,
      total: count || 0,
      page,
      pageSize,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
