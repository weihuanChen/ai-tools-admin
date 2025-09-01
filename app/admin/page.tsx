import { headers, cookies } from "next/headers";
import { ToolsTable } from "@/components/tools-table";

async function getData() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") || "http";
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const origin = `${proto}://${host}`;
  const url = `${origin.replace(/\/$/, "")}/api/admin-dashboard`;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  const res = await fetch(url, {
    cache: "no-store",
    headers: { cookie: cookieHeader },
  });
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await res.text();
    throw new Error(`admin-dashboard 非 JSON 响应: ${text.slice(0, 200)}`);
  }
  return res.json();
}

export default async function AdminDashboardPage() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") || "http";
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const base = `${proto}://${host}`.replace(/\/$/, "");
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [{ data }, toolsRes] = await Promise.all([
    getData(),
    fetch(`${base}/api/ai-tools?page=1&pageSize=10`, {
      cache: "no-store",
      headers: { cookie: cookieHeader },
    }),
  ]);
  const toolsCt = toolsRes.headers.get("content-type") || "";
  if (!toolsCt.includes("application/json")) {
    const text = await toolsRes.text();
    throw new Error(`ai-tools 非 JSON 响应: ${text.slice(0, 200)}`);
  }
    const toolsJson = await toolsRes.json();
  const tools: Array<{ id: number; name: string; slug: string; status: string; created_at: string }>
    = toolsJson?.data ?? [];
  const { toolCount, categoryCount, submissionsToday, pendingSubmissions } = data || {};
  const totalTools = toolsJson?.total ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="border rounded p-4"><div className="text-sm text-muted-foreground">AI工具总数</div><div className="text-2xl font-bold">{toolCount ?? '-'}</div></div>
        <div className="border rounded p-4"><div className="text-sm text-muted-foreground">AI分类总数</div><div className="text-2xl font-bold">{categoryCount ?? '-'}</div></div>
        <div className="border rounded p-4"><div className="text-sm text-muted-foreground">今日用户提交</div><div className="text-2xl font-bold">{submissionsToday ?? '-'}</div></div>
        <div className="border rounded p-4"><div className="text-sm text-muted-foreground">待审核提交</div><div className="text-2xl font-bold">{pendingSubmissions ?? '-'}</div></div>
      </div>

      <div className="border rounded p-4">
        <div className="text-lg font-semibold mb-3">AI工具列表</div>
        <ToolsTable
          initialTools={tools}
          initialTotal={totalTools}
          initialPage={1}
          pageSize={10}
        />
      </div>
    </div>
  );
}


