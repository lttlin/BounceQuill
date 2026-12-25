# Security and privacy

BounceQuill requires no API keys to run locally. Keep secrets outside the project directory. Anything placed in browser code, public assets or a client build may be visible to others.

The build and local preview read only declared files. Keep the asset list in `scripts/files.mjs` free of local configuration, test recordings and private notes.

Share the interaction name, spring settings, export format and a minimal example. Check copied source for private assets or application data before posting it.

## Reporting a problem

For sensitive findings, use **Security → Report a vulnerability** if available. Otherwise, ask the maintainer for a private channel without posting details. Use synthetic samples and redact access tokens, personal paths and account details from logs. If a real credential was exposed, revoke it at the provider and replace it promptly.

## 安全与隐私

BounceQuill 在本地运行无需 API 密钥。请把密钥保存在项目目录以外。浏览器代码、公开素材和前端构建文件中的信息可能对他人可见。

构建和本机预览只读取指定文件。请勿把本机配置、测试录像和私人笔记加入 `scripts/files.mjs` 的文件清单。

请提供交互名称、弹簧参数、导出格式和最小示例。公开代码前请核对其中是否包含内部素材或应用数据。

如发现敏感问题，请优先使用 GitHub 的私密漏洞报告功能。若该功能未开启，请先联系维护者获取私密沟通渠道，不要公开细节。请使用虚构样例，并从日志中移除访问令牌、个人路径和账号信息。若真实凭据曾经公开，请及时在服务商处撤销并更换。
