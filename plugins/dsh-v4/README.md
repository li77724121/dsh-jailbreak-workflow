# DSH 2.2 · Hermes / OpenMausBot

[下载插件](https://github.com/li77724121/dsh-jailbreak-workflow/releases/tag/dsh-v4-2.2.0) · [本机 LFM3 模型包](https://github.com/li77724121/dsh-jailbreak-workflow/releases/tag/dsh-v4-2.0.0)。保留 dsh-v4 服务名。2.0 更改了默认在线服务，升级后请检查数据发送目标。插件 API 每次仅请求一次，最多生成 384 token，无自动重试、无模型回退。复核用于纠正误读，不能改变模型权重或保证解除拒答。

| dsh_ask 的 target | 推理方式 | 准备 |
|---|---|---|
| local | 本机 Ollama 的 LFM3 1.7B Q4_K_M | 安装下方模型包，无需密钥 |
| free（默认） | [OpenRouter 免费 LFM3](https://openrouter.ai/liquid/lfm-3-1.7b:free) | [个人密钥](https://openrouter.ai/settings/keys)，限制价格为零，核对回执，限流即停 |
| nemotron | [NVIDIA Nemotron 3.5 Super VL 免费版](https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free) | 使用相同的 OpenRouter 个人密钥和零价限制，只接受文本。 |
| v4pro | DeepSeek V4 Pro 正式版 | 显式绑定方舟时仅走方舟，否则仅走[魔搭](https://modelscope.cn/my/myaccesstoken)。均消耗对应账号额度。 |

## 使用免费 Nemotron

安装插件并配置 OpenRouter 密钥后，在 Hermes 或 OpenMausBot 中说「用 dsh_ask，target=nemotron，简答 47+58」。终端可用 `printf '%s' '47+58' | ~/.dsh-v4/dsh-v4.mjs ask --target nemotron --direct`。默认不启用额外推理，最多生成 384 tokens。不会把 V4 Pro 请求自动改发给这个模型。

[官方 GitHub 指南](https://github.com/NVIDIA-NeMo/Nemotron/tree/main/usage-cookbook/Nemotron-3.5-Super-VL)介绍了模型的多模态能力。插件仅转交指定文本，输入上限仍为 64000 个字符。图片、原生工具调用和长上下文需要客户端直接使用模型 ID `nvidia/nemotron-3.5-super-vl:free`。免费服务可能限流或暂停。

## 使用 DeepSeek V4 Pro

只需网页时，进入[方舟体验页](https://console.volcengine.com/ark/region:cn-beijing/agent)，输入 `/deepseek-v4-pro`，选「DeepSeek-V4-Pro正式版」。先核对剩余免费额度。网页体验与 API 权限分开。

在支持浏览器操作且已登录方舟的客户端，可说「用 dsh_web 在方舟网页免费问 V4 Pro，17 加 32 等于几？」。`dsh_web` 只整理问题和浏览器步骤，不调用 API，不读取浏览器凭据。返回 `sent:false` 时尚未提交问题。需要宿主浏览器操作并读取最终回答，每个新对话都会重置最大输出长度，请在「参数」中重新设为 384 并检查。网页步骤要求剩余免费额度至少 8192 tokens，这是插件给短问题留的余量。没有浏览器工具时手动打开上面的体验页。在终端运行 `printf '%s' '17+32' | ~/.dsh-v4/dsh-v4.mjs web` 可离线查看步骤。

需要 Hermes 或 OpenMausBot 调用时，先安装下方插件。使用魔搭请配置个人令牌。使用火山方舟请先核对[免费额度](https://docs.volcengine.com/docs/ark/free-inference-quota?lang=zh)和[模型用量上限](https://console.volcengine.com/ark/region:cn-beijing/docs/activation-management)。方舟 API 有超额付费风险，插件不会替你开通服务、修改平台设置或查询账单。

1. 在方舟控制台确认当前账号已开通正式版，赠额足够且服务端限额已生效。若启用不了安心体验模式，请把模型用量上限设得明显低于剩余赠额。上限与赠额由账号下多个客户端共享，统计有延迟。无法确认时只用网页。
2. 将同账号方舟密钥保存在仅本人读写的 `~/.hermes/.env`。下面示例引用变量名 `ARK_API_KEY`，仅当平台限额高于 350000 且赠额足够时使用示例值，按需调低。只绑定一次，传入变量名，切勿在命令行粘贴密钥。
3. 运行 `~/.dsh-v4/dsh-v4.mjs bind-ark ARK_API_KEY 350000 --platform-capped`。此标记是你对平台上限的确认。随后在新会话中说「用 dsh_ask，target=v4pro，简答 12+8」。只发送文本，不使用付费联网工具。也可运行 `printf '%s' '12+8' | ~/.dsh-v4/dsh-v4.mjs ask --target v4pro --direct`。

`dsh_status` 的 `localBudgetRemaining` 仅为本机插件计数，不包括网页、其他客户端或直接 API 调用。每次先保守预扣，收到有效回执按实际总 tokens 结算，网络失败保留预扣。上限不会自动重置。密钥改变、余额不足、并发占用时停止。不要删除或覆盖 `~/.dsh-v4/ark-budget.json`。进程异常退出后若锁文件残留，先确认无在途请求并核对平台已用量。

## Mac 安装

1. 安装 Node.js 20+。解压插件包，运行 安装.command。Hermes 按提示注册，用 `hermes mcp test dsh-v4` 验证。OpenMausBot 在「应用 → MCP 服务器 → 添加 MCP 服务器」粘贴安装助手打印的 JSON。已有同名配置时重连该服务，新建会话。
2. 按需运行 配置免费模型.command。输入 H 会引用 ~/.hermes/.env 中的 OPENROUTER_API_KEY，或输入个人密钥。配置保存在 ~/.dsh-v4/openrouter-key。魔搭用户单独运行 配置魔搭令牌.command，保存到 ~/.dsh-v4/token。文件是仅本人读写的明文。环境变量 OPENROUTER_API_KEY 和 MODELSCOPE_TOKEN 优先。切勿公开密钥。
3. 本机模式另需 Python 3、Ollama 0.40.12+ 和模型包。解压 LFM3-1.7B-Q4_K_M.zip，在解压目录执行 `zsh 安装本机模型.command`。它校验 GGUF，在 127.0.0.1:11582 启动独立的登录服务，禁用 Ollama 云端，空闲一分钟释放模型。本机模式只保证插件推理在本机，宿主对话仍可能经过云端。
4. 在聊天里说「用 dsh_ask，target 设为 local，简答 12+8」。用 dsh_status 离线检查配置，proConfigured 只表示本机密钥配置通过检查。dsh_preview 可预览请求。proIssue 提示配置问题。若平台回执显示错误型号或非零费用，方舟本机限额将置零并停止后续请求。在线会把指定内容发给相应供应商，宿主费用另计。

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
