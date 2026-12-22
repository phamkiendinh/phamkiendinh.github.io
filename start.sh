#!/usr/bin/env bash
# Runs the portfolio site locally and opens it in the browser (http://localhost:4321).
#   ./start.sh            dev server: reloads as you edit, shows draft projects too
#   ./start.sh preview    build if anything changed, then serve dist/ (what GitHub Pages gets)
#   ./start.sh build      build dist/ and stop
# Options: --no-browser (print the address instead), --port <n> (default 4321).
# Runs npm install first when package.json or package-lock.json changed. Ctrl+C stops the server.
# start.exe does the same on Windows: keep this file and launcher/start.cs in step.
set -euo pipefail
cd "$(dirname "$0")"

mode=dev
port=4321
openBrowser=1
while [ $# -gt 0 ]; do
  case "$1" in
    dev|preview|build) mode=$1 ;;
    --no-browser) openBrowser=0 ;;
    --port) [[ "${2:-}" =~ ^[0-9]+$ ]] || { echo "--port needs a number" >&2; exit 1; }; port=$2; shift ;;
    -h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Usage: ./start.sh [dev|preview|build] [--no-browser] [--port <n>]" >&2; exit 1 ;;
  esac
  shift
done

siteUrl="http://localhost:$port"
astro=(node node_modules/astro/bin/astro.mjs)
minNode=22.23.4   # Astro 7's minimum, also in package.json "engines"

fail() { printf '\nERROR: %s\n' "$1" >&2; exit 1; }
isWindowsShell() { [[ "$(uname -s)" =~ ^(MINGW|MSYS|CYGWIN) ]]; }
# Astro listens on "localhost", which can be IPv6 only (::1), so look at both addresses.
portOpen() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null || (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null; }
siteUp() { [[ "$(curl -fsS -m 3 "$siteUrl/" 2>/dev/null || true)" == *'<title>Dinh Pham'* ]]; }

openUrl() {
  if [ "$openBrowser" = 0 ]; then echo "Open $1 in your browser."; return 0; fi
  if isWindowsShell; then start "" "$1"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$1" >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then open "$1"
  else echo "Open $1 in your browser."
  fi
}

# Waits in the background until the site answers, then opens it once.
openWhenReady() {
  (
    for _ in $(seq 1 120); do
      if siteUp; then echo; echo "The site is ready: $siteUrl"; echo; openUrl "$siteUrl"; exit 0; fi
      sleep 1
    done
  ) &
}

# A build is needed when there is no dist/ yet, or when a source or config file is newer than it.
needsBuild() {
  [ -f dist/index.html ] || return 0
  [ -n "$(find src public scripts astro.config.mjs package.json package-lock.json tsconfig.json \
            -newer dist/index.html -print -quit 2>/dev/null)" ]
}

command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1 ||
  fail "Node.js $minNode or newer is not installed. Get it from https://nodejs.org and run this again."
node -e '
  const have = process.versions.node.split(".").map(Number), need = process.argv[1].split(".").map(Number);
  for (let i = 0; i < 3; i++) if (have[i] !== need[i]) process.exit(have[i] > need[i] ? 0 : 1);
' "$minNode" || fail "Node.js $(node -v) is installed, but the site needs Node.js $minNode or newer (https://nodejs.org)."

if [ "$mode" != build ]; then
  if siteUp; then
    echo "The site is already running at $siteUrl; opening it."
    openUrl "$siteUrl"
    exit 0
  fi
  portOpen "$port" && fail "Port $port is used by another program. Stop it, or use --port <n>."
fi

stamp=node_modules/.package-lock.json
if [ ! -f "$stamp" ] || [ package.json -nt "$stamp" ] || [ package-lock.json -nt "$stamp" ]; then
  echo "Installing packages (first run, or package.json changed)..."
  npm install --no-audit --no-fund || fail "npm install failed."
fi

case "$mode" in
  dev)
    openWhenReady
    exec "${astro[@]}" dev --port "$port"
    ;;
  build)
    "${astro[@]}" build || fail "The build failed (see above)."
    echo "Built dist/."
    ;;
  preview)
    if needsBuild; then
      echo "Building the site (sources changed since the last build)..."
      "${astro[@]}" build || fail "The build failed (see above)."
    fi
    openWhenReady
    exec "${astro[@]}" preview --port "$port"
    ;;
esac
