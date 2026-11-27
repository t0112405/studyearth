# Study Earth 🌍

我的个人地理知识学习仓库，记录从零开始系统学习地球科学、自然地理、人文地理与区域地理的全过程。每次提交都会自动同步到 GitHub 保存版本。

## 🌐 在线交互式网页应用（StudyEarth · 地球探索者）

- **在线访问（GitHub Pages）**：https://t0112405.github.io/studyearth/ （支持电脑与手机浏览器，也可「添加到主屏幕」作为轻应用使用）
- **本地预览**：在仓库根目录运行 `python3 -m http.server 8765`，浏览器打开 `http://localhost:8765`
- **内置功能**：
  - 📖 **2D↔3D 交互式等高线实验室**（6 大地形部位实时剖面 + 路线 A/B 坡度对比 + 比例尺滑动器）
  - 🎮 **3 款地理学习小游戏**：地形雷达大挑战、看图识地貌 & 选旅行季、世界地图锚点定位赛
  - 🧪 **场景化旅行地理测试**（即时因果链解析 + 错题自动收录复盘）
  - 🗺️ **可勾选打卡的学习路线与 XP 等级系统**

## 📂 仓库结构

```text
studyearth/
├── README.md                  # 仓库说明与使用指南
├── LEARNING_PATH.md           # 初学者高效地理学习路径规划（含打卡表）
├── templates/
│   └── note-template.md       # 地理学习笔记模板（因果链 + 地图锚点）
├── notes/
│   ├── 01-earth-and-maps/     # 阶段一：地球骨架、经纬网与读图
│   ├── 02-physical-geography/ # 阶段二：自然地理（大气、气候、地貌、水文）
│   ├── 03-human-geography/    # 阶段三：人文地理（人口、城市、农业、工业）
│   └── 04-regional-geography/ # 阶段四：中国与世界区域地理实战
├── .githooks/
│   └── post-commit            # 每次 commit 后自动 push 到 GitHub
└── scripts/
    └── save.sh                # 一键提交并同步到 GitHub 的脚本
```

## 🚀 自动保存到 GitHub 的用法

本仓库已配置 Git Hook（`.githooks/post-commit`）：**只要产生新的 commit，就会自动推送到 GitHub 远程仓库**。

### 方式一：一键保存（推荐）
每次写完或修改笔记后，在终端运行：

```bash
./scripts/save.sh "完成经纬网与时区笔记"
```

如果不写说明文字，会自动使用当前日期时间作为版本说明：

```bash
./scripts/save.sh
```

### 方式二：标准 Git 提交
正常执行 `git add .` 和 `git commit -m "..."`，提交完成后会自动触发 `git push`。

> 如果在另一台电脑克隆本仓库，运行一次 `git config core.hooksPath .githooks` 即可重新启用自动推送。

## 🗺️ 下一步

打开 [LEARNING_PATH.md](./LEARNING_PATH.md)，从第一阶段的第一个主题开始学习！
