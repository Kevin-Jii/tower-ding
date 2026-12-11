<p align="center">
  <img src="./docs/banner.png" alt="Tower Ding" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Taro-4.1.11-0000c2?style=flat-square&logo=taro&logoColor=white" alt="Taro" />
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue" />
  <img src="https://img.shields.io/badge/TypeScript-5.1-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Pinia-2-FFD859?style=flat-square&logo=pinia&logoColor=black" alt="Pinia" />
  <img src="https://img.shields.io/badge/Vite-4.5-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Less-4-1D365D?style=flat-square&logo=less&logoColor=white" alt="Less" />
  <img src="https://img.shields.io/badge/ECharts-5.6-AA344D?style=flat-square&logo=apacheecharts&logoColor=white" alt="ECharts" />
  <img src="https://img.shields.io/badge/WeChat-Mini%20Program-07C160?style=flat-square&logo=wechat&logoColor=white" alt="WeChat Mini Program" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License" />
</p>

# Tower Ding

**Tower Ding** 是面向门店经营的 ERP 微信小程序工作台，服务于多门店的日常经营登记与复核：记账、库存、会员、B2B 供货、返厂与门店支出，全部在移动端高频完成。

界面为单手操作与快速扫描而设计：金额、渠道、商品、操作人与状态一眼可辨，关键动作不误触，装饰不干扰业务信息。

## 相关仓库

Tower 是一套前后端分离的门店经营系统，本仓库是小程序前端，后端与管理端在独立仓库维护：

| 仓库 | 说明 | 技术栈 |
| --- | --- | --- |
| **tower-ding**（本仓库） | 微信小程序前端，门店日常操作入口 | Taro 4 · Vue 3 · TypeScript · Pinia · Less |
| [tower-go](https://github.com/Kevin-Jii/tower-go) | 后端服务，业务 API、权限、库存与记账逻辑 | Go 1.25 · Gin · GORM · MySQL · Redis |
| tower-web-admin | Web 管理后台 | Vue 3 · TypeScript |

<p>
  <img src="https://img.shields.io/badge/Go-1.25-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Go" />
  <img src="https://img.shields.io/badge/Gin-1.11-008ECF?style=flat-square&logo=gin&logoColor=white" alt="Gin" />
  <img src="https://img.shields.io/badge/GORM-1.31-2F6FED?style=flat-square" alt="GORM" />
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis" />
</p>

## 功能概览

- **经营首页**：今日营业额、待办提醒、快捷入口、账号切换
- **记账**：快速记账 / 自定义记账 / 补记 / 编辑，渠道与支付状态、会员绑定、赠酒、耗材绑定、左滑作废、账单分享图
- **库存**：库存查询与预警、进货单、供应商与商品规格定价、库存损耗
- **会员**：会员列表与消费记录、未结清账单、会员存酒存取
- **B2B 供货**：客户与专属价格、供货单开单/配送/收款
- **返厂与支出**：门店返厂退货（拍照上传）、门店支出登记

## 技术栈

| 层 | 选型 |
| --- | --- |
| 跨端框架 | Taro 4.1（微信小程序） |
| 前端框架 | Vue 3.5（`<script setup>`） |
| 语言 | TypeScript 5.1 |
| 状态管理 | Pinia 2 |
| 构建 | Vite 4.5 |
| 样式 | Less（页面样式外置 `.less`，模板与脚本内联 `.vue`） |
| 图表 | ECharts 5.6 |
| 图标 | Lucide |
| 后端 | Go 1.25 · Gin · GORM · MySQL · Redis（见 [tower-go](https://github.com/Kevin-Jii/tower-go)） |

## 项目结构

```text
src/
├── pages/          # 页面（home / accounting / inventory / member / b2b / store-return / store-expense ...）
│   └── accounting/ # 记账域：页面 + composable（use-*.ts）+ 卡片组件
├── components/     # 通用组件（BottomSheet / SwitchRow / LucideIcon / 选品器等）
├── services/       # 接口层：api-*.ts 按域拆分，api.ts 桶文件统一转发；http.ts 请求封装
├── shared/         # 共享工具（format / feedback / member / product / payment / ui / dict）
├── stores/         # Pinia 状态（auth 等）
└── assets/         # 图标、平台标志、tabbar 图标
```

## 快速开始

环境要求：Node.js >= 20，pnpm。

```bash
# 安装依赖
pnpm install

# 开发构建（watch）
pnpm dev:weapp

# 生产构建
pnpm build:weapp
```

构建产物在 `dist/`，用微信开发者工具导入项目根目录即可预览调试。

后端接口地址通过环境变量 `TARO_APP_API_BASE_URL` 配置，未设置时使用默认地址；本地联调请先启动后端服务 [tower-go](https://github.com/Kevin-Jii/tower-go)。

## 开发约定

- 页面文件：模板与脚本内联在 `.vue`（`<script setup lang="ts">`），样式单独外置 `.less`
- 巨型页面按簇拆 composable（`use-*.ts`），重复逻辑收敛到 `shared/`，接口按域拆分到 `services/api-*.ts`
- 提示统一走 `shared/feedback`，事件参数使用 `shared/ui` 的共享事件类型，避免 `any`
- 业务信息优先于装饰；状态不只依赖颜色表达；触控目标不小于 44px

## License

[MIT](./LICENSE) © Kevin-Jii
