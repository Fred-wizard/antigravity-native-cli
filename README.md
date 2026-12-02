# Antigravity Native CLI for Magpie

[English](README.en.md) · [下载 Windows x64 安装包](https://github.com/Fred-wizard/antigravity-native-cli/releases/latest)

Magpie 的本地 Antigravity CLI 扩展。搜索通过官方 CLI 的默认 Agent 执行，返回搜索工具给出的来源。并发相同查询会按账号合并。项目也包含基于 Headless 流的会话续接和工具结果回传代码。

## 安装

1. 安装并打开 [Magpie](https://usemagpie.ai/)。
2. 从 [GitHub Releases](https://github.com/Fred-wizard/antigravity-native-cli/releases/latest) 下载 Windows x64 ZIP，解压后运行 `Setup.cmd`。安装器会校验并补装需要的官方 Antigravity CLI。
3. 若已使用这个插件安装过且登录有效，可在解压目录运行 `.\Setup.cmd -SkipLogin`。如果同时装有另一个提供 `agy-cli` 的插件，请在 Magpie 插件页关闭重复条目。

发布包包含源码和安装脚本。账号、凭据、会话、日志和 Antigravity 二进制由运行环境单独管理。

## 使用范围

Antigravity 订阅可通过官方 CLI 作为工具或子任务使用。把订阅额度作为外部 Agent 的通用模型代理属于 Google FAQ 明确限制的用途。需要让 Codex、DSH 或其他客户端直接选择 Gemini 模型时，请使用获授权的 Gemini API 方案。 [Google Antigravity FAQ](https://antigravity.google/docs/faq)

## 开发

使用 Node.js 22，然后运行 `npm test`。测试包含本地账号身份校验和 Headless 会话续接。

基于 [Magpie 社区的 Antigravity 插件](https://github.com/magpie-community/plugins/tree/main/packages/agy-cli)。上游版权及 MIT 许可见 [LICENSE](LICENSE)，历史来源见 [NOTICE](NOTICE.md)。本项目由社区维护。
