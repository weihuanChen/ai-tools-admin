"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/ui/image-upload";
import { Plus, X, Power, PowerOff } from "lucide-react";
import Image from "next/image";

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    icon: "",
    sort_order: 0,
    is_active: true,
  });

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "获取分类列表失败");
      setCategories(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "添加分类失败");

      // 重置表单并关闭
      setFormData({
        name: "",
        slug: "",
        description: "",
        icon: "",
        sort_order: 0,
        is_active: true,
      });
      setShowAddForm(false);
      await fetchCategories();
    } catch (e) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (categoryId: number, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/categories/${categoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentStatus }),
      });
      
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "状态更新失败");
      
      // 更新本地状态
      setCategories(prev => 
        prev.map(cat => 
          cat.id === categoryId 
            ? { ...cat, is_active: !currentStatus }
            : cat
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "状态更新失败");
    }
  };

  const handleInputChange = (
    field: string,
    value: string | number | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleIconChange = (url: string) => {
    setFormData((prev) => ({ ...prev, icon: url }));
  };

  const handleIconRemove = () => {
    setFormData((prev) => ({ ...prev, icon: "" }));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">分类管理</h2>
        <Button onClick={() => setShowAddForm(true)} disabled={loading}>
          <Plus className="h-4 w-4 mr-2" />
          新增分类
        </Button>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* 新增分类表单 */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">新增分类</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddForm(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">分类名称 *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      handleInputChange("name", e.target.value)
                    }
                    required
                    placeholder="如：写作工具"
                  />
                </div>
                <div>
                  <Label htmlFor="slug">Slug *</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      handleInputChange("slug", e.target.value)
                    }
                    required
                    placeholder="如：writing"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">描述</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    handleInputChange("description", e.target.value)
                  }
                  placeholder="分类描述"
                  rows={3}
                />
              </div>

              <div>
                <ImageUpload
                  value={formData.icon}
                  onChange={handleIconChange}
                  onRemove={handleIconRemove}
                  label="分类图标 (16x16)"
                  bucket="category-icons"
                  folder={formData.slug || "temp"}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sort_order">排序</Label>
                  <Input
                    id="sort_order"
                    type="number"
                    value={formData.sort_order}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      handleInputChange("sort_order", Number(e.target.value))
                    }
                    placeholder="0"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="is_active"
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      handleInputChange("is_active", e.target.checked)
                    }
                    className="rounded"
                  />
                  <Label htmlFor="is_active">启用分类</Label>
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {loading ? "添加中..." : "添加分类"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                  disabled={loading}
                >
                  取消
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 分类列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">分类列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">加载中...</p>
          ) : (
            <div className="border rounded">
              <div className="grid grid-cols-7 gap-2 text-sm font-medium p-3 border-b">
                <div>分类名称</div>
                <div>Slug</div>
                <div>描述</div>
                <div>图标</div>
                <div>更新时间</div>
                <div>状态</div>
                <div>操作</div>
              </div>
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="grid grid-cols-7 gap-2 p-3 border-b text-sm items-center"
                >
                  <div className="font-medium">{category.name}</div>
                  <div className="font-mono text-xs">{category.slug}</div>
                  <div className="truncate">{category.description || "-"}</div>
                  <div className="flex items-center justify-center">
                    {category.icon ? (
                      <Image
                        src={category.icon}
                        alt={`${category.name} 图标`}
                        width={16}
                        height={16}
                        className="rounded"
                      />
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </div>
                  <div>{new Date(category.updated_at).toLocaleString()}</div>
                  <div>
                    {category.is_active ? (
                      <span className="text-green-600 font-medium">启用</span>
                    ) : (
                      <span className="text-red-600 font-medium">禁用</span>
                    )}
                  </div>
                  <div className="flex items-center justify-center">
                    <Button
                      variant={category.is_active ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleToggleStatus(category.id, category.is_active)}
                      className="h-8 px-2"
                    >
                      {category.is_active ? (
                        <>
                          <PowerOff className="h-3 w-3 mr-1" />
                          禁用
                        </>
                      ) : (
                        <>
                          <Power className="h-3 w-3 mr-1" />
                          启用
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
              {categories.length === 0 && (
                <div className="p-3 text-sm text-muted-foreground">
                  暂无分类
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
