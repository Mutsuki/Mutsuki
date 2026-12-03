# Ricoui contribution-graph（shadcn 注册块）

组件须通过 **shadcn CLI** 从 Ricoui 注册表安装（不要手抄源码）：

```bash
cd contrib-widget
pnpm install

# 首次：仓库内已有 components.json；若重建项目可先 pnpm dlx shadcn@latest init -y -d
pnpm dlx shadcn@latest add https://blocks.ricoui.com/r/contribution-graph.json -y -o
```

等价 npm script：

```bash
pnpm run shadcn:add-contrib
```

安装结果：`src/components/ui/contribution-graph.tsx`（`components.json` 中 `@/components/ui`）。

打包嵌入主页：

```bash
pnpm run build   # → ../assets/contrib-graph/bundle.js
```

GitHub Pages 部署前由 `.github/workflows/static.yml` 自动执行 `pnpm install` + `pnpm run build`。