#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [ -z "$(git status --porcelain)" ]; then
  echo "当前没有需要保存的新改动。"
  exit 0
fi

if [ $# -gt 0 ]; then
  msg="$*"
else
  msg="学习笔记更新 $(date '+%Y-%m-%d %H:%M')"
fi

git add -A
git commit -m "$msg"
