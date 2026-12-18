#!/bin/zsh -f
set -eu
umask 077
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
src=${0:A:h}
dir="$HOME/.dsh-v4"
script="$dir/dsh-v4.mjs"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 20 ? 1 : 0)' 2>/dev/null; then
  print -u2 '请先安装 Node.js 20 或更新版本，再运行本程序。'
  exit 1
fi
if [[ -L "$dir" || -L "$script" || ( -e "$script" && ! -f "$script" ) ]]; then
  print -u2 '插件目录或脚本路径异常，已停止。'
  exit 1
fi
mkdir -p "$dir"
chmod 700 "$dir"
bin=$(whence -p node)
stage=$(mktemp -d "$dir/install.XXXXXXXX")
tmp="$stage/dsh-v4.mjs"
trap 'rm -f "$tmp"; rmdir "$stage"' EXIT
if [[ "$bin" == *[[:space:]]* ]]; then
  cp "$src/dsh-v4.mjs" "$tmp"
else
  print -r -- "#!$bin" > "$tmp"
  tail -n +2 "$src/dsh-v4.mjs" >> "$tmp"
fi
printf '%s' '离线自检' | "$bin" "$tmp" preview >/dev/null
if [[ -f "$script" ]] && ! cmp -s "$script" "$tmp"; then
  backup=$(mktemp "$dir/dsh-v4.backup.XXXXXXXX")
  cp "$script" "$backup"
  print -r -- "旧版已备份到 $backup"
fi
chmod 700 "$tmp"
mv -f "$tmp" "$script"
print 'DSH 免费版已安装。dsh_ask 通过 OpenRouter 调用 LFM3 1.7B 免费版，宿主默认模型不变。'
if (( $+commands[hermes] )); then
  if hermes mcp get dsh-v4 >/dev/null 2>&1; then
    print 'Hermes 已有 dsh-v4 配置，已保留。可用 hermes mcp test dsh-v4 检查。'
  else
    hermes mcp add dsh-v4 --command "$bin" --args "$script" mcp ||
      print -u2 'Hermes 未完成注册，请按 README 中的命令检查。'
  fi
else
  print '未找到 Hermes 命令，安装 Hermes 后可重新运行。'
fi
"$bin" --input-type=module - "$bin" "$script" <<'NODE'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
const [, , command, file] = process.argv
let existing
try {
  const config = JSON.parse(readFileSync(homedir() + '/.openmausbot/config.json', 'utf8'))
  existing = config.mcpServers?.['dsh-v4']
} catch (e) {
  if (e.code !== 'ENOENT') console.error('无法读取 OpenMausBot 配置，请在应用中核对。')
}
if (existing) {
  console.log(existing.enabled !== false && existing.args?.[0] === file && existing.args?.[1] === 'mcp'
    ? 'OpenMausBot 已配置 dsh-v4。'
    : 'OpenMausBot 存在同名或停用的服务，请在应用中核对。')
} else {
  console.log('在 OpenMausBot 的「应用 → MCP 服务器 → 添加 MCP 服务器」粘贴下一行并添加。')
  console.log(JSON.stringify({ mcpServers: { 'dsh-v4': { command, args: [file, 'mcp'] } } }))
}
NODE
print 'V4 Pro 网页体验可在新会话里说「用 dsh_web 在方舟网页免费问 V4 Pro」。需已登录浏览器。按需配置 API，运行 dsh_status 检查。'
