# 紫微斗数排盘

> 一个给 WorkBuddy 用的 Skill：输入生日，先出一张 4×4 命盘，再给你 16 项可选维度；你点哪几项，就用大白话讲哪几项，每句话都带出处、定档或推演标注。

排盘是确定性算法，可复现、可验证。解读不冒充权威——原话带出处和定档，推演的部分明确标成推演。

## 它能干什么

- **排盘**：公历生日 + 时辰 + 性别 → 4×4 十二宫盘面（命宫高亮、身宫标注），中间是出生信息、四化、三方四正。基于 `iztro`（天文历法计算，不是模型猜测）。
- **点选解读**：盘面下方给 16 项菜单（性格、财富、事业、婚姻、子女、父母、兄弟、朋友、健康、田宅、精神、阶段、总览、四化、格局、贵人）。在 WorkBuddy 里是多选卡片，点一下就行；不选就给总览。
- **大白话**：每项「一句话结论 → 分点人话 → 依据」；术语首次出现必须带白话解释。
- **检索倪师原话**：从倪海厦《天纪》17 集逐帧笔记里检索相关说法，每条带出处和定档（确定 / 可能 / 无法确定）。
- **边界声明**：每次输出都带六亲局限说明和"仅供参考"提示，不做宿命论断言。

## 效果示例

**第一步：排盘表（4×4，命宫高亮）**

```
┌──────────┬──────────┬──────────┬──────────┐
│ 田宅 癸巳 │ 官禄 甲午 │ 仆役 乙未 │ 迁移 丙申 │
│ 太阴(陷)  │ 贪狼(旺)  │ 天同 巨门 │ 武曲 天相 │
├──────────┼──────────┴──────────┼──────────┤
│ 福德 壬辰 │  1991-03-10 晚子时·男 │ 疾厄 丁酉 │
│ 廉贞 天府 │  农历辛未年正月廿四   │ 太阳 天梁 │
├──────────┤  木三局 命主禄存     ├──────────┤
│ 父母 辛卯 │  辛年四化：巨门禄…   │ 财帛 戊戌 │
│ 无主星   │                      │ 七杀(庙)  │
├──────────┼──────────┬──────────┼──────────┤
│ 命宫·身宫 │ 兄弟 辛丑 │ 夫妻 庚子 │ 子女 己亥 │
│ 破军(得)  │ 无主星   │ 紫微(平) │ 天机(平) │
└──────────┴──────────┴──────────┴──────────┘
```

（WorkBuddy 里直接渲染成卡片网格；其他 Agent 输出 HTML 文件或文本表格。）

**第二步：一句总纲 + 16 项菜单**

```
一句话：自己跟自己较劲的人，靠决断和开口吃饭；钱能挣，但坑在合同和细节；往外走比窝着顺。

想看哪块？可多选
01 性格与底色  02 财富  03 事业  04 婚姻感情
05 子女与晚辈  06 父母与长辈  07 兄弟与同辈  08 朋友与合作
09 健康与状态  10 家庭与不动产  11 内在与精神  12 阶段运势
13 全盘总览  14 四化专讲  15 格局组合  16 贵人与助力
```

**第三步：点选后（示例：02 财富）**

```
【02 财富】
一句话：能挣，进出快，最大的坑在合同、数字、手续细节。
- 怎么赚：财帛宫七杀庙旺 → 靠决断、执行、敢拿主意来钱。｜体系推演
- 守不守得住：文昌化忌落陷在财帛 + 擎羊铃星同宫 → 易因文书、账目、条款出问题。｜体系推演
- 提醒：大额决定慢一拍，合同找人复核。｜体系推演
依据：财帛戊戌（七杀庙、文昌陷·忌、擎羊庙、铃星庙、右弼）｜算法输出
原话对照：《天纪》P03 块9-说法9（定档：确定）「看命宫的时候 一定兼看这三个宫」
```

## 一句话说清数据可靠性

