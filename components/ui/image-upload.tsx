"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X } from "lucide-react";

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  onRemove: () => void;
  label: string;
  bucket: string;
  folder: string;
}

export function ImageUpload({ value, onChange, onRemove, label, bucket, folder }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(value || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const img = new Image();
      
      img.onload = () => {
        // 根据bucket类型设置不同的目标尺寸
        let targetSize = 128; // 默认128x128
        if (bucket === "category-icons") {
          targetSize = 32; // 分类图标32x32
        } else if (bucket === "tool-logos") {
          targetSize = 128; // 工具Logo 128x128
        } else if (bucket === "tool-previews") {
          targetSize = 800; // 预览图最大宽度800
        }
        
        // 计算压缩后的尺寸，保持宽高比
        let { width, height } = img;
        if (bucket === "tool-previews") {
          // 预览图按宽度压缩
          if (width > targetSize) {
            height = (height * targetSize) / width;
            width = targetSize;
          }
        } else {
          // Logo和图标按正方形压缩
          width = targetSize;
          height = targetSize;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // 绘制并压缩图片
        if (bucket === "tool-previews") {
          ctx.drawImage(img, 0, 0, width, height);
        } else {
          // 正方形图片居中裁剪
          const size = Math.min(img.width, img.height);
          const sx = (img.width - size) / 2;
          const sy = (img.height - size) / 2;
          ctx.drawImage(img, sx, sy, size, size, 0, 0, width, height);
        }
        
        canvas.toBlob((blob) => {
          resolve(blob!);
        }, "image/png", 0.8);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const uploadImage = async (file: File) => {
    try {
      setUploading(true);
      
      // 压缩图片
      const compressedBlob = await compressImage(file);
      const compressedFile = new File([compressedBlob], file.name, { type: "image/png" });
      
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
        onChange(result.url);
        setPreview(result.url);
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
      
      // 验证文件大小 (限制为2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert("图片文件大小不能超过2MB");
        return;
      }
      
      uploadImage(file);
    }
  };

  const handleRemove = () => {
    onRemove();
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
        
        {preview ? (
          <div className="flex items-center gap-2">
            <img 
              src={preview} 
              alt={label}
              className="w-8 h-8 object-cover rounded border"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemove}
              disabled={uploading}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              "上传中..."
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                上传图片
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
