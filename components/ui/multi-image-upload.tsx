"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X } from "lucide-react";

interface MultiImageUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  maxCount: number;
  bucket: string;
  folder: string;
}

export function MultiImageUpload({ value, onChange, maxCount, bucket, folder }: MultiImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const img = new Image();
      
      img.onload = () => {
        // 根据bucket类型设置不同的目标尺寸
        let maxWidth = 800;
        let maxHeight = 600;
        
        if (bucket === "tool-previews") {
          maxWidth = 800;
          maxHeight = 600;
        } else if (bucket === "tool-logos") {
          maxWidth = 128;
          maxHeight = 128;
        } else if (bucket === "category-icons") {
          maxWidth = 32;
          maxHeight = 32;
        }
        
        // 计算压缩后的尺寸，保持宽高比
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // 绘制并压缩图片
        if (bucket === "tool-previews") {
          ctx.drawImage(img, 0, 0, width, height);
        } else {
          // Logo和图标按正方形居中裁剪
          const size = Math.min(img.width, img.height);
          const sx = (img.width - size) / 2;
          const sy = (img.height - size) / 2;
          ctx.drawImage(img, sx, sy, size, size, 0, 0, width, height);
        }
        
        canvas.toBlob((blob) => {
          resolve(blob!);
        }, "image/jpeg", 0.8);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const uploadImage = async (file: File) => {
    try {
      setUploading(true);
      
      // 压缩图片
      const compressedBlob = await compressImage(file);
      const compressedFile = new File([compressedBlob], file.name, { type: "image/jpeg" });
      
      // 创建FormData
      const formData = new FormData();
      formData.append("file", compressedFile);
      formData.append("bucket", bucket);
      formData.append("folder", folder);
      
      // 上传到我们的API
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error("上传失败");
      }
      
      const result = await response.json();
      if (result.success) {
        onChange([...value, result.url]);
      } else {
        throw new Error(result.message || "上传失败");
      }
    } catch (error) {
      console.error("上传错误:", error);
      alert("图片上传失败");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 验证文件类型
      if (!file.type.startsWith("image/")) {
        alert("请选择图片文件");
        return;
      }
      
      // 验证文件大小 (限制为5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("图片文件大小不能超过5MB");
        return;
      }
      
      // 验证数量限制
      if (value.length >= maxCount) {
        alert(`最多只能上传 ${maxCount} 张图片`);
        return;
      }
      
      uploadImage(file);
    }
  };

  const removeImage = (index: number) => {
    const newUrls = value.filter((_, i) => i !== index);
    onChange(newUrls);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {value.map((url, index) => (
          <div key={index} className="relative group">
            <img
              src={url}
              alt={`预览图 ${index + 1}`}
              className="w-full h-24 object-cover rounded border"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => removeImage(index)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
        
        {value.length < maxCount && (
          <div className="border-2 border-dashed border-gray-300 rounded flex items-center justify-center h-24">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex flex-col items-center gap-1"
            >
              {uploading ? (
                "上传中..."
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  <span className="text-xs">添加图片</span>
                </>
              )}
            </Button>
          </div>
        )}
      </div>
      
      <p className="text-sm text-muted-foreground">
        已上传 {value.length}/{maxCount} 张图片
      </p>
    </div>
  );
}