| 资产 | 是什么 | 可靠吗 |
|---|---|---|
| 排盘引擎 | `iztro` 确定性算法 | 可跑测试验证，可靠 |
| 倪师笔记 | 《天纪》17 集逐帧整理，26337 条说法，带定档 | 唯一能代表倪师的来源，但只覆盖课堂内容 |
| 解读数据集 | 877 万段批量生成文本 | **不是倪师亲笔、不是人工校验、不是依据** |

命理领域没有 ground truth。这个 Skill 的目标不是"精准"，是**诚实可追溯**。

## 安装

### WorkBuddy 一键安装（复制即跑）

**Windows — PowerShell**

```powershell
irm https://raw.githubusercontent.com/heartbreaker5970-dotcom/ziwei-paipan/main/install.ps1 | iex
```

**macOS / Linux — bash**

```bash
curl -fsSL https://raw.githubusercontent.com/heartbreaker5970-dotcom/ziwei-paipan/main/install.sh | bash
```

脚本会：克隆仓库到 `~/.workbuddy/skills/ziwei-paipan` → 安装依赖 → 跑一次排盘验证。装完**重启 WorkBuddy 对话**，技能列表里出现「紫微斗数排盘」。

### 其他 Agent（Claude Code / Cursor / Codex 等）

Skill 本体（SKILL.md + 四个 Node 脚本）是通用的，不依赖 WorkBuddy 内部接口。**唯一差别是安装目录**：一键脚本默认装到 WorkBuddy 的 `~/.workbuddy/skills/`，别的 Agent 需要换到它自己的技能目录。

环境变量或参数指定目标目录即可：

```bash
# macOS / Linux：--target 指向目标 Agent 的技能目录
curl -fsSL https://raw.githubusercontent.com/heartbreaker5970-dotcom/ziwei-paipan/main/install.sh \
  | bash -s -- --target ~/.claude/skills/ziwei-paipan
```

```powershell
# Windows：先设环境变量，再跑同一条安装命令
$env:ZIWEI_SKILL_TARGET = "$env:USERPROFILE\.claude\skills\ziwei-paipan"
irm https://raw.githubusercontent.com/heartbreaker5970-dotcom/ziwei-paipan/main/install.ps1 | iex
```

常见 Agent 的技能目录（把上面命令里的路径换成对应值）：

| Agent | 技能目录 |
|---|---|
| WorkBuddy（默认） | `~/.workbuddy/skills/ziwei-paipan` |
| Claude Code | `~/.claude/skills/ziwei-paipan` |
| Cursor | `~/.cursor/skills/ziwei-paipan` |
| Codex | `~/.codex/skills/ziwei-paipan` |

兼容性说明：SKILL.md 的 frontmatter 含 `display_name`、`agent_created` 等 WorkBuddy 字段，其他 Agent 通常忽略这些字段，不影响加载；脚本是纯 Node.js，只需 Node.js 18+ 和 git。装完重启对应 Agent 对话。交互卡片能力取决于所在 Agent，不支持时自动退回文本编号菜单。

### 手动安装

```bash
git clone https://github.com/heartbreaker5970-dotcom/ziwei-paipan.git ~/.workbuddy/skills/ziwei-paipan
cd ~/.workbuddy/skills/ziwei-paipan
npm install
```

Windows 用户把路径换成 `%USERPROFILE%\.workbuddy\skills\ziwei-paipan`。

### 下载 zip

