# rf-ios-compat

用 Playwright 对照 WebKit 和 Chromium，在本地检查 iOS 界面兼容性。当前 GitHub 仓库为私有。

将所需的 `skills/<名称>/` 目录复制到项目的 `.agents/skills/`，保留子目录。同名目录已存在时先比较内容。重新打开项目后按名称使用。

## [rf-ios-compat](skills/rf-ios-compat/SKILL.md)

Node.js 20+、Playwright、WebKit 和 Chromium。浏览器模拟不能代替真机。

> $rf-ios-compat 对照 WebKit 和 Chromium 检查本地导航栏在手机宽度下的展开、关闭和滚动。


## 本地验证

在仓库根目录运行以下命令查看用法。浏览器安装方式和复现步骤见上方技能说明。

```sh
node skills/rf-ios-compat/scripts/check.mjs --help
```
