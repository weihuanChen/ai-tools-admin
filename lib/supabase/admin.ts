import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 创建仅限服务端使用的 Supabase 管理客户端（service_role）。
 * 注意：该客户端拥有完全访问权限，切勿在浏览器端使用或暴露。
 */
export function createAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;

  if (!url) {
    throw new Error("Missing env: NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!serviceKey) {
    throw new Error("Missing env: SUPABASE_SERVICE_KEY");
  }

  return createClient(url, serviceKey);
}