从 [Releases](https://github.com/heartbreaker5970-dotcom/ziwei-paipan/releases) 下载 zip，解压到目标技能目录，然后进目录跑 `npm install`。

## 使用

在 WorkBuddy 里直接说：

- 「帮我排盘，1990 年 1 月 1 日早子时，男」
- 「紫微斗数排盘，1985-06-15 午时 女」
- 「用倪师视角解读这个命盘」

Skill 会自动触发：先出 4×4 命盘 → 一句总纲 → 16 项多选卡片 → 你点完出解读。

也可以直接跑脚本：

```bash
node scripts/paipan.mjs 1990-01-01 0 male --json
node scripts/paipan.mjs 1990-01-01 0 male --json | node scripts/render_chart.mjs --out chart.html
node scripts/paipan.mjs 1990-01-01 0 male --json | node scripts/render_chart.mjs --text
node scripts/search_notes.mjs "天府,命宫,化禄" --limit 8
```

时辰索引：`0`=早子(00–01)、`1`=丑(01–03)、`2`=寅(03–05)、`3`=卯(05–07)、`4`=辰(07–09)、`5`=巳(09–11)、`6`=午(11–13)、`7`=未(13–15)、`8`=申(15–17)、`9`=酉(17–19)、`10`=戌(19–21)、`11`=亥(21–23)、`12`=晚子(23–24)。

### 排盘口径

- 引擎：iztro 2.6.5；年界按正月初一；闰月 fixLeap 开启；晚子时按当日计（索引 12）；未做真太阳时校正。
- 与别的软件对不上时，先比「年干支、五行局、命宫」，再看是否晚子时、闰月、年界、四化表差异。

## 倪师笔记索引（首次检索自动构建）

仓库不内置索引文件。首次运行 `search_notes.mjs` 时，脚本会自动从 [倪师笔记最终版](https://renhuai123.github.io/nishi-ziwei-biji/zuizhong/) 的公开网页下载并构建索引，覆盖 17 集约 2.6 万条说法。

网络不稳定时分批构建，已完成的集自动跳过，中断后重跑不丢数据：

```bash
node scripts/build_index.mjs P01,P03,P05,P07,P09
node scripts/build_index.mjs P11,P13,P15,P17,P19
node scripts/build_index.mjs P21,P23,P25,P27,P29,P37,P48
```

索引生成在 `references/nishi-index.json`，已加入 `.gitignore`，不会污染仓库。

## 项目结构

```
ziwei-paipan/
├── SKILL.md                    # Skill 定义：触发条件、工作流、16 项维度、输出规范、硬约束
├── scripts/
│   ├── paipan.mjs              # 排盘（iztro），输出 JSON（含农历、时段）
│   ├── render_chart.mjs        # 盘面渲染：4×4 HTML / 内联片段 / 文本表格
│   ├── search_notes.mjs        # 笔记检索（关键词 + 定档加权）
│   └── build_index.mjs         # 索引构建/补全（分批、可续传）
├── references/                 # 检索索引运行时生成（gitignore）
├── install.sh                  # macOS / Linux 一键安装
├── install.ps1                 # Windows 一键安装
├── package.json
├── LICENSE                     # 代码 MIT
└── DATA-SOURCES.md             # 数据来源与许可说明
```

## 更新记录

- **v1.1.0**：新增 `render_chart.mjs`（4×4 命盘渲染）；工作流改为「盘面表 → 一句总纲 → 16 项点选菜单 → 分维度大白话解读」；新增术语翻译规则、禁止抛专业选项、不得伪装倪师本人等硬约束。
- **v1.0.0**：首版。排盘 + 倪师笔记检索 + 带出处定档解读。

## 数据来源与许可

代码 MIT。数据来自开源项目 [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu)：

- 排盘算法：MIT
- 倪师笔记：CC BY 4.0，注明出处可商用
- 倪师原话：仅限非商用

本 Skill 引用上述数据时保留出处和定档。详见 [DATA-SOURCES.md](./DATA-SOURCES.md)。

**免责声明**：紫微斗数属传统术数，本 Skill 输出仅供参考娱乐，不构成医疗、法律、投资、婚恋、职业等任何重大决策依据。

## 已知限制

- 倪师笔记是**课堂逐字整理**，不是按星曜索引的断语库。关键词检索命中率有限，检索不到时会明确说明并走体系推演。
- 笔记中的「指代」类（老师指黑板某处）脱离视频画面难以理解，已自动过滤。
- 时辰不确定会导致命宫偏移，请确认时辰后再排。
- 交互卡片取决于所在 Agent 能力；不支持时自动退回文本编号菜单。
- 国内网络访问 GitHub 可能不稳定，索引补全脚本支持分批续传。

## 致谢

- [iztro](https://github.com/iztro/iztro) — 紫微斗数排盘库
- [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu) — 排盘算法、倪师笔记与解读数据
- 倪海厦老师《天纪》— 体系来源
