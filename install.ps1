# 紫微斗数排盘 Skill 一键安装（Windows PowerShell）
$ErrorActionPreference = "Stop"

$Repo = "https://github.com/heartbreaker5970-dotcom/ziwei-paipan.git"
$SkillDir = Join-Path $env:USERPROFILE ".workbuddy\skills\ziwei-paipan"

Write-Host "==> 紫微斗数排盘 Skill 安装"
Write-Host "    目标目录: $SkillDir"

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Host "错误: 未找到 git，请先安装 Git for Windows（https://git-scm.com）"
  exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "错误: 未找到 node，请先安装 Node.js 18+（https://nodejs.org）"
  exit 1
}

if (Test-Path $SkillDir) {
  Write-Host "    目录已存在，更新中..."
  if (Test-Path (Join-Path $SkillDir ".git")) {
    Push-Location $SkillDir
    git pull --ff-only
    Pop-Location
  } else {
    $backup = "$SkillDir.bak." + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    Rename-Item -Path $SkillDir -NewName $backup
    git clone --depth 1 $Repo $SkillDir
  }
} else {
  $parent = Split-Path $SkillDir -Parent
  if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
  git clone --depth 1 $Repo $SkillDir
}

Push-Location $SkillDir

Write-Host "==> 安装依赖"
npm install --omit=dev

Write-Host "==> 验证排盘"
node scripts/paipan.mjs 1990-01-01 0 male --json | Out-Null
Write-Host "    排盘验证通过"

Pop-Location

Write-Host ""
Write-Host "安装完成。重启 WorkBuddy 对话，技能列表里会出现「紫微斗数排盘」。"
Write-Host "补全倪师笔记索引（可选）:"
Write-Host "  cd `"$SkillDir`"; node scripts/build_index.mjs P03,P05,P07"
