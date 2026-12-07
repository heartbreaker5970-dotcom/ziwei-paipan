#!/usr/bin/env bash
# 紫微斗数排盘 Skill 一键安装（macOS / Linux）
set -e

REPO="https://github.com/heartbreaker5970-dotcom/ziwei-paipan.git"
SKILL_DIR="${HOME}/.workbuddy/skills/ziwei-paipan"

echo "==> 紫微斗数排盘 Skill 安装"
echo "    目标目录: ${SKILL_DIR}"

if [ -d "${SKILL_DIR}" ]; then
  echo "    目录已存在，更新中..."
  if [ -d "${SKILL_DIR}/.git" ]; then
    git -C "${SKILL_DIR}" pull --ff-only
  else
    echo "    已存在非 git 目录，备份后重装"
    mv "${SKILL_DIR}" "${SKILL_DIR}.bak.$(date +%s)"
    git clone --depth 1 "${REPO}" "${SKILL_DIR}"
  fi
else
  mkdir -p "$(dirname "${SKILL_DIR}")"
  git clone --depth 1 "${REPO}" "${SKILL_DIR}"
fi

cd "${SKILL_DIR}"

if ! command -v node >/dev/null 2>&1; then
  echo "错误: 未找到 node，请先安装 Node.js 18+（https://nodejs.org）"
  exit 1
fi

echo "==> 安装依赖"
npm install --omit=dev

echo "==> 验证排盘"
node scripts/paipan.mjs 1990-01-01 0 male --json > /dev/null && echo "    排盘验证通过"

echo ""
echo "安装完成。重启 WorkBuddy 对话，技能列表里会出现「紫微斗数排盘」。"
echo "补全倪师笔记索引（可选）:"
echo "  cd ${SKILL_DIR} && node scripts/build_index.mjs P03,P05,P07"
