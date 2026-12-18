#!/bin/zsh -f
set -eu
umask 077
cd "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
bin=$(whence -p ollama)
echo '3793e1e6e2266919d6e015287221b41100175a98eddaba92e111aed3b05c93c4  LFM3-1.7B-Q4_K_M.gguf' | shasum -a 256 -c -
export OLLAMA_HOST=127.0.0.1:11582
label=local.dsh-v4.ollama
agent="$HOME/Library/LaunchAgents/$label.plist"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/.dsh-v4/models"
if [[ ! -e "$agent" ]]; then
  ! lsof -nP -iTCP:11582 -sTCP:LISTEN >/dev/null || exit 1
  python3 - "$agent" "$label" "$bin" <<'PY'
import os,plistlib,sys
file,label,bin=sys.argv[1:]
with open(file,'xb') as f:
 plistlib.dump(dict(Label=label,ProgramArguments=[bin,'serve'],RunAtLoad=True,KeepAlive=True,EnvironmentVariables=dict(OLLAMA_HOST=os.environ['OLLAMA_HOST'],OLLAMA_MODELS=os.path.expanduser('~/.dsh-v4/models'),OLLAMA_NUM_PARALLEL='1',OLLAMA_NO_CLOUD='1',OLLAMA_KEEP_ALIVE='1m')),f)
PY
fi
launchctl print "gui/$UID/$label" >/dev/null 2>&1 || launchctl bootstrap "gui/$UID" "$agent"
curl -qfsS --retry 5 --retry-connrefused --retry-delay 1 "http://$OLLAMA_HOST/api/version"
"$bin" create dsh-lfm3 -f Modelfile
