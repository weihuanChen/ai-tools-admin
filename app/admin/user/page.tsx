"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Copy, ChevronLeft, ChevronRight } from "lucide-react";

type User = {
  id: string;
  email: string | null;
  user_metadata: {
    name?: string;
    full_name?: string;
  } | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin?: boolean;
};

export default function AdminUserPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userIdToAdd, setUserIdToAdd] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [pageSize] = useState(20);

  const fetchUsers = async (page: number = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/users?page=${page}&pageSize=${pageSize}`, { cache: "no-store" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "获取用户列表失败");
      setUsers(json.data);
      setTotalUsers(json.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const addAdmin = async () => {
    if (!userIdToAdd.trim()) {
      setError("请输入用户UUID");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userIdToAdd.trim() }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "添加管理员失败");
      setUserIdToAdd("");
      await fetchUsers(currentPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const removeAdmin = async (userId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin-users?user_id=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "移除管理员失败");
      await fetchUsers(currentPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // 可以添加一个临时的成功提示
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    fetchUsers(newPage);
  };

  const totalPages = Math.ceil(totalUsers / pageSize);

  useEffect(() => {
    fetchUsers(1);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">用户管理</h2>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-base">添加管理员</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="输入用户UUID，如 00000000-0000-0000-0000-000000000000"
              value={userIdToAdd}
              onChange={(e) => setUserIdToAdd(e.target.value)}
              disabled={loading}
            />
            <Button onClick={addAdmin} disabled={loading}>添加管理员</Button>
          </div>
          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">用户列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">加载中...</p>
          ) : (
            <>
              <div className="border rounded">
                <div className="grid grid-cols-7 gap-2 text-sm font-medium p-3 border-b">
                  <div>用户UUID</div>
                  <div>用户名</div>
                  <div>邮箱</div>
                  <div>创建时间</div>
                  <div>最后登录</div>
                  <div>管理员</div>
                  <div>操作</div>
                </div>
                {users.map((user) => (
                  <div key={user.id} className="grid grid-cols-7 gap-2 p-3 border-b text-sm items-center">
                    <div className="flex items-center gap-2">
                      <span className="truncate">{user.id}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(user.id)}
                        className="h-6 w-6 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="truncate">
                      {user.user_metadata?.name || user.user_metadata?.full_name || '-'}
                    </div>
                    <div className="truncate">{user.email || '-'}</div>
                    <div>{new Date(user.created_at).toLocaleString()}</div>
                    <div>
                      {user.last_sign_in_at 
                        ? new Date(user.last_sign_in_at).toLocaleString()
                        : '-'
                      }
                    </div>
                    <div>
                      {user.is_admin ? (
                        <span className="text-green-600 font-medium">是</span>
                      ) : (
                        <span className="text-muted-foreground">否</span>
                      )}
                    </div>
                    <div>
                      {user.is_admin && (
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          onClick={() => removeAdmin(user.id)}
                        >
                          移除管理员
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {users.length === 0 && (
                  <div className="p-3 text-sm text-muted-foreground">暂无用户</div>
                )}
              </div>

              {/* 分页器 */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    共 {totalUsers} 个用户，第 {currentPage} / {totalPages} 页
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      上一页
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= totalPages}
                    >
                      下一页
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


