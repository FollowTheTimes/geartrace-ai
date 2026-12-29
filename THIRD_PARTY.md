# 开源组件与改造记录

## 上游源码

链接固定到调研和适配时的提交。上游许可证仅适用于各自的代码与素材。

| 来源与固定版本 | 许可证 | 使用方式 |
|---|---|---|
| [Full Stack FastAPI Template](https://github.com/fastapi/full-stack-fastapi-template/blob/7578e890e346fad139e34ce8900fd6b72ef7ccb1/frontend/src/components/ui/dialog.tsx) | [MIT](licenses/full-stack-fastapi-template.txt) | 参考前后端分层及测试组织，改写对话框组合逻辑。移除示例项目的账户、容器和数据库前提。 |
| [shadcn/ui](https://github.com/shadcn-ui/ui/tree/00d00f6a6c64c5854dcfa5be1351d9f00c57383c) | [MIT](licenses/shadcn-ui.txt) | [Sheet 组件](src/ui.tsx) 采用 Radix Dialog、插槽标记、焦点管理和 Esc 关闭，重新实现本项目的布局、动效与样式。 |
| [Create Llama](https://github.com/run-llama/create-llama/blob/97a7d9bc2560943ca6bca1ac41d2f84c1b7e6224/packages/create-llama/templates/components/use-cases/python/agentic_rag/citation.py) | [MIT](licenses/create-llama.txt) | 参考 NodeCitationProcessor 的节点编号与出处映射，在 [rag.py](backend/rag.py) 中按原页构建 TextNode，并在模型工具结果返回后核验引用编号。 |

## 运行组件与素材

- 通过 npm 引入 [React Three Fiber](https://github.com/pmndrs/react-three-fiber)、[Three.js](https://github.com/mrdoob/three.js)、[MiniSearch](https://github.com/lucaong/minisearch) 和 [PDF.js](https://github.com/mozilla/pdf.js)。Python 使用 FastAPI、LlamaIndex Core、Qdrant Client、rank-bm25 和 pypdf。
- LT-240 的结构和贴图由 [machine.ts](src/machine.ts) 程序生成。四份手册及批次记录为虚构数据，生成脚本位于 [tools](tools/build_manuals.py)。PDF 嵌入了 Noto Sans SC 字形子集，字形受 [SIL Open Font License](licenses/noto-sans-sc.txt) 约束。

前端基于 React、Vite、Tailwind CSS、Radix UI、Motion 和 Lucide。字体来自 Fontsource，随站点本地提供。截图和 GIF 均录自本项目的公开演示构建。

- [浏览器组件和字体版权文本](public/third-party.txt) 收录软件包提供的许可证与 NOTICE。
- [package-lock.json](package-lock.json) 和 [uv.lock](uv.lock) 固定实际依赖版本、发行包与校验值。具体依赖的版权及许可条件以对应发行包为准。
- [发布工作流](.github/workflows/pages.yml) 使用固定提交的 GitHub Actions，执行锁定安装、功能测试与 Pages 发布。
