#!/bin/zsh -f
set -eu
umask 077
dir="$HOME/.dsh-v4"
print '请在 https://modelscope.cn/my/myaccesstoken 复制个人魔搭访问令牌。'
print '只保存到 ~/.dsh-v4/token。本步骤不联网，不消耗魔粒。'
if [[ -L "$dir" || -L "$dir/token" || -d "$dir/token" ]]; then
  print -u2 '检测到异常的配置路径，已停止。'
  exit 1
fi
if [[ -e "$dir/token" ]]; then
  read -q 'replace?已有令牌，替换它吗？[y/N] ' || { print; exit 0; }
  print
fi
read -rs 'secret?粘贴魔搭令牌并按回车（输入隐藏）→ '
print
export LC_ALL=C
if [[ ! "$secret" =~ '^ms-[!-~]+$' || ${#secret} -gt 4095 ]]; then
  print -u2 '需要以 ms- 开头的魔搭访问令牌，未保存。'
  exit 1
fi
mkdir -p "$dir"
chmod 700 "$dir"
tmp=$(mktemp "$dir/token.XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
print -r -- "$secret" > "$tmp"
unset secret
chmod 600 "$tmp"
mv -f "$tmp" "$dir/token"
print '已保存。可在已接入的客户端输入「用 dsh_ask 指定 target=v4pro 回答：1+1 等于几？」。'
