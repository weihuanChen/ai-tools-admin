import Link from "next/link";
import { AuthButton } from "@/components/auth-button";
import { Button } from "@/components/ui/button";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh w-full grid grid-rows-[auto,1fr]">
      <header className="border-b bg-background/60 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-semibold text-base">
              管理后台
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild size="sm">
              <Link href="/admin/tools/new">新增AI工具</Link>
            </Button>
            {/* 当前用户信息与退出登录 */}
            {/* 服务端组件，显示用户邮箱与退出按钮 */}
            {/* 与现有 AuthButton 复用一致体验 */}
            <AuthButton />
          </div>
        </div>
      </header>
      <div className="grid grid-cols-12">
        <aside className="col-span-12 md:col-span-2 border-r p-4 md:min-h-[calc(100vh-56px)] bg-background">
          <nav className="flex md:flex-col gap-2">
            <Link
              className="px-3 py-2 rounded text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
              href="/admin"
            >
              概览
            </Link>
            <Link
              className="px-3 py-2 rounded text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
              href="/admin/review"
            >
              审核
            </Link>
            <Link
              className="px-3 py-2 rounded text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
              href="/admin/categories"
            >
              分类管理
            </Link>
            <Link
              className="px-3 py-2 rounded text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
              href="/admin/user"
            >
              用户管理
            </Link>
          </nav>
        </aside>
        <main className="col-span-12 md:col-span-10 p-6">{children}</main>
      </div>
    </div>
  );
}


