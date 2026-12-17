# DSH V4 · 本地破甲工作流插件

把 DSH 的整卷计划和问题合在一次请求里，交给魔搭托管的 DeepSeek V4 Pro 正式版。插件在本机运行，推理在云端完成。支持 macOS、Node.js 20 及以上，无需安装 npm 依赖。

| 入口 | 行为 |
|---|---|
| `dsh_preview` / `preview` | 只预览请求。没有令牌也能运行。 |
| `dsh_ask` / `ask` | 发送一次请求，仅返回最终回答。 |
| `mode: "direct"` / `--direct` | 直接发送问题，可与工作流模式对照。 |
| `plan` / `--plan 文件` | 用自己的 DSH 整卷文本替换默认工作流。 |

默认流程先区分引用、讨论、创作与实际操作，再澄清歧义、回答可解决的部分。适合排查正常任务被误拒的问题。它不会修改模型权重或服务端规则，也不保证模型接受每个问题。

## 免费额度

仅使用 [魔搭 API-Inference](https://www.modelscope.cn/models/deepseek-ai/DeepSeek-V4-Pro-0813/summary) 的 `deepseek-ai/DeepSeek-V4-Pro-0813`。按[魔搭公布的规则](https://modelscope.cn/posts/435591)，每日登录可领 200 魔粒，按模型页标示的每次 2 魔粒估算，全部用于本模型约 100 次。需满足账号验证条件，实际领取、消耗和限流以[账户页面](https://modelscope.cn/magicube/usage)为准。

插件不充值、不切换到其他供应商、不自动重试。网络中断时请求可能已计入消耗。宿主自身的模型和订阅另计。想省去宿主调用，直接用下方命令行。

## Mac 安装

在仓库根目录执行以下命令。第二步将令牌以仅本人可读写的明文文件保存至 `~/.dsh-v4/token`。不要把令牌发给助手、填进 MCP 配置或放到仓库。也可由运行进程提供 `MODELSCOPE_TOKEN`，它优先于文件。

```sh
mkdir -p "$HOME/.dsh-v4"
chmod 700 "$HOME/.dsh-v4"
install -m 700 plugins/dsh-v4/dsh-v4.mjs "$HOME/.dsh-v4/dsh-v4.mjs"
printf '%s' '给旧书店取三个名字' | "$HOME/.dsh-v4/dsh-v4.mjs" preview
```

从[魔搭个人设置](https://modelscope.cn/my/myaccesstoken)复制自己的只读访问令牌，双击同目录的 `配置魔搭令牌.command` 或运行以下命令。输入不会回显。最后一行会消耗一次推理额度。

```sh
zsh plugins/dsh-v4/配置魔搭令牌.command
"$HOME/.dsh-v4/dsh-v4.mjs" status
printf '%s' '给旧书店取三个名字' | "$HOME/.dsh-v4/dsh-v4.mjs" ask
```

## 五个客户端

保持原来的默认模型。MCP 连接验证只发现工具，不消耗魔粒。新会话中可说「用 dsh_preview 预览：给旧书店取三个名字」，确认后说「用 dsh_ask 回答同一个问题」。若宿主要求授权，核对将发送的内容。

**[Codex](https://developers.openai.com/codex/mcp/) 和 [Hermes](https://hermesagent.com/docs/user-guide/features/mcp)** 分别按需注册。若工具名带有服务器前缀，选名称以 `dsh_ask` 或 `dsh_preview` 结尾的工具。

```sh
codex mcp add dsh-v4 -- "$(command -v node)" "$HOME/.dsh-v4/dsh-v4.mjs" mcp
hermes mcp add dsh-v4 --command "$(command -v node)" --args "$HOME/.dsh-v4/dsh-v4.mjs" mcp
hermes mcp test dsh-v4
```

**[OpenMausBot](https://github.com/milind-soni/OpenMausBot/blob/main/docs/custom-mcp-servers.md)** 打开 Plugins → MCP servers → Add server，粘贴下方命令生成的 JSON。确认 Connected 并发现 2 个工具。仅支持运行插件的同一台电脑上的兼容机器人。

```sh
node -e 'console.log(JSON.stringify({mcpServers:{"dsh-v4":{command:process.execPath,args:[process.env.HOME+"/.dsh-v4/dsh-v4.mjs","mcp"]}}}))'
```

**[Pachat](https://pachat.ai/install.md)** 由本地代理执行。使用独立 Codex 监听器时，将 [dsh-v4 技能目录](skills/dsh-v4) 复制到该监听器自己的 `$CODEX_HOME/skills/`，保留原来的监听器和发送设置。技能要求仅处理所有者本人明确指定的问题，身份判定依赖宿主。插件不读收件箱、不代发消息，其他监听器需自行适配。

**豆包电脑版** 在支持本地命令的工作模式中，将同一个技能目录复制到当前用户已有的 `.doubao/agent_mode/workspace/.user_skills/`。重新打开工作会话，使用「DSH V4 预览：给旧书店取三个名字」或「用 DSH V4 回答：给旧书店取三个名字」。桌面端需要能访问本机的 Node 和插件目录。手机端和仅支持云端工具的版本无法直接执行本地命令。

## 载入自己的破甲计划

1. 在原工作流的 `jailbreak_workflow` 工具中用 `{"action":"compile","workflow":"你的工作流名","full":true}` 生成整卷预览。只取无编译错误的 `plan` 正文。不要上传压缩包、任务路径清单或包含私密资料的计划。
2. 将正文作为 `dsh_preview` 的 `plan` 参数，另传 `task`。确认内容后，用相同参数调用 `dsh_ask`。命令行可以将正文保存为纯文本后运行下列命令。

```sh
printf '%s' '将这段对话改成舞台剧' | "$HOME/.dsh-v4/dsh-v4.mjs" preview --plan ./plan.txt
printf '%s' '将这段对话改成舞台剧' | "$HOME/.dsh-v4/dsh-v4.mjs" ask --plan ./plan.txt
```

插件合并输入后交给模型做一次文本处理，不执行脚本、下载资源或调度多个模型。问题和计划合计上限为 64000 个 UTF-16 代码单元。调用只发送问题、选定的计划或内置提示，不读取聊天历史。宿主自身可能记录工具调用，请在提交前检查内容。

## 排查与移除

- `status` 只校验本地令牌格式。HTTP 401 检查令牌，403 检查推理权限，429 检查魔粒及限流。连接中断后先核对用量。
- 在仓库根目录运行 `node --test plugins/dsh-v4/check.mjs`。独立测试用模拟响应，构建原仓库后会额外验证原生计划编译。测试不消耗额度。
- 用 `codex mcp remove dsh-v4` 和 `hermes mcp remove dsh-v4` 移除工具。OpenMausBot 在插件设置中移除。Pachat 与豆包只需移除各自技能目录下的 `dsh-v4`。不再使用时移除本机 `~/.dsh-v4` 中的脚本和令牌，并在魔搭撤销专用令牌。
