import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const bucket = formData.get("bucket") as string;
    const folder = formData.get("folder") as string;

    if (!file || !bucket || !folder) {
      return NextResponse.json(
        { success: false, message: "缺少必要参数" },
        { status: 400 }
      );
    }

    // 验证文件类型
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { success: false, message: "只支持图片文件" },
        { status: 400 }
      );
    }

    // 根据bucket类型设置不同的文件大小限制
    let maxFileSize = 2 * 1024 * 1024; // 默认2MB
    if (bucket === "tool-previews") {
      maxFileSize = 5 * 1024 * 1024; // 5MB for previews
    } else if (bucket === "tool-logos") {
      maxFileSize = 2 * 1024 * 1024; // 2MB for logos
    } else if (bucket === "category-icons") {
      maxFileSize = 1 * 1024 * 1024; // 1MB for icons
    }

    // 验证文件大小
    if (file.size > maxFileSize) {
      return NextResponse.json(
        { success: false, message: `文件大小不能超过${maxFileSize / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 生成唯一文件名，避免重复
    const fileExtension = file.name.split('.').pop() || 'png';
    const timestamp = Date.now();
    const randomId = randomUUID().replace(/-/g, '').substring(0, 8);
    
    // 根据bucket类型生成不同的文件路径
    let filePath: string;
    if (bucket === "tool-logos") {
      // tool-logos bucket: {folder}/{128x128}_{timestamp}_{randomId}.{ext}
      filePath = `${folder}/128x128_${timestamp}_${randomId}.${fileExtension}`;
    } else if (bucket === "tool-previews") {
      // tool-previews bucket: {folder}/{800x600}_{timestamp}_{randomId}.{ext}
      filePath = `${folder}/800x600_${timestamp}_${randomId}.${fileExtension}`;
    } else if (bucket === "category-icons") {
      // category-icons bucket: {folder}/{32x32}_{timestamp}_{randomId}.{ext}
      filePath = `${folder}/32x32_${timestamp}_${randomId}.${fileExtension}`;
    } else {
      // 默认: {folder}/{timestamp}_{randomId}.{ext}
      filePath = `${folder}/${timestamp}_${randomId}.${fileExtension}`;
    }
    
    // 上传到Supabase Storage
    const { error } = await admin.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false, // 改为false，避免覆盖现有文件
      });

    if (error) {
      console.error("Storage upload error:", error);
      throw new Error("文件上传失败");
    }

    // 获取公共URL
    const { data: { publicUrl } } = admin.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      url: publicUrl,
      message: "上传成功",
    });
  } catch (err: unknown) {
    console.error("Upload API error:", err);
    const message = err instanceof Error ? err.message : "未知错误";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
