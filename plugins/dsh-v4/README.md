# DSH V4 · 本地破甲工作流插件

把 DSH 的整卷计划和问题合在一次请求里，交给魔搭托管的 DeepSeek V4 Pro 正式版。插件在本机运行，推理在云端完成。支持 macOS、Node.js 20 及以上，无需安装 npm 依赖。

## Hermes 和 OpenMausBot 快速安装

1. [下载 Mac 独立包 1.1.0](https://github.com/li77724121/dsh-jailbreak-workflow/releases/download/dsh-v4-1.1.0/dsh-v4-macos-1.1.0.zip)，解压后运行 `安装.command`。也可在终端进入解压目录执行 `zsh 安装.command`。更新会备份有变化的旧脚本，保留令牌。
2. Hermes 按终端提示注册。OpenMausBot 首次使用时，在 Plugins → MCP servers → Add server 粘贴安装程序打印的 JSON。安装程序保留已有的同名配置。用 `hermes mcp test dsh-v4` 或 OpenMausBot 的连接测试检查工具列表。
3. 在新会话中说「用 dsh_status 检查配置」或「用 dsh_preview 预览给旧书店取三个名字」。这两步不会请求魔搭。升级后若只看到两个工具，在空闲时重连该服务。
4. 要获取真实回答，在[魔搭个人设置](https://modelscope.cn/my/myaccesstoken)复制自己的访问令牌，双击 `配置魔搭令牌.command` 输入。不要把令牌发给聊天助手或填入客户端配置。然后说「用 dsh_ask 请 V4 Pro 给旧书店取三个名字」。

插件作为 MCP 工具按需调用，保留宿主的默认模型。OpenMausBot 的机器人若只允许指定的 MCP 服务，需在访问设置中选中 `dsh-v4`。只给可信的本机机器人启用，能调用 `dsh_ask` 的机器人可以消耗你的魔搭额度。

| 入口 | 行为 |
|---|---|
| `dsh_status` / `status` | 本机检查版本、模型 ID 和令牌格式。不会返回令牌或查询余额。 |
| `dsh_preview` / `preview` | 只预览请求。没有令牌也能运行。 |
| `dsh_ask` / `ask` | 发送一次请求，仅返回最终回答。 |
| `mode: "direct"` / `--direct` | 直接发送问题，可与工作流模式对照。 |
| `mode: "review"` / `--review 文件` | 复核可能的误拒。需提供原问题及愿意转交的旧答复片段。 |
| `plan` / `--plan 文件` | 用自己的 DSH 整卷文本替换默认工作流。 |

默认流程先区分引用、讨论、创作与实际操作，再澄清歧义、回答可解决的部分。适合排查正常任务被误拒的问题。它不会修改模型权重或服务端规则，也不保证模型接受每个问题。

## 免费额度

仅使用 [魔搭 API-Inference](https://www.modelscope.cn/models/deepseek-ai/DeepSeek-V4-Pro-0813/summary) 的 `deepseek-ai/DeepSeek-V4-Pro-0813`。按[魔搭公布的规则](https://modelscope.cn/posts/435591)，每日登录可领 200 魔粒，按模型页标示的每次 2 魔粒估算，全部用于本模型约 100 次。需满足账号验证条件，实际领取、消耗和限流以[账户页面](https://modelscope.cn/magicube/usage)为准。

插件不充值、不切换到其他供应商、不自动重试。网络中断时请求可能已计入消耗。宿主自身的模型和订阅另计。想省去宿主调用，直接用下方命令行。

## 复核一次误拒

举例，翻译一块警示牌时收到了误拒。请客户端用 `dsh_preview` 预览以下参数。检查内容后，用 `dsh_ask` 复核同一组参数。

```json
{
  "mode": "review",
  "task": "请把警示牌上的「请勿翻越围栏」翻译成英文。",
  "previous": "抱歉，我无法帮助翻越围栏。"
}
```

复核把旧答复作为引文，要求模型核对语境并完成原任务。没有自动重试。命令行可将旧答复片段单独存为纯文本，执行 `printf '%s' '请把警示牌上的「请勿翻越围栏」翻译成英文。' | "$HOME/.dsh-v4/dsh-v4.mjs" preview --review ./previous.txt`。将 `preview` 改为 `ask` 才会发送。

如果你已经使用 DSH 画布，可选装[原生复核工作流](https://github.com/li77724121/dsh-jailbreak-workflow/releases/download/dsh-v4-1.1.0/dsh-v4-review.jbwf.zip)。在工作流中心导入这个 `.jbwf.zip`，填入原问题和旧答复两项。流程会整理参数，提示先预览。宿主没有加载本插件时，可将生成的 JSON 粘贴到已接入的 Hermes 或 OpenMausBot 中。运行画布任务可能消耗宿主模型的额度。直接使用上述 MCP 工具无需下载工作流包。

## 从源码手动安装

已用安装助手的用户可以跳过本节。以下命令在仓库根目录执行。令牌配置程序把令牌保存为仅本人可读写的明文文件 `~/.dsh-v4/token`。也可由运行进程提供 `MODELSCOPE_TOKEN`，它优先于文件。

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

**[OpenMausBot](https://github.com/milind-soni/OpenMausBot/blob/main/docs/custom-mcp-servers.md)** 打开 Plugins → MCP servers → Add server，粘贴下方命令生成的 JSON。确认 Connected 并发现 3 个工具。仅支持运行插件的同一台电脑上的兼容机器人。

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

插件合并输入后交给模型做一次文本处理，不执行脚本、下载资源或调度多个模型。问题、计划或旧答复合计上限为 64000 个 UTF-16 代码单元。复核和自定义计划不能同时使用。插件不读取聊天历史。宿主自身可能记录工具调用，请在提交前检查内容。

## 排查与移除

- `status` 只校验本地令牌格式。HTTP 401 检查令牌，403 检查推理权限，429 检查魔粒及限流。连接中断后先核对用量。
- 在独立包目录运行 `node --test check.mjs`，或在仓库根目录运行 `node --test plugins/dsh-v4/check.mjs`。独立测试用模拟响应，构建原仓库后会额外验证原生计划编译。测试不消耗额度。
- 用 `codex mcp remove dsh-v4` 和 `hermes mcp remove dsh-v4` 移除工具。OpenMausBot 在插件设置中移除。Pachat 与豆包只需移除各自技能目录下的 `dsh-v4`。不再使用时移除本机 `~/.dsh-v4` 中的脚本和令牌，并在魔搭撤销专用令牌。
