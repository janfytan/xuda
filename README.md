# 续答 · Xuda — 知乎黑客松 S3 参赛作品

> 让值得更新的回答被续上。实时搜索知乎高赞旧回答，用 AI 判定"过期/可补充"，生成一条用户可直接发布的续答草稿——完成真正的知识回流。

## 在线体验

- **正式作品**：https://auvuu1iwmp54.aiworks.site （公网可直接打开，无需登录）
- **知乎项目详情页**：https://www.zhihu.com/project/detail/211062

无需密钥也能体验：点「暂不输入」进入静态演示，13 个真实案例走完整闭环。有知乎 Access Secret 的用户可解锁实时模式。

## 两种模式

| 模式 | 入口 | 能力 |
|---|---|---|
| **实时模式（主）** | 输入自己的知乎 Access Secret | 浏览器直连知乎 API：实时搜索 → 抽事实 → 全网核实 → AI 判定 → 生成草稿 → 回流 |
| **静态演示（降级）** | 无需密钥，点"暂不输入" | 13 个赛前核实的真实案例（7 过期 + 6 补全），走同样的完整闭环 |

**零门槛**：任何人打开链接都能看静态演示；有密钥的用户解锁完整实时能力。

## 快速开始

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 生产构建 → dist/
```

## 实时模式工作原理

```
用户输入话题（如"港澳通行证 签注 办理 攻略"）
  │ ① zhihu_search —— 实时搜出高赞旧回答（赞≥20、发布时间>12个月）
  ▼
选中一条 → 开始时效分析
  │ ② zhida-fast     —— 抽取可证伪的事实性陈述
  │ ③ global_search  —— 全网搜索现行规定（只取近两年新内容）
  │ ④ zhida-thinking —— 判定 expired / supplement / none（每条挂来源）
  │ ⑤ zhida-fast     —— 生成 150 字可发布草稿
  ▼
复制并去知乎发布 → 跳转问题页 → 回流账本 +1
```

**合规设计**：
- 密钥由用户输入、仅存 localStorage，不进源码/部署包/日志
- 无后端、无服务端密钥、无环境变量依赖 → 适配 AI Works 静态部署
- 判定只有"过期/可补充/无事"三分支；无事不出草稿（宁缺毋滥）
- 不判观点对错，只判信息是否有效与齐全

## 使用的知乎开放能力

| 能力 | 端点 | 用途 |
|---|---|---|
| 知乎搜索 | `GET /api/v1/content/zhihu_search` | 实时搜高赞旧回答（赞数/时间/正文） |
| 全网搜索 | `GET /api/v1/content/global_search` | 核实现行规定（publish_time 过滤） |
| 直答 LLM | `POST /v1/chat/completions`（zhida-fast-1p5 / zhida-thinking-1p5） | 事实抽取、时效判定、草稿生成 |
| 额度查询 | `GET /api/v1/quota` | 诊断 |

> 全部通过 Bearer + 秒级时间戳鉴权，浏览器直连（CORS 放行）。

## 目录结构

```
src/
├── core/
│   ├── zhihuApi.ts       # HTTP API 封装（Bearer+时间戳，错误处理）
│   ├── prompts.ts        # 三个提示词模板 + JSON 容错解析
│   ├── liveAnalyzer.ts   # 实时分析引擎（搜索→抽取→核实→判定→草稿）
│   ├── caseLoader.ts     # 静态案例加载
│   ├── draftEngine.ts    # 静态草稿双模板
│   └── ledger.ts         # 回流账本（localStorage）
├── components/
│   ├── SecretGate.tsx        # 密钥门
│   ├── LiveWorkbench.tsx     # 实时工作台
│   ├── ScanResultCard.tsx    # 扫描结果卡
│   ├── AnalysisPanel.tsx     # 时效判定 + 草稿 + 回流
│   └── RadarList/CaseDetail/DraftPanel/LedgerPanel  # 静态模式
├── data/case_pool.json   # 13 个静态降级案例
├── utils/secret.ts       # 密钥本地存取
└── types.ts
```

## 3 分钟路演脚本（实时版）

1. 打开链接 → 输入自己的 Access Secret（一次）→ 进入实时工作台
2. 输入"港澳通行证 签注 办理 攻略" → 开始扫描 → **实时搜出赞139 的 2023 旧攻略**（哇点1：实时）
3. 点"分析这条" → 看到流水线：抽事实 → 全网核实 → AI 判定"➕可补充"（哇点2：AI 判断）
4. 看到 150 字完成品草稿，带真实来源链接（哇点3：可发布产物）
5. 复制并去知乎发布 → 账本 +1 → 闭环可见

## 验证记录

- `npm run build`：通过（45 modules，dist 约 200KB JS / 17.5KB CSS）
- **真实 API 链路实测**：知乎搜索 → zhida 抽事实 → 全网搜索 → zhida-thinking 判定（正确输出 supplement + 带来源对照）→ zhida-fast 生成草稿，全链路成功
- jsdom 端到端 UI 验证：15/15 通过（实时模式扫描→分析→草稿→复制→跳转→账本）

## 文档

- 产品说明计划书（初审材料）：`docs/知乎黑客松S3_续答_产品说明计划书.md`
- 产品说明计划书（提交版）：`docs/续答_产品说明计划书_提交版.html`
- 实时版技术架构：`docs/知乎黑客松S3_续答实时版技术架构.md`
- 静态版技术架构（历史）：`docs/知乎黑客松S3_续答Demo技术架构.md`

## 许可

代码随仓库公开供评审与学习使用；未另行授予商业使用许可。
