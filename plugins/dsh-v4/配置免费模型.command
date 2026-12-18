#!/bin/zsh -f
set -eu
umask 077
dir="$HOME/.dsh-v4"
dest="$dir/openrouter-key"
print '使用 OpenRouter 的 LiquidAI LFM3 1.7B 免费模型。'
print '已有 Hermes 密钥时输入 H，只保存引用。插件调用时会读取 ~/.hermes/.env 中的 OPENROUTER_API_KEY。'
print '也可从 https://openrouter.ai/settings/keys 获取自己的密钥，粘贴后仅保存到 ~/.dsh-v4/openrouter-key。'
if [[ -L "$dir" || -L "$dest" || ( -e "$dest" && ! -f "$dest" ) ]]; then
  print -u2 '检测到异常的配置路径，已停止。'
  exit 1
fi
if [[ -e "$dest" ]]; then
  read -q 'replace?已有配置，替换它吗？[y/N] ' || { print; exit 0; }
  print
fi
read -rs 'secret?输入 H 或粘贴 OpenRouter 密钥，再按回车（输入隐藏）→ '
print
export LC_ALL=C
if [[ "$secret" == [hH] ]]; then
  secret='@hermes'
elif [[ ! "$secret" =~ '^sk-or-[A-Za-z0-9_-]{12,}$' || ${#secret} -gt 4095 ]]; then
  print -u2 '需要以 sk-or- 开头的 OpenRouter 密钥，未保存。'
  exit 1
fi
mkdir -p "$dir"
chmod 700 "$dir"
tmp=$(mktemp "$dir/openrouter-key.XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
print -r -- "$secret" > "$tmp"
unset secret
chmod 600 "$tmp"
mv -f "$tmp" "$dest"
print '配置已保存。用 dsh_status 检查，再说「用 dsh_ask 免费在线回答 1+1 等于几？」。'
