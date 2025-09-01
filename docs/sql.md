# AI 工具表定义

## 1. 工具分类表 存放AI工具的分类

```sql
CREATE TABLE tool_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    slug VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(500),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- 索引
CREATE INDEX idx_tool_categories_sort_order ON tool_categories(sort_order);
CREATE INDEX idx_tool_categories_is_active ON tool_categories(is_active);

COMMENT ON TABLE tool_categories IS '工具分类表';
COMMENT ON COLUMN tool_categories.id IS '主键ID';
COMMENT ON COLUMN tool_categories.name IS '分类名称';
COMMENT ON COLUMN tool_categories.slug IS '分类标识符（URL友好）';
COMMENT ON COLUMN tool_categories.description IS '分类描述';
COMMENT ON COLUMN tool_categories.icon IS '分类图标路径';
COMMENT ON COLUMN tool_categories.sort_order IS '排序顺序';
COMMENT ON COLUMN tool_categories.is_active IS '是否启用';
COMMENT ON COLUMN tool_categories.created_at IS '创建时间';
COMMENT ON COLUMN tool_categories.updated_at IS '更新时间';

```
## 2. 工具表 存放AI工具

```sql

CREATE TABLE ai_tools (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    short_description VARCHAR(200),
    category_id INTEGER NOT NULL,
    icon VARCHAR(500),
    website_url VARCHAR(500),
    features JSONB,
    tags JSONB,
    rating_count INTEGER NOT NULL DEFAULT 0,
    preview_images JSONB DEFAULT '[]'::jsonb, -- 新增：预览截图字段
    view_count INTEGER NOT NULL DEFAULT 0,
    favorite_count INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_new BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'deleted')),
    approved_by UUID,
    approved_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_ai_tools_category_id ON ai_tools(category_id);
CREATE INDEX idx_ai_tools_view_count ON ai_tools(view_count);
CREATE INDEX idx_ai_tools_is_featured ON ai_tools(is_featured);
CREATE INDEX idx_ai_tools_is_new ON ai_tools(is_new);
CREATE INDEX idx_ai_tools_status ON ai_tools(status);
CREATE INDEX idx_ai_tools_approved_by ON ai_tools(approved_by);

-- 添加注释
COMMENT ON TABLE ai_tools IS 'AI工具表';
COMMENT ON COLUMN ai_tools.id IS '主键ID';
COMMENT ON COLUMN ai_tools.name IS '工具名称';
COMMENT ON COLUMN ai_tools.slug IS '工具标识符（URL友好）';
COMMENT ON COLUMN ai_tools.description IS '工具描述';
COMMENT ON COLUMN ai_tools.short_description IS '简短描述（用于卡片显示）';
COMMENT ON COLUMN ai_tools.category_id IS '分类ID';
COMMENT ON COLUMN ai_tools.icon IS '工具图标路径';
COMMENT ON COLUMN ai_tools.website_url IS '工具官网链接';
COMMENT ON COLUMN ai_tools.features IS '功能特性（JSON格式）';
COMMENT ON COLUMN ai_tools.tags IS '标签（JSON格式）';
COMMENT ON COLUMN ai_tools.rating_count IS '评分数量';
COMMENT ON COLUMN ai_tools.view_count IS '浏览次数';
COMMENT ON COLUMN ai_tools.favorite_count IS '收藏次数';
COMMENT ON COLUMN ai_tools.is_featured IS '是否推荐';
COMMENT ON COLUMN ai_tools.is_new IS '是否新工具';
COMMENT ON COLUMN ai_tools.status IS '状态（active-正常，inactive-停用，deleted-已删除）';
COMMENT ON COLUMN ai_tools.approved_by IS '审核管理员ID（UUID）';
COMMENT ON COLUMN ai_tools.approved_at IS '审核通过时间';
COMMENT ON COLUMN ai_tools.created_at IS '创建时间';
COMMENT ON COLUMN ai_tools.updated_at IS '更新时间';
COMMENT ON COLUMN ai_tools.preview_images IS '预览图片（JSON格式）';

```

## 3. 工具提交表 存放用户提交的AI工具记录

