# GearTrace · 机鉴

**从三维设备上的一个故障点，追到技术手册里的那一页。**

[打开在线演示](https://followthetimes.github.io/geartrace-ai/) · [无 WebGL 时使用二维视图](https://followthetimes.github.io/geartrace-ai/?view=2d) · [查看检索题集](src/checks.json)

[![机鉴设备工作台，LT-240 自动贴标机与 E17 诊断证据](docs/cover.png)](https://followthetimes.github.io/geartrace-ai/)

LT-240 贴标线出现偏移。维修人员在两版手册里找到了不同的允许偏差，哪一条仍然有效？机鉴把可选中的设备部件、故障复盘和版本化手册放在同一个工作台里。所有设备与文档均为虚构教学素材，不能用于真实设备操作或维修。

## 90 秒演示

| 时间 | 动作 | 观察结果 |
|---|---|---|
| 0–15 秒 | 拖动设备，点「爆炸拆解」，再选贴标模块 | 视点、部件标识和右侧故障上下文联动 |
| 15–35 秒 | 输入「为什么设备出现 E17 标签偏移？」 | 对照手册、张力曲线和历史批次证据 |
| 35–55 秒 | 点击第一条依据，切换对照版本 | PDF 定位至操作手册第 4 页。现行 v2.1 采用 ±1.5 mm、连续 3 次，历史 v1.8 为 ±2.0 mm |
| 55–70 秒 | 追问「A071 为什么右偏？」 | 查阅批次复盘，定位到 18 ms 的时序差 |
| 70–90 秒 | 查「E999 的报警原因」，打开「检索评测」 | 未知编号没有依据，查看 40 道题的命中和拒答情况 |

![实录，旋转机器、展开总成、提问、切换 PDF 版本](docs/demo.gif)

## 两种运行方式

| 能力 | GitHub Pages · 演示模式 | 本机 AI |
|---|---|---|
| 部件与资料 | React Three Fiber、Three.js、PDF.js | 相同 |
| 问答 | MiniSearch 中文二元切分，提取原文与核对要点 | 千问工具调用、历史指代、逐条校验证据 ID |
| 检索 | 故障码与版本过滤，标题权重，Top 3 | LlamaIndex 分块，BM25 + Qdrant 余弦召回，融合重排 |
| 新资料 | 该页面内存中处理，刷新后清除 | SQLite 保存分块，Qdrant 本地缓存向量 |
| 成本 | 无模型请求 | 记录总耗时、用量和估算费用，以服务商账单为准 |

初始示例和点选部件时使用内置内容，提交问题才会调用本机后端。支持可提取文本的 PDF、UTF-8 Markdown 和 TXT，单文件上限 8 MB、8 万字符，PDF 最多 80 页。内置资料提供 PDF 原页与高亮，导入资料显示提取片段及页码。扫描件需先进行 OCR。

![现行技术手册原页、证据高亮与历史版本入口](docs/detail.png)

## 数据流与可验证边界

```mermaid
flowchart LR
    A[三维设备和问题] --> B{运行模式}
    B -->|公开| C[MiniSearch]
    B -->|本机| D[FastAPI 与版本过滤]
    H[PDF / MD / TXT] --> I[LlamaIndex 分块]
    I --> J[(SQLite)]
    J --> D
    D --> E[BM25]
    D --> F[向量缓存与 Qdrant]
    E --> G[融合排序]
    F --> G
    G --> K[千问 cite_evidence]
    K --> L[引用编号校验]
    L --> M[证据卡与原始页]
    C --> M
```

- [模型构建](src/machine.ts) 以独立几何体生成机架、传送带、卷盘、标头、传感器和控制器。[视图](src/Viewer.tsx) 负责相机交互、拆解位移和标记投影。禁用 WebGL 时可键盘操作二维结构图。
- [混合检索](backend/rag.py) 在召回前隔离旧版。向量维度为 512，按内容标识复用已处理的分块。模型只能从本次候选中选择证据编号，越界或空引用会触发证据不足提示。引用校验无法替代对结论本身的人工复核。
- [题集](src/checks.json) 在浏览器中按 Top 3 评测指定来源或预期拒答，后端另测稀疏召回、全部 20 页 PDF、上传、向量缓存复用与异常引用。检索命中率只衡量找到依据的能力。
- [原始数据](src/manuals.json) 生成 4 份 PDF，包含操作手册两版、故障复盘集和质量规范。如需重建，设置 `NOTO_SC` 为 Noto Sans SC 可变字体文件路径，再运行 `uv run --script tools/build_manuals.py`。
- 本机接口包括 `POST /api/ask`、`GET /api/documents`、`POST /api/documents` 及 `DELETE /api/documents/{doc}`。右上角重置会清除当前演示的导入资料和诊断记录，保留内置手册。

## 在 Windows 启动本机 AI

1. 安装 [Node.js 24](https://nodejs.org/) 和 [uv](https://docs.astral.sh/uv/)。首次启动需要联网安装锁定依赖和 Python 3.12，以后会复用缓存。无需 Docker。
2. 将 [配置示例](backend/config.example.txt) **复制到仓库外**的上一级目录，命名为 `apikey.txt`，在副本中填写自己的百炼 Key。已有同名配置时直接使用，避免覆盖。也可用 `DEMO_CONFIG` 指向个人配置文件。
3. 双击 [Start.cmd](Start.cmd)。看到服务启动后访问 [127.0.0.1:8711](http://127.0.0.1:8711/)，右上角应显示「本机 AI」。关闭启动窗口即可停止服务。

Python 进程优先读取 `OPENAI_BASE_URL`、`OPENAI_API_KEY` 和 `OPENAI_MODEL`。默认使用百炼 OpenAI 兼容接口及 `qwen4-35b-a3b`。模型请求会计费，向量化还会调用 `text-embedding-v4`。提问时，检索范围内尚未缓存的文档文本、问题、相关对话和证据可能发送至百炼，请只导入获准处理的材料。 密钥仅在后端读取。请勿将密钥放入 `VITE_*`、源码、截图或提交记录。

<details>
<summary>命令行、测试和故障排查</summary>

在仓库根目录执行以下命令，使用 PowerShell 或终端均可。

```powershell
npm ci
uv sync --frozen --python 3.12
npm run build -- --mode localai
uv run --frozen python -m backend.main
```

仅开发公开版时运行 `npm ci` 和 `npm run dev`。生产构建分别输出到 `dist/` 与 `dist-local/`。GitHub Actions 只部署 `dist/`。

```powershell
uv run --frozen pytest -q
npm test
npm run build
npx playwright install chromium
npm run e2e
```

自动化测试使用模拟模型返回，不消耗 API 额度。要在公开站点复核浏览器用例，可在 PowerShell 先设置 `$env:E2E_BASE_URL = 'https://followthetimes.github.io/geartrace-ai/'`，再执行 `npm run e2e`。

- 启动后打不开页面时，检查端口 `8711` 是否被占用，以及启动窗口是否提示缺少命令。配置就绪状态见 [health](http://127.0.0.1:8711/api/health)，接口说明见 [本机 OpenAPI](http://127.0.0.1:8711/docs)。`ready` 仅表示已读取密钥。
- 出现 401、403 或 429 时，分别检查密钥、模型权限和可用额度。本机版遇到接口异常会提示重试。公开版无需任何凭据。
- 本机 API 只监听回环地址，适用于单人演示。对公网开放前还需身份认证、权限隔离和资源限制。

</details>

[在线体验](https://followthetimes.github.io/geartrace-ai/) · [构建与测试](https://github.com/FollowTheTimes/geartrace-ai/actions) · [第三方组件与改造说明](THIRD_PARTY.md)
