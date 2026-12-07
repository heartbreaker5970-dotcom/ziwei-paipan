#!/usr/bin/env bash
# 紫微斗数排盘 Skill 一键安装
# 默认装到 WorkBuddy 技能目录；--target 可指定其他 Agent 的技能目录
# 用法:
#   curl -fsSL https://raw.githubusercontent.com/heartbreaker5970-dotcom/ziwei-paipan/main/install.sh | bash
#   curl -fsSL .../install.sh | bash -s -- --target ~/.claude/skills/ziwei-paipan
set -e

REPO="https://github.com/heartbreaker5970-dotcom/ziwei-paipan.git"
SKILL_DIR="${HOME}/.workbuddy/skills/ziwei-paipan"

# 解析 --target / --target=PATH，未指定时用 WorkBuddy 默认目录
while [ "$#" -gt 0 ]; do
  case "$1" in
    --target)
      if [ -z "$2" ]; then echo "错误: --target 后面需要指定目录"; exit 1; fi
      SKILL_DIR="$2"; shift 2 ;;
    --target=*)
      SKILL_DIR="${1#*=}"; shift ;;
    *) shift ;;
  esac
done
# 允许 --target "~/.claude/skills/..." 这种带引号未展开的写法
SKILL_DIR="${SKILL_DIR/#\~/$HOME}"

AGENT_NAME="WorkBuddy"
case "$SKILL_DIR" in
  */.claude/*) AGENT_NAME="Claude Code" ;;
  */.cursor/*) AGENT_NAME="Cursor" ;;
  */.codex/*) AGENT_NAME="Codex" ;;
esac

echo "==> 紫微斗数排盘 Skill 安装"
echo "    目标 Agent: ${AGENT_NAME}"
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
echo "安装完成。重启 ${AGENT_NAME} 对话，技能列表里会出现「紫微斗数排盘」。"
echo "补全倪师笔记索引（可选）:"
echo "  cd ${SKILL_DIR} && node scripts/build_index.mjs P03,P05,P07"