```sql
CREATE TABLE tool_submissions (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL,
    tool_name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    website_url VARCHAR(500),
    icon_path VARCHAR(500),
    features JSONB,
    tags JSONB,
    slug VARCHAR(100) NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    preview_images JSONB DEFAULT '[]'::jsonb, -- 新增：预览截图字段
    review_notes TEXT,
    reject_reason TEXT,
    reviewed_by UUID,
    reviewed_at TIMESTAMP,
    approved_tool_id INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- 创建索引
CREATE INDEX idx_tool_submissions_user_id ON tool_submissions(user_id);
CREATE INDEX idx_tool_submissions_category_id ON tool_submissions(category_id);
CREATE INDEX idx_tool_submissions_status ON tool_submissions(status);
CREATE INDEX idx_tool_submissions_reviewed_by ON tool_submissions(reviewed_by);
CREATE INDEX idx_tool_submissions_approved_tool_id ON tool_submissions(approved_tool_id);
CREATE INDEX idx_tool_submissions_slug ON tool_submissions(slug);
-- 添加注释
COMMENT ON TABLE tool_submissions IS '用户提交记录表';
COMMENT ON COLUMN tool_submissions.id IS '主键ID';
COMMENT ON COLUMN tool_submissions.user_id IS '提交用户ID（UUID）';
COMMENT ON COLUMN tool_submissions.tool_name IS '工具名称';
COMMENT ON COLUMN tool_submissions.description IS '工具描述';
COMMENT ON COLUMN tool_submissions.category_id IS '分类ID';
COMMENT ON COLUMN tool_submissions.website_url IS '工具官网链接';
COMMENT ON COLUMN tool_submissions.icon_path IS '工具图标路径';
COMMENT ON COLUMN tool_submissions.features IS '功能特性';
COMMENT ON COLUMN tool_submissions.tags IS '标签';
COMMENT ON COLUMN tool_submissions.status IS '审核状态（pending-待审核，approved-已通过，rejected-已拒绝）';
COMMENT ON COLUMN tool_submissions.review_notes IS '审核备注';
COMMENT ON COLUMN tool_submissions.reject_reason IS '拒绝原因';
COMMENT ON COLUMN tool_submissions.reviewed_by IS '审核管理员ID（UUID）';
COMMENT ON COLUMN tool_submissions.reviewed_at IS '审核时间';
COMMENT ON COLUMN tool_submissions.approved_tool_id IS '审核通过后的工具ID';
COMMENT ON COLUMN tool_submissions.preview_images IS '预览图片（JSON格式）';
COMMENT ON COLUMN tool_submissions.created_at IS '提交时间';
COMMENT ON COLUMN tool_submissions.updated_at IS '更新时间';
COMMENT ON COLUMN tool_submissions.slug IS '工具标识符（URL友好）';




-- 创建外键约束
ALTER TABLE ai_tools 
ADD CONSTRAINT fk_ai_tools_category_id 
FOREIGN KEY (category_id) REFERENCES tool_categories(id) ON DELETE RESTRICT;


ALTER TABLE ai_tools 
ADD CONSTRAINT fk_ai_tools_approved_by 
FOREIGN KEY (approved_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE tool_submissions 
ADD CONSTRAINT fk_tool_submissions_user_id 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE tool_submissions 
ADD CONSTRAINT fk_tool_submissions_category_id 
FOREIGN KEY (category_id) REFERENCES tool_categories(id) ON DELETE RESTRICT;

ALTER TABLE tool_submissions 
ADD CONSTRAINT fk_tool_submissions_reviewed_by 
FOREIGN KEY (reviewed_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE tool_submissions 
ADD CONSTRAINT fk_tool_submissions_approved_tool_id 
FOREIGN KEY (approved_tool_id) REFERENCES ai_tools(id) ON DELETE SET NULL;

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为所有表创建更新时间触发器
CREATE TRIGGER update_tool_categories_updated_at 
    BEFORE UPDATE ON tool_categories 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_tools_updated_at 
    BEFORE UPDATE ON ai_tools 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tool_submissions_updated_at 
    BEFORE UPDATE ON tool_submissions 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 

```
### 4. 管理员表

```sql
CREATE TABLE admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_admin_users_email ON admin_users(email);
CREATE INDEX idx_admin_users_is_active ON admin_users(is_active);

-- 添加注释

COMMENT ON TABLE admin_users IS '管理员表';
COMMENT ON COLUMN admin_users.id IS '主键ID';
COMMENT ON COLUMN admin_users.email IS '管理员邮箱';
COMMENT ON COLUMN admin_users.is_active IS '是否启用';
COMMENT ON COLUMN admin_users.created_at IS '创建时间';
COMMENT ON COLUMN admin_users.updated_at IS '更新时间';

```