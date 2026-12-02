# Antigravity Native CLI for Magpie

[简体中文](README.md) · [Windows x64 releases](https://github.com/Fred-wizard/antigravity-native-cli/releases/latest)

A local Magpie extension for the official Antigravity CLI. Web search runs through the CLI's default agent and returns sources from its native search tool. Identical concurrent searches on the same account share one request. The repository also contains session continuation and client tool-result forwarding over the CLI's headless stream.

## Installation

1. Open [Magpie](https://usemagpie.ai/).
2. Download and extract the Windows x64 ZIP from [Releases](https://github.com/Fred-wizard/antigravity-native-cli/releases/latest), then run `Setup.cmd`.
3. Run `.\Setup.cmd -SkipLogin` if this plugin is already installed and the existing sign-in is valid. Disable a duplicate Magpie plugin serving the same `agy-cli` provider.

The release contains source and installer scripts. The official CLI is installed separately when needed. Sign-ins, credentials, conversations, and logs are managed separately on each machine.

## Supported use

Google permits calling the official CLI as a tool or subagent. Its FAQ restricts using the subscription as a raw model proxy for another agent loop. Use an authorized Gemini API for direct model access from another client. [Google Antigravity FAQ](https://antigravity.google/docs/faq)

## Development

Run `npm test` with Node.js 22. See [NOTICE](NOTICE.md) for provenance and [LICENSE](LICENSE) for the MIT license and upstream copyright.
