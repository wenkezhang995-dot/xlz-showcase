# XLZ 服装档口 · 产品展示

线上：<https://xlz-showcase.wenkezhang995.workers.dev/>  
仓库：<https://github.com/wenkezhang995-dot/xlz-showcase>

移动端优先的服装档口展示页，中 / 葡 / 混排三态，巴西国旗配色。数据保存于 Supabase，图片存 Storage。

![首页](preview/home.png)

## 功能

- 访客：分类 / 新品 / 热卖多选筛选、搜索、卡片预览、详情图集、批发价、联系我们社交入口。
- 颜色：仅使用词典颜色，支持中葡检索；详图标签强化。
- 后台：产品 / 账号 / 店铺 / 页面美化；品类增删改名；账号改名；Logo 裁剪与 favicon；颜色词典取色与删除。
- 交互：侧边抽屉、可展开筛选、卡片左滑编辑删除、popconfirm、3 秒删除撤销。
- 编辑保存按来源返回产品库 / 主页 / 详情；后台返回直接回主页。
- 退出登录仅在账号栏目；库存图例已移除；说明小字改为问号气泡，3 秒或点外部收回。

## 部署

- Cloudflare Workers 静态资源，Build command `exit 0`，输出目录 `public`。
- 推送 `main` 自动部署，约 1 分钟；生产地址不变。

```bash
cd D:\deepseekworkzone\projects\xlz-showcase
git add .
git commit -m "更新：说明"
git push
```

## 后端

- Supabase：`products / categories / color_dict / settings / profiles`。
- Auth：后台用户名登录，内部映射为 `username@xlz.local`；公开注册关闭。
- Storage：`product-images`、`brand-assets` 公共读，管理员写。
- 管理员账号由 `admin-users` Edge Function 新增、改名、改密、删除。

## 说明

- 管理员初始账号见交付说明，未在页面与仓库公开。
- 商品、设置与账号跨设备同步；「店铺 → 数据备份」仍可导出 JSON。
- 账号删除为 Auth 真实删除，不保留 3 秒撤销；产品、品类、颜色删除仍可撤销。
