"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImageUpload } from "@/components/ui/image-upload";
import { MultiImageUpload } from "@/components/ui/multi-image-upload";
import { TOOL_TAGS, UPLOAD_LIMITS } from "@/lib/constants";
import { Plus, X } from "lucide-react";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface ToolFormData {
  name: string;
  category_id: number;
  slug: string;
  website_url: string;
  description: string;
  short_description: string;
  icon: string;
  features: string[];
  tags: string[];
  preview_images: string[];
}

export default function NewToolPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [slugValidation, setSlugValidation] = useState<{
    isValid: boolean;
    isChecking: boolean;
    message: string;
  }>({
    isValid: false,
    isChecking: false,
    message: ""
  });
  const [formData, setFormData] = useState<ToolFormData>({
    name: "",
    category_id: 0,
    slug: "",
    website_url: "",
    description: "",
    short_description: "",
    icon: "",
    features: [],
    tags: [],
    preview_images: [],
  });

  // 加载分类数据
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch("/api/categories");
        if (response.ok) {
          const data = await response.json();
          setCategories(data);
        }
      } catch (error) {
        console.error("加载分类失败:", error);
      }
    };

    fetchCategories();
  }, []);

  // 验证slug格式
  const validateSlug = (slug: string) => {
    // slug只能包含字母、数字、中文和连字符
    const slugRegex = /^[a-z0-9\u4e00-\u9fa5-]+$/;
    return slugRegex.test(slug);
  };



  // 验证slug
  const validateSlugAsync = async (slug: string) => {
    if (!slug) {
      setSlugValidation({
        isValid: false,
        isChecking: false,
        message: "请输入URL标识"
      });
      return;
    }

    if (!validateSlug(slug)) {
      setSlugValidation({
        isValid: false,
        isChecking: false,
        message: "URL标识只能包含字母、数字、中文和连字符"
      });
      return;
    }

    setSlugValidation(prev => ({ ...prev, isChecking: true, message: "正在检查..." }));

    try {
      const response = await fetch(`/api/ai-tools?slug=${encodeURIComponent(slug)}`);
      if (response.ok) {
        const data = await response.json();
        const isAvailable = !data.exists;
        let message = "";
        
        if (isAvailable) {
          message = "URL标识可用";
        } else {
          const source = data.source === 'ai_tools' ? '已发布工具' : '待审核提交';
          message = `该URL标识已被${source}使用`;
        }
        
        setSlugValidation({
          isValid: isAvailable,
          isChecking: false,
          message
        });
      } else {
        setSlugValidation({
          isValid: false,
          isChecking: false,
          message: "检查失败，请重试"
        });
      }
    } catch (error) {
      setSlugValidation({
        isValid: false,
        isChecking: false,
        message: "检查失败，请重试"
      });
    }
  };

  // 添加debounce效果
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.slug) {
        validateSlugAsync(formData.slug);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.slug]);

  // 添加功能特性
  const addFeature = () => {
    if (formData.features.length < UPLOAD_LIMITS.MAX_FEATURES) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, ""]
      }));
    }
  };

  // 更新功能特性
  const updateFeature = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.map((feature, i) => i === index ? value : feature)
    }));
  };

  // 删除功能特性
  const removeFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  // 切换标签选择
  const toggleTag = (tagValue: string) => {
    setFormData(prev => {
      const isSelected = prev.tags.includes(tagValue);
      if (isSelected) {
        return {
          ...prev,
          tags: prev.tags.filter(tag => tag !== tagValue)
        };
      } else {
        if (prev.tags.length < UPLOAD_LIMITS.MAX_TAGS) {
          return {
            ...prev,
            tags: [...prev.tags, tagValue]
          };
        }
        return prev;
      }
    });
  };

  // 更新预览图片
  const updatePreviewImages = (urls: string[]) => {
    setFormData(prev => ({
      ...prev,
      preview_images: urls
    }));
  };

  // 提交表单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.category_id || !formData.description || !formData.slug) {
      alert("请填写必填字段");
      return;
    }

    if (!slugValidation.isValid) {
      alert("请确保URL标识可用");
      return;
    }

    if (formData.features.length === 0) {
      alert("请至少添加一个功能特性");
      return;
    }

    if (formData.tags.length === 0) {
      alert("请至少选择一个标签");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/ai-tools", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          features: formData.features.filter(f => f.trim()),
          status: "active"
        }),
      });

      if (response.ok) {
        alert("AI工具添加成功！");
        router.push("/admin");
      } else {
        const error = await response.json();
        alert(error.message || "添加失败");
      }
    } catch (error) {
      console.error("提交失败:", error);
      alert("提交失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">新增AI工具</h1>
        <Button variant="outline" onClick={() => router.back()}>
          返回
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 基本信息 */}
        <Card>
          <CardHeader>
            <CardTitle>基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">工具名称 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="请输入工具名称"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="category">工具分类 *</Label>
                <select
                  id="category"
                  value={formData.category_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, category_id: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-input rounded-md bg-background"
                  required
                >
                  <option value="">请选择分类</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">URL标识 *</Label>
              <div className="relative">
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  placeholder="例如: chatgpt-alternative"
                  required
                  className={`pr-10 ${
                    formData.slug 
                      ? slugValidation.isValid 
                        ? 'border-green-500 focus:border-green-500' 
                        : 'border-red-500 focus:border-red-500'
                      : ''
                  }`}
                />
                {formData.slug && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {slugValidation.isChecking ? (
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : slugValidation.isValid ? (
                      <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                )}
              </div>
              {formData.slug && (
                <p className={`text-sm ${
                  slugValidation.isValid 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {slugValidation.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                URL标识用于生成工具页面链接，只能包含字母、数字、中文和连字符，且必须唯一
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="website_url">官网链接</Label>
              <Input
                id="website_url"
                type="url"
                value={formData.website_url}
                onChange={(e) => setFormData(prev => ({ ...prev, website_url: e.target.value }))}
                placeholder="https://example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="short_description">简要描述</Label>
              <Input
                id="short_description"
                value={formData.short_description}
                onChange={(e) => setFormData(prev => ({ ...prev, short_description: e.target.value }))}
                placeholder="简短描述，用于卡片显示"
                maxLength={200}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">工具描述 *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="详细描述工具的功能和特点"
                rows={4}
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* 工具Logo */}
        <Card>
          <CardHeader>
            <CardTitle>工具Logo</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUpload
              value={formData.icon}
              onChange={(url) => setFormData(prev => ({ ...prev, icon: url }))}
              onRemove={() => setFormData(prev => ({ ...prev, icon: "" }))}
              label="上传工具Logo"
              bucket="tool-logos"
              folder="logos"
            />
          </CardContent>
        </Card>

        {/* 功能特性 */}
        <Card>
          <CardHeader>
            <CardTitle>功能特性 *</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {formData.features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={feature}
                    onChange={(e) => updateFeature(index, e.target.value)}
                    placeholder={`功能特性 ${index + 1}`}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeFeature(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            
            {formData.features.length < UPLOAD_LIMITS.MAX_FEATURES && (
              <Button
                type="button"
                variant="outline"
                onClick={addFeature}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                添加功能特性
              </Button>
            )}
            
            <p className="text-sm text-muted-foreground">
              最多可添加 {UPLOAD_LIMITS.MAX_FEATURES} 个功能特性
            </p>
          </CardContent>
        </Card>

        {/* 标签选择 */}
        <Card>
          <CardHeader>
            <CardTitle>标签选择 *</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 选择状态指示器 */}
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span className="text-sm font-medium">选择状态</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">已选择</span>
                <span className="px-2 py-1 bg-primary text-primary-foreground text-sm font-bold rounded">
                  {formData.tags.length}
                </span>
                <span className="text-sm text-muted-foreground">/ {UPLOAD_LIMITS.MAX_TAGS}</span>
              </div>
            </div>

            {/* 标签网格 */}
            <div className="flex flex-wrap gap-2">
              {TOOL_TAGS.map(tag => {
                const isSelected = formData.tags.includes(tag.value);
                return (
                  <div
                    key={tag.value}
                    onClick={() => toggleTag(tag.value)}
                    className={`
                      group relative px-3 py-2 rounded-md border cursor-pointer 
                      transition-all duration-200 ease-in-out
                      hover:scale-105 hover:shadow-md hover:border-primary/60
                      active:scale-95
                      ${isSelected 
                        ? 'border-primary bg-primary/10 shadow-md ring-1 ring-primary/20' 
                        : 'border-border hover:border-primary/50 bg-background hover:bg-muted/30'
                      }
                    `}
                  >
                    {/* 选中状态指示器 */}
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center shadow-sm animate-in zoom-in-75 duration-200">
                        <svg className="w-2.5 h-2.5 text-primary-foreground" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                    
                    {/* 标签内容 */}
                    <span className={`
                      text-sm font-medium transition-colors duration-200
                      ${isSelected 
                        ? 'text-primary font-semibold' 
                        : 'text-foreground group-hover:text-primary'
                      }
                    `}>
                      {tag.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 选择提示 */}
            <div className="text-center p-3 bg-muted/20 rounded-lg">
              <p className="text-sm text-muted-foreground">
                💡 点击标签进行选择，已选择的标签会高亮显示
              </p>
              {formData.tags.length === 0 && (
                <p className="text-xs text-orange-600 mt-1">
                  ⚠️ 请至少选择一个标签
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 预览截图 */}
        <Card>
          <CardHeader>
            <CardTitle>预览截图</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiImageUpload
              value={formData.preview_images}
              onChange={updatePreviewImages}
              maxCount={5}
              bucket="tool-previews"
              folder="previews"
            />
          </CardContent>
        </Card>

        {/* 提交按钮 */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            取消
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "提交中..." : "提交"}
          </Button>
        </div>
      </form>
    </div>
  );
}
