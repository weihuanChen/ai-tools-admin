"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TOOL_TAGS } from "@/lib/constants";

type Submission = {
  id: number;
  user_id: string;
  tool_name?: string;
  description?: string;
  category_id?: number;
  website_url?: string;
  icon_path?: string;
  features?: unknown;
  tags?: unknown;
  slug?: string;
  status: string;
  preview_images?: unknown;
  review_notes?: string | null;
  reject_reason?: string | null;
  created_at: string;
  user_email?: string | null;
  user_name?: string | null;
};

export default function AdminReviewPage() {
  const [list, setList] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/submissions?status=pending", { cache: "no-store" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "获取待审核列表失败");
      setList(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const review = async (id: number, action: "approve" | "reject") => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/submissions/${id}/${action}`, { method: "POST" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "操作失败");
      await fetchList();
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">待审核提交</h2>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中...</p>
      ) : (
        <div className="border rounded">
          <div className="grid grid-cols-7 gap-2 text-sm font-medium p-3 border-b">
            <div>ID</div>
            <div>用户名</div>
            <div>邮箱</div>
            <div>状态</div>
            <div>时间</div>
            <div>详情</div>
            <div>操作</div>
          </div>
          {list.map((s) => (
            <div key={s.id} className="grid grid-cols-7 gap-2 p-3 border-b text-sm items-center">
              <div>{s.id}</div>
              <div className="truncate">{s.user_name || '-'}</div>
              <div className="truncate">{s.user_email || '-'}</div>
              <div>{s.status}</div>
              <div>{new Date(s.created_at).toLocaleString()}</div>
              <div>
                <DetailsDrawer submission={s} />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => review(s.id, "approve")}>通过</Button>
                <Button size="sm" variant="destructive" onClick={() => review(s.id, "reject")}>拒绝</Button>
              </div>
            </div>
          ))}
          {list.length === 0 && (
            <div className="p-3 text-sm text-muted-foreground">暂无待审核提交</div>
          )}
        </div>
      )}
    </div>
  );
}

function DetailsDrawer({ submission }: { submission: Submission }) {
  const [open, setOpen] = useState(false);
  const tagValueToLabel: Record<string, string> = Object.fromEntries(
    TOOL_TAGS.map((t) => [t.value, t.label]),
  );

  type PreviewImage = {
    id: string;
    url: string;
    filename: string;
    alt: string;
    description?: string;
    sort_order: number;
    size: number;
    width: number;
    height: number;
    uploaded_at: string;
  };

  const previewList: PreviewImage[] = Array.isArray(submission.preview_images)
    ? (submission.preview_images as unknown[])
        .map((item: unknown) => {
          if (
            item &&
            typeof item === "object" &&
            "url" in (item as Record<string, unknown>) &&
            "id" in (item as Record<string, unknown>)
          ) {
            return item as PreviewImage;
          }
          if (typeof item === "string") {
            const fallback: PreviewImage = {
              id: `${Math.random().toString(36).slice(2)}`,
              url: item,
              filename: item.split("/").pop() || item,
              alt: "preview",
              sort_order: 0,
              size: 0,
              width: 0,
              height: 0,
              uploaded_at: new Date().toISOString(),
            };
            return fallback;
          }
          return null;
        })
        .filter(Boolean) as PreviewImage[]
    : [];

  const featureList: string[] = Array.isArray(submission.features)
    ? (submission.features as unknown[]).map((f: unknown) => String(f))
    : [];
  const tagList: string[] = Array.isArray(submission.tags)
    ? (submission.tags as unknown[]).map((t: unknown) => String(t))
    : [];
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>详情</Button>
      {open && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-full max-w-xl bg-background shadow-xl">
            <div className="p-4 border-b flex items-center justify-between">
              <div className="font-semibold">提交详情</div>
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>关闭</Button>
            </div>
            <div className="p-4 space-y-4 overflow-auto h-[calc(100%-56px)]">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">基础信息</CardTitle>
                </CardHeader>
                <CardContent className="text-sm grid grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">工具名称：</span>{submission.tool_name || '-'}</div>
                  <div><span className="text-muted-foreground">分类ID：</span>{submission.category_id ?? '-'}</div>
                  <div className="col-span-2"><span className="text-muted-foreground">描述：</span>{submission.description || '-'}</div>
                  <div className="col-span-2"><span className="text-muted-foreground">官网链接：</span>{submission.website_url || '-'}</div>
                  <div className="col-span-2"><span className="text-muted-foreground">Slug：</span>{submission.slug || '-'}</div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">图标：</span>
                    {submission.icon_path ? (
                      <img src={submission.icon_path as string} alt="icon" className="mt-2 h-10 w-10 object-cover rounded" />
                    ) : (
                      <span>-</span>
                    )}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">JSON 字段</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-4">
                  <div>
                    <div className="text-muted-foreground mb-2">features</div>
                    <div className="flex flex-wrap gap-2">
                      {featureList.map((f, idx) => (
                        <Badge key={idx} variant="secondary">{f}</Badge>
                      ))}
                      {featureList.length === 0 && (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-2">tags</div>
                    <div className="flex flex-wrap gap-2">
                      {tagList.map((t, idx) => (
                        <Badge key={idx} variant="outline">{tagValueToLabel[t] || t}</Badge>
                      ))}
                      {tagList.length === 0 && (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground mb-2">preview_images</div>
                    <div className="grid grid-cols-2 gap-2">
                      {previewList.map((p) => (
                        <div key={p.id} className="space-y-1">
                          <img src={p.url} alt={p.alt || "preview"} className="w-full h-32 object-cover rounded" />
                          <div className="text-[11px] text-muted-foreground truncate">{p.filename}</div>
                        </div>
                      ))}
                      {previewList.length === 0 && (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


