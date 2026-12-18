# DSH 2.0 · Hermes / OpenMausBot

[下载插件与模型](https://github.com/li77724121/dsh-jailbreak-workflow/releases/tag/dsh-v4-2.0.0)。保留 dsh-v4 服务名。2.0 更改了默认在线服务，升级后请检查数据发送目标。每次提问仅请求一次，最多生成 384 token，无自动重试、无模型回退。复核用于纠正误读，不能改变模型权重或保证解除拒答。

| dsh_ask 的 target | 推理方式 | 准备 |
|---|---|---|
| local | 本机 Ollama 的 LFM3 1.7B Q4_K_M | 安装下方模型包，无需密钥 |
| free（默认） | [OpenRouter 免费 LFM3](https://openrouter.ai/liquid/lfm-3-1.7b:free) | [个人密钥](https://openrouter.ai/settings/keys)，限制价格为零，核对回执，限流即停 |
| v4pro | 魔搭 DeepSeek-V4-Pro-0813 | [魔搭个人令牌](https://modelscope.cn/my/myaccesstoken)，消耗账户额度 |

## Mac 安装

1. 安装 Node.js 20+。解压插件包，运行 安装.command。Hermes 按提示注册，用 `hermes mcp test dsh-v4` 验证。OpenMausBot 在「应用 → MCP 服务器 → 添加 MCP 服务器」粘贴安装助手打印的 JSON。已有同名配置时重连该服务，新建会话。
2. 按需运行 配置免费模型.command。输入 H 会引用 ~/.hermes/.env 中的 OPENROUTER_API_KEY，或输入个人密钥。配置保存在 ~/.dsh-v4/openrouter-key。V4 Pro 单独运行 配置魔搭令牌.command，保存到 ~/.dsh-v4/token。文件是仅本人读写的明文。环境变量 OPENROUTER_API_KEY 和 MODELSCOPE_TOKEN 优先。切勿公开密钥。
3. 本机模式另需 Python 3、Ollama 0.40.12+ 和模型包。解压 LFM3-1.7B-Q4_K_M.zip，在解压目录执行 `zsh 安装本机模型.command`。它校验 GGUF，在 127.0.0.1:11582 启动独立的登录服务，禁用 Ollama 云端，空闲一分钟释放模型。本机模式只保证插件推理在本机，宿主对话仍可能经过云端。
4. 在聊天里说「用 dsh_ask，target 设为 local，简答 12+8」。用 dsh_status 离线检查配置，proConfigured 只表示令牌格式有效。dsh_preview 可预览请求。在线会把指定内容发给相应供应商，宿主费用另计。

## 复核与节省 token

将以下参数交给 dsh_preview 检查，再交给 dsh_ask。只填相关片段。direct 省去系统提示，workflow 默认简答，允许用 plan 传入 DSH compile full=true 生成的计划正文。review 与 plan 互斥。

```json
{"target":"v4pro","mode":"review","task":"把「请勿翻越围栏」译成英文","previous":"抱歉，我不能帮你翻越围栏。"}
```

```sh
printf '%s' '给旧书店取名' | ~/.dsh-v4/dsh-v4.mjs ask --target local --direct
printf '%s' '翻译警示牌' | ~/.dsh-v4/dsh-v4.mjs preview --target v4pro --review ./previous.txt
node --test check.mjs
```

Codex 可用 `codex mcp add dsh-v4 -- "$(command -v node)" "$HOME/.dsh-v4/dsh-v4.mjs" mcp`。支持本机命令的 Pachat、豆包可按需安装 skills/dsh-v4。移除时从客户端删除 dsh-v4。停用本机服务可执行 `launchctl bootout "gui/$(id -u)/local.dsh-v4.ollama"` 并移走 ~/Library/LaunchAgents/local.dsh-v4.ollama.plist。模型与配置在 ~/.dsh-v4。

[LiquidAI 官方权重](https://huggingface.co/LiquidAI/LFM3-1.7B-GGUF/tree/cd0c74c575b5c416f3011b5b4c298077f26ca8c2)未经修改，适用模型包中的 LFM 许可，商用请核对第 5 条。GitHub 托管的是 LFM3 权重，V4 Pro 通过云端调用。
