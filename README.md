# Study Earth 🌍

我的个人地理知识学习仓库，记录从零开始系统学习地球科学、自然地理、人文地理与区域地理的全过程。每次提交都会自动同步到 GitHub 保存版本。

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
