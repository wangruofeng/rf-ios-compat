# rf-ios-compat

**简体中文** · [English](README.en.md) · [技能说明](skills/rf-ios-compat/SKILL.md) · [MIT](LICENSE) · [v1.0.1](CHANGELOG.md) · [贡献指南](CONTRIBUTING.md)

用 Playwright 在 WebKit 和 Chromium 中重复同一组触控操作，保存截图和尺寸报告。适合排查手机导航展开后过高、菜单末项无法点到，以及横屏时弹层超出屏幕等问题。

**这是桌面浏览器的移动模拟。** 特定 iOS 版本、动态地址栏、安全区、软键盘和 App 内的 WKWebView 仍需真机复核。

| 打开菜单 · 浅色 | 滚动到最后一项 · 深色 |
| --- | --- |
| ![横屏菜单展开，顶部可见 Overview](docs/menu-open.png) | ![滚动到底部，最后一项 Settings 可见](docs/menu-scroll.png) |

上图来自[演示页面](examples/menu.html)的 WebKit 实测，视口为 667 × 320 CSS 像素。

## 安装

### 1. 自然语言安装（推荐）

在目标项目里打开 Codex 或 Claude Code，直接发送下面这句话。仓库目前为私有，运行助手的环境需要有 GitHub 仓库读取权限。

> 请从 https://github.com/wangruofeng/rf-ios-compat 安装 `rf-ios-compat` 到当前项目，保留已有的同名技能。安装后检查能否读取 `SKILL.md`，告诉我怎么调用。

要运行兼容性检查，请再按第 4 节准备 Playwright 和浏览器。

### 2. 使用 skills CLI

在目标项目根目录运行 [skills CLI](https://github.com/vercel-labs/skills)。需要 Git、Node.js、npx 和已授权的 Git 凭据。先查看列表，再任选一种安装范围。确认没有同名冲突后再使用 `-y` 跳过确认。

```sh
# 查看可用技能
npx skills add wangruofeng/rf-ios-compat --list

# 当前项目，Codex
npx skills add wangruofeng/rf-ios-compat -a codex -y

# 全局，Claude Code
npx skills add wangruofeng/rf-ios-compat -g -a claude-code -y
```

`-g` 表示所有项目可用。按需将 `-a` 后的值换成 `codex` 或 `claude-code`。重新打开会话，在 Codex 输入 `$rf-ios-compat`，或在 Claude Code 输入 `/rf-ios-compat`。

### 3. 从本地源码安装

已有仓库副本时，直接进入仓库根目录。

```sh
git clone https://github.com/wangruofeng/rf-ios-compat.git
cd rf-ios-compat
```

在 macOS 或 Linux 上，把下面的路径换成已有项目的根目录。脚本仅复制技能文件到 `.agents/skills/rf-ios-compat/`，遇到同名入口或软链接父目录会停止。

```sh
sh install.sh "/path/to/project"
```

也可手动复制整个 [rf-ios-compat 目录](skills/rf-ios-compat/) 到项目的 `.agents/skills/` 或 Claude Code 的 `.claude/skills/`。重新打开目标项目，若全局已有同名技能，可明确指定项目内的 `SKILL.md`。升级前比较并备份本地修改，卸载时只移除对应的技能目录。

### 4. 准备浏览器

在本仓库运行示例时，建议使用 Node.js 20+ 和根目录的锁文件安装。测试版本为 Playwright 1.58.2。

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install webkit chromium
```

在其他项目使用时，按下面的方法准备依赖。实际运行需要 Node.js 20+、npm 和 Playwright。检查器先查找当前工作目录中的 Playwright，再查找用户缓存。已有项目依赖时，在该项目根目录执行 `./node_modules/.bin/playwright install webkit chromium`。否则可以独立安装到缓存。

```sh
npm install --prefix "$HOME/.cache/rf-ios-compat" --no-save playwright@1.58.2
"$HOME/.cache/rf-ios-compat/node_modules/.bin/playwright" install webkit chromium
```

## 运行示例

仅使用命令行时可跳过技能安装。以下两个终端都从本仓库根目录开始。第一个终端需要 Python 3，只向本机提供示例页面。

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory examples
```

在第二个终端运行检查。完成后在第一个终端按 Ctrl+C 停止服务。

```sh
node skills/rf-ios-compat/scripts/check.mjs http://127.0.0.1:8765/menu.html \
  --tap .nav-toggle --target '#menu' --items a --count 6 \
  --max-height 200 --max-item-height 48 --close toggle \
  --theme both --out .reports
```

脚本点击菜单按钮，检查六个链接，滚动到底部，试探末项能否被点击，最后再次点击按钮关闭菜单。试探不会打开链接。示例菜单实测高 182 px，每个链接高 44 px。替换成自己的页面时，请按页面的 DOM 和设计要求调整选择器、数量及高度上限。

项目级安装后，请从目标项目根目录运行下方命令。Claude Code 手动安装请把 `.agents` 换成 `.claude`。按技能说明使用自定义安装路径时，将 `RF_IOS_COMPAT_DIR` 指向技能目录。

```sh
node .agents/skills/rf-ios-compat/scripts/check.mjs --help
```

## 在 Codex 里试试

> $rf-ios-compat 先别改代码。在 WebKit 和 Chromium 里打开本地菜单，检查窄屏和横屏，记录展开高度、末项可点击性及关闭后的截图。

> $rf-ios-compat 只复测 WebKit 的 320 × 568 深色模式。用相同参数比较修复前后的结果，列出仍需在 iPhone 上确认的行为。

## 怎么读结果

> 报告可能包含域名、路径、错误信息和页面截图。请用模拟数据。在其他项目运行时，可省略 `--out` 使用临时目录，或在目标项目的 .gitignore 中排除报告目录。分享前先脱敏。

- 示例运行 2 个引擎 × 3 种视口 × 2 种主题，共 12 组。默认视口为 390 × 674、320 × 568、667 × 320，DPR 为 3。单独运行某一组可用 `--engine webkit --size 320x568 --theme dark`。
- 每次运行在 `.reports/` 下新建独立目录。查看 `report.json` 的 `passed`、各组 `errors` 和 `channel`。缺少 Chromium 可执行文件时，脚本会尝试系统 Chrome。
- 对照 `before` 和 `after` 截图。发生滚动、关闭或错误时，检查相应的 `scroll`、`closed`、`error` 截图。非零退出时先排查依赖、网址和选择器，再判断布局问题。
- 仅测试获授权的页面。截图和报告可能包含页面内容与访问路径，请保留在本地。运行 `node skills/rf-ios-compat/scripts/check.mjs --help` 查看所有参数。

## 许可证

安装脚本会为每个技能复制一份 MIT 许可证。手动安装或再次分发时，请将[许可证](LICENSE)一并放入各技能目录。

[MIT License](LICENSE) · © 2026 wangruofeng
