# Faker :: Lost

基于 Next.js 16 App Router、React 19、TypeScript 和 Tailwind CSS v4 的个人技术博客。
文章保存在本地 Markdown 文件中，支持专栏、标签、归档、搜索、RSS、Giscus 评论和 DeepSeek AI 对话。

## 本地运行

需要 Node.js 20.9 或更高版本。

```bash
npm ci
npm run dev
```

打开 http://localhost:3000。首次配置时复制 `.env.example` 为 `.env.local`，按需设置：

| 变量 | 用途 |
| --- | --- |
| `SITE_URL` | RSS、站点地图和 robots.txt 使用的站点地址，默认 `https://www.emoji-blog.cn` |
| `DEEPSEEK_API_KEY` | AI 对话使用的服务端密钥；普通博客页面不依赖此项 |

当前未接入数据库和账号认证。AI 会话历史保存在访问者浏览器的 localStorage 中。

## 常用命令

```bash
npm run dev                              # 开发服务器
npm run build                            # 生产构建和 TypeScript 检查
npm run start                            # 本地运行生产构建
npm run lint                             # ESLint 检查
npm run new -- "文章标题" "可选专栏名"    # 新建文章
```

## 目录与内容

- `app/`：页面路由、布局、RSS、站点地图及 `/api/chat` 接口。
- `components/`：博客组件；`components/ai/` 提供聊天窗口和会话侧栏。
- `lib/posts.ts`：递归读取 `posts/`，解析元数据、Markdown 正文、专栏和分页。
- `lib/site.ts`：统一站点地址配置。
- `posts/`：文章源文件，可按主题分子目录。
- `public/`：静态资源。
- `scripts/new-post.js`：文章创建脚本。
- `claudedocs/`：补充文档，不参与文章发布。

文章使用 YAML frontmatter 设置 `title`、`date`、`excerpt`、`tags` 等字段。
专栏通过 `series`、`seriesSlug` 和 `seriesOrder` 组织，同一专栏内的排序值应唯一。
文章链接取自文件名，不包含所在子目录，因此文件名必须全局唯一。
`template-*.md` 和日期无效的文章不会发布。

## 部署

网站使用 **Vercel** 构建和部署，采用标准 Next.js 部署方式。
Vercel 负责页面托管和 `/api/chat` 的服务端运行，无需手动配置 `npm run start` 启动命令。

- Framework Preset 使用 `Next.js`，构建命令为 `npm run build`，输出目录使用框架默认值。
- 在 Vercel 项目的 **Settings → Environment Variables** 中配置 `SITE_URL` 和 `DEEPSEEK_API_KEY`。
  正式站点配置在 `Production` 环境；预览和开发环境按需配置到 `Preview`、`Development`。
- 环境变量修改后重新部署，使构建时生成的站点地图及运行时 AI 接口使用新配置。

`npm run build` 和 `npm run start` 可用于本地验证生产构建。
保留 Next.js 服务端模式，不启用 `output: 'export'`，以支持 AI 对话接口。

Giscus 配置位于 `components/Giscus.tsx`，设置步骤见 [GISCUS_SETUP.md](GISCUS_SETUP.md)。
