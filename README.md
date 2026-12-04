# XLZ 服装档口 · 产品展示

**线上地址：<https://xlz-showcase.wenkezhang995.workers.dev/>**

移动端优先的服装档口产品展示网页，依据《XLZ产品展示 · 项目需求文档》及《修改1》《修改2》《修改3》实现，并完成多选筛选、Logo 裁剪、颜色词典收口与详情展示优化。配色取自巴西国旗：绿 `#009C3B`、黄 `#FFDF00`、蓝 `#002776`、白。

![首页](preview/home.png)

## 快速开始

- 线上直接打开：<https://xlz-showcase.wenkezhang995.workers.dev/>
- 本地双击 `public/index.html`（推荐 Chrome / Edge，390–430px 宽度最接近手机效果）。
- 访客无需登录即可浏览、搜索、切换语言、查看详情。
- 管理员入口在右上角「登录」或页脚「管理员登录」；初始账号密码见交付说明，未在登录页或仓库公开。

## 本轮更新：颜色、标签、批发价

**颜色来源收口**

- 产品编辑的「颜色与尺码」只保留词典颜色选择，不再提供手工填写中文 / 葡文的自定义颜色入口。
- 新增、修改、删除颜色统一在「页面美化 → 颜色词典」维护。
- 区域内新增中葡双语提示，引导到词典管理；保存时若仍含旧自定义颜色会提示移除并重新选择。
- 词典选择面板支持中文 / 葡文关键字检索；无匹配显示空结果提示。

![选择词典颜色](preview/colors.png)

![颜色关键字检索](preview/color-picker.png)

**特殊标签加大**

- 详情轮播图上的特殊标签增大字号、字重、内边距与对比度，增加描边和阴影，提高图片上的可读性。
- 标签在 390–430px 屏宽内自动换行，间距同步适配，不超出轮播图。

![详情轮播标签](preview/tags.png)

**批发价与联系商家**

- 移除编辑产品时批发价下方的小字提示。
- 批发价只支持常规数字；不再提供「联系商家」作为可选标签。
- 详情批发价区域常驻「联系商家」按钮：
  - 未填写批发价时显示「联系商家获取精确报价」；
  - 填写后同时显示数字价格与联系商家按钮；
  - 点击按钮平滑滚动到页面底部联系信息区。

## 上一轮更新：多选筛选 + Logo 裁剪

- 主页与后台筛选支持多选叠加：多个品类取并集，新品 / 热卖取交集，再与品类条件取交集；「全部」清空筛选。
- Logo 上传后进入方形裁剪界面，可拖动、缩放、撤销、重置；确认后输出 512×512 Logo 与 64×64 favicon，应用于顶栏、页脚、登录页和 favicon。
- 移除 Logo 后品牌位与 favicon 回退默认图标。

![多选筛选](preview/filters.png)

![Logo 裁剪](preview/crop.png)

## 修改3 / 修改2 / 修改1 能力（沿用）

- 后台 4 栏：产品、账号、店铺、页面美化。
- 产品库 / 缺货视图；缺货按产品归并，圆圈展示颜色 × 尺码；不显示价格、星标、新品。
- 品类管理在产品页；新增中葡品类，使用中的品类不可删除。
- 颜色词典迁入页面美化，色盘取色写入 HEX，支持删除。
- 图集为通用图 + 颜色归属图混合轮播，选色定位。
- 底部社交链接与二维码；空值不显示。
- 图片标签、封面、排序；首页新品 / 热卖；店铺头部可配。
- 旧数据自动迁移。

## 后台结构

| 栏目 | 内容 |
| --- | --- |
| 产品 | 产品库 / 缺货视图；新增产品、管理品类；多选筛选 |
| 账号 | 改密、新增、删除管理员 |
| 店铺 | 电话、地址、社交账号与二维码、数据备份 |
| 页面美化 | 品牌 Logo（裁剪 / favicon）、首页头部 5 个字段、颜色词典 |

- **产品编辑颜色**：只能从颜色词典选择；支持中文 / 葡文检索；自定义颜色入口已移除。
- **批发价**：选填数字；详情始终有「联系商家」按钮。
- **缺货视图**：按产品归并；保留下架、编辑、删除；无新增入口。

## 字段与字符限制

| 字段 | 限制 |
| --- | --- |
| 品牌主名 / 品牌副标 | 12 / 20 字符（中葡分别） |
| kicker / 主标题 / 副标题 | 16·24 / 20·30 / 40·60（中·葡） |
| 产品品名 / 型号 | 20·40 / 20 |
| 颜色标签 / 特殊标签 | 12·20（中·葡） |
| 联系电话 / 门店地址 | 20 / 60·80 |
| 批发价 | 选填；≥ 0，最多两位小数 |
| 社交主页链接 / 二维码 | ≤200 / JPG·PNG·WebP ≤5MB |
| 品牌 Logo | JPG·PNG·WebP ≤5MB；裁剪输出 512×512 |
| 品类名称 | 中文 ≤12，葡文 ≤20 |

