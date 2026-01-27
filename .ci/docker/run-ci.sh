#!/usr/bin/env bash
set -euo pipefail

PM=${1:-yarn}
MODE=${2:-test} # test or pack

echo ">>> Running CI inside container (package manager: $PM, mode: $MODE)"

install_and_lock() {
  if [ "$PM" = "yarn" ]; then
    URL=https://repo.yarnpkg.com/4.12.0/packages/yarnpkg-cli/bin/yarn.js
    if curl -sSfI "$URL"; then
      corepack enable && corepack prepare yarn@4.12.0 --activate
    else
      echo "Registry unreachable; try to use cached corepack tarball if present"
    fi
    corepack yarn@4.12.0 install --immutable
  elif [ "$PM" = "pnpm" ]; then
    # If project is pinned to yarn via package.json, skip pnpm to avoid failure
    PM_FIELD=$(node -e "console.log(require('./package.json').packageManager || '')" 2>/dev/null || echo "")
    if echo "$PM_FIELD" | grep -qi 'yarn'; then
      echo "Project packageManager is: $PM_FIELD -> pnpm is incompatible; skipping pnpm steps"
      exit 0
    fi

    corepack enable && corepack prepare pnpm@8 --activate
    if [ -f pnpm-lock.yaml ]; then
      corepack pnpm@8 install --frozen-lockfile
    else
      corepack pnpm@8 install
    fi
  else
    if [ -f package-lock.json ]; then
      npm ci
    else
      echo "No package-lock.json found; falling back to 'npm install'"
      npm install
    fi
  fi
} 

run_lint_type_test() {
  if [ "$PM" = "yarn" ]; then
    corepack yarn@4.12.0 run lint
    corepack yarn@4.12.0 run typecheck
    corepack yarn@4.12.0 run test:coverage
  elif [ "$PM" = "pnpm" ]; then
    pnpm run lint
    pnpm run typecheck
    pnpm run test:coverage
  else
    npm run lint
    npm run typecheck
    npm run test:coverage
  fi
}

run_pack() {
  if [ "$PM" = "yarn" ]; then
    corepack yarn@4.12.0 pack --silent
  elif [ "$PM" = "pnpm" ]; then
    pnpm pack --silent
  else
    npm pack --silent
  fi
}

case "$MODE" in
  test)
    install_and_lock
    run_lint_type_test
    ;;
  pack)
    install_and_lock
    if [ "$PM" = "yarn" ]; then
      corepack yarn@4.12.0 run build
    elif [ "$PM" = "pnpm" ]; then
      pnpm run build
    else
      npm run build
    fi
    run_pack
    ;;
  *)
    echo "Unknown mode: $MODE" >&2
    exit 2
    ;;
esac
