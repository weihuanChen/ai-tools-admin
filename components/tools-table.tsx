"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, ChevronLeft, ChevronRight } from "lucide-react";

interface Tool {
  id: number;
  name: string;
  slug: string;
  status: string;
  created_at: string;
}

interface ToolsTableProps {
  initialTools: Tool[];
  initialTotal: number;
  initialPage: number;
  pageSize: number;
}

export function ToolsTable({ 
  initialTools, 
  initialTotal, 
  initialPage, 
  pageSize 
}: ToolsTableProps) {
  const [tools, setTools] = useState<Tool[]>(initialTools);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);

  const totalPages = Math.ceil(total / pageSize);

  // 获取工具数据
  const fetchTools = async (targetPage: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/ai-tools?page=${targetPage}&pageSize=${pageSize}`);
      if (response.ok) {
        const data = await response.json();
        setTools(data.data || []);
        setTotal(data.total || 0);
        setPage(targetPage);
      } else {
        console.error("获取工具列表失败");
      }
    } catch (error) {
      console.error("获取工具列表失败:", error);
    } finally {
      setLoading(false);
    }
  };

  // 删除工具
  const handleDelete = async (toolId: number, toolName: string) => {
    const confirmed = window.confirm(
      `确定要删除工具"${toolName}"吗？\n\n此操作不可恢复！`
    );
    
    if (!confirmed) return;

    setDeleteLoading(toolId);
    try {
      const response = await fetch(`/api/ai-tools?id=${toolId}`, {
        method: "DELETE",
      });
      
      const result = await response.json();
      
      if (response.ok) {
        alert(result.message || "删除成功");
        // 重新获取当前页数据
        await fetchTools(page);
      } else {
        alert(result.message || "删除失败");
      }
    } catch (error) {
      console.error("删除失败:", error);
      alert("删除失败，请重试");
    } finally {
      setDeleteLoading(null);
    }
  };

  // 切换页面
  const goToPage = (targetPage: number) => {
    if (targetPage >= 1 && targetPage <= totalPages && targetPage !== page) {
      fetchTools(targetPage);
    }
  };

  return (
    <div className="border rounded">
      {/* 表头 */}
      <div className="grid grid-cols-6 gap-2 text-sm font-medium p-3 border-b">
        <div>ID</div>
        <div>名称</div>
        <div>标识</div>
        <div>状态</div>
        <div>创建时间</div>
        <div>操作</div>
      </div>

      {/* 表格内容 */}
      {loading ? (
        <div className="p-6 text-center text-muted-foreground">
          正在加载...
        </div>
      ) : tools.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground">
          暂无数据
        </div>
      ) : (
        tools.map((tool) => (
          <div key={tool.id} className="grid grid-cols-6 gap-2 p-3 border-b text-sm items-center">
            <div>{tool.id}</div>
            <div className="truncate" title={tool.name}>{tool.name}</div>
            <div className="truncate" title={tool.slug}>{tool.slug}</div>
            <div>
              <span 
                className={`inline-block px-2 py-1 text-xs rounded-full ${
                  tool.status === 'active' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {tool.status === 'active' ? '正常' : tool.status}
              </span>
            </div>
            <div>{new Date(tool.created_at).toLocaleString()}</div>
            <div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(tool.id, tool.name)}
                disabled={deleteLoading === tool.id}
                className="h-7 px-2"
              >
                {deleteLoading === tool.id ? (
                  <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
        ))
      )}

      {/* 分页器 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-3 border-t">
          <div className="text-sm text-muted-foreground">
            共 {total} 个工具，第 {page} / {totalPages} 页
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft className="h-4 w-4" />
              上一页
            </Button>
            
            {/* 页码按钮 */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }

                return (
                  <Button
                    key={pageNum}
                    size="sm"
                    variant={page === pageNum ? "default" : "outline"}
                    onClick={() => goToPage(pageNum)}
                    disabled={loading}
                    className="h-8 w-8 p-0"
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>
            
            <Button
              size="sm"
              variant="outline"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages || loading}
            >
              下一页
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