## 数据结构

```js
product.images    = [{ id, src, colorId, specialTags: [{ zh, pt }], isCover }]
product.colors    = [{ id, dictId, zh, pt, stock: { P: true, M: false } }]
product.wholesale = { type: 'price', value: 45.9 } | { type: 'price', value: null }

settings.address  = { zh, pt }
settings.logo     = { src, fav }       // src 512×512，fav 64×64
settings.brand / brandSub / kicker / heroTitle / heroSub = { zh, pt }
settings.social   = { whatsapp: { url, qr }, tiktok: { url, qr }, instagram: { url, qr }, facebook: { url, qr } }

colorDict = [{ id, zh, pt, hex }]
cats      = [{ id, zh, pt }]
```

- 产品颜色必须来自 `colorDict`；旧自定义颜色需重新选择。
- 旧 `wholesale.type = 'contact'` 会在加载时迁移为 `{ type: 'price', value: null }`，详情显示报价提示。
- 缺货条目由 `colors[].stock` 实时推导。

## 文件结构

```
xlz-showcase/
├─ public/               部署目录（Cloudflare 输出）
│  ├─ index.html
│  ├─ styles.css
│  ├─ app.js
│  ├─ xlz-color-dict.js  28 个预置颜色
│  ├─ _headers
│  └─ 404.html
├─ preview/              页面预览图
├─ .gitignore
└─ README.md
```

## 线上部署与更新

线上使用 **Cloudflare Workers 静态资源（Workers Builds，连接 GitHub 自动部署）**：

| 环境 | 地址 |
| --- | --- |
| 生产 | <https://xlz-showcase.wenkezhang995.workers.dev/> |
| 预览 | `<版本前缀>-xlz-showcase.wenkezhang995.workers.dev` |

构建配置：Framework preset `None`，Build command `exit 0`，Build output directory `public`，Root `/`。

```bash
cd D:\deepseekworkzone\projects\xlz-showcase
# 修改 public/ 下文件
git add .
git commit -m "更新：说明本次改动"
git push
```

推送 `main` 后 Cloudflare 自动部署，约 1 分钟；生产地址不变。

> 商品数据保存在各浏览器 `localStorage`，不随代码同步；批量迁移用「店铺 → 数据备份 → 导出 / 导入」。

## 自检记录

无头 Chrome + CDP，390×844 手机视口实测：

**颜色 / 标签 / 批发价**

- 产品表单自定义颜色控件数量 0；词典提示与「选择词典颜色」按钮存在。
- 选择面板检索「红」命中红色、酒红；检索「Vermelho」命中红色；无匹配显示空结果；选中后颜色加入表单。
- 已使用颜色不再出现在可选项中。
- 详情标签 3 个，字号 11.5px @390、12px @430，字重 800，深色高对比背景；标签在屏宽内换行，无横向溢出。
- 批发价表单无小字提示、无「联系商家」切换；2506 显示 `R$ 45,90` + 联系按钮；2511 显示报价文案 + 联系按钮。
- 旧 `contact` 数据迁移为 `{type:'price',value:null}`；点击联系按钮滚动到联系区。

**多选筛选 / Logo 裁剪**

- 新品 + 上衣 3 款；再叠加热卖 1 款；上衣 + 下装 7 款；「全部」恢复。
- 空品类显示统一空结果并可清空；后台品类增删同步筛选。
- 裁剪框 300×300；缩放 / 拖动 / 撤销 / 重置正常；确认前不覆盖原 Logo。
- 确认后 Logo 512×512、favicon 64×64，页脚 / 登录页 / favicon 同步；移除后回退默认。
- 360px 无横向溢出；控制台无报错、无失败请求。

## 已知边界

- **没有服务端**：数据存在浏览器 `localStorage`，管理员在 A 浏览器的修改不会同步到 B 浏览器；真实多用户货架需要后端（Cloudflare Workers + D1 + R2）。
- 管理员账号密码仅前端校验，不能作为真实权限边界；初始凭据不在页面与仓库公开。
- 图片、Logo 与 favicon 存在 `localStorage`，空间约 5MB 级；清除浏览器数据会丢失内容。
- 筛选语义：多个品类取并集，新品 / 热卖取交集，再与品类取交集；主页与后台各自保留当前筛选状态。
- 已被产品使用的颜色禁止删除；同色多尺码用相邻圆圈展示。
- 本期不含下单、购物车、支付、库存数量管理。
