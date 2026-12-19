<p align="center">
  <img src="./assets/icon.png" width="112" alt="CrateDrop Radio Icon" />
</p>

# CrateDrop Desktop (CD-02)

> 基于 [CrateDrop](https://www.cratedrop.app) 唱片数据与 YouTube 音源的极简桌面听歌挖宝客户端（Electron / Windows）。

受 **Braun（博朗）** 与 **Teenage Engineering** 工业美学启发，采用哑光暖米白（`#F2EFE9`）、深炭黑（`#1E1E1D`）、1px 暖灰细线（`#D6D2C8`）与唯一强调色信号红（`#D9381E`）构建克制专注的听觉仪器体验——面向爵士乐与冷门黑胶探索。

---

## 核心特性

- **极简双态主屏**
  - **淘碟工作台**：左栏 1:1 细框容器支持在「唱片封面」与「实时实验室示波器」之间一键切换；右栏聚焦歌名、副信息与同步滚动歌词（角落可轻切原碟 Discogs 档案/曲目表）；底栏全宽工业风精细刻度进度条、拟物竖向刻度音量推子，以及全屏唯一立体机械元素——宽幅信号红 `DIG` 按键。
  - **桌面沉浸态**：隐藏顶栏与底栏，仅留哑光米白留白、左栏封面（或示波器）+ 曲名/艺人，以及右栏同步滚动歌词与纤细实时示波器基线。
- **60fps 实验室实时音频示波器**
  - 利用 Electron Windows WASAPI Loopback 音频回环接入 Web Audio `AnalyserNode`，真实随播放频率与响度实时跳动，支持 `OSC`（时域双迹波形 + 过零锁相）、`FFT`（44 段频谱刻度与峰值保持）、`XY`（李萨如相位图）三种视图。
- **逐行同步歌词**
  - 接入公开免费的 [LRCLIB](https://lrclib.net) 接口，自动匹配 LRC 同步滚动歌词（支持点击歌词行跳转进度）；无词纯器乐唱片优雅提示。
- **00 // 全功能目录索引**
  - **探索模式**：随机风格（支持从 Discogs 630+ 风格池中抽定风格锁定连挖，或全盲盒每次 `DIG` 切换）、自定义筛选（流派、细分风格、年代区间、国家/地区、冷门度播放量阈值 `<5K`、载体格式、厂牌与关键词）。
  - **当前唱片延伸**：顺藤摸瓜（Dig Deeper：基于 Discogs 元数据按同艺人/制作人/厂牌/相似风格深挖）、漫游电台（Crate Radio：并发拉取 10 首渐进漂移队列自动连播）、本地曲目笔记（附播放时间戳）。
  - **CrateDrop 发现馆**：今日一碟（Today's Dig）、历史上的今天（On This Day）、本周唱片箱（Weekly Crate）、52 周环球唱片之旅（Dig Journey + 本地打卡）、飙升榜（Rising）、月度采样挑战（Sample Flip）、以及风格图谱 / 年代世界地图 / 独立厂牌浏览。
  - **个人唱片箱、自动连播与双账户管理**：本地 JSON 持久化收藏、历史与笔记；支持全局播完自动连播与每天首次启动弹出「今日一碟」晨间盲盒；在偏好设置中统一管理 YouTube Premium 与 CrateDrop 双账户独立登录/退出，内置合法 HTTPS Referer 注入防止触发 Error 153。

---

## 快捷键

| 按键 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `D` | 按下 `DIG` 抽取下一张唱片 |
| `O` | 切换左栏「封面 / 实时示波器」 |
| `F` | 进入 / 退出沉浸模式 |
| `M` | 打开 / 关闭 `00 // 全功能目录` |
| `Esc` | 关闭目录或退出沉浸模式 |

---

## 开发与打包

需要 **Node.js 20+**（推荐 Node 22/24）。

```bash
# 安装依赖
npm install

# 启动桌面端
npm start

# 运行单元测试
npm test

# 打包 Windows 免安装绿色目录 (dist/win-unpacked/CrateDrop.exe)
npm run build

# 打包 Windows 单文件便携版
npm run build:portable
```

---

## 目录结构

```text
├── src/
│   ├── main/
│   │   ├── main.js          # Electron 主进程（无边框窗口、本地宿主、Referer 注入、Loopback 音频、持久化）
│   │   ├── preload.js       # ContextBridge IPC 暴露
│   │   └── crateService.js  # CrateDrop REST / 页面解析与 LRCLIB 歌词服务
│   └── renderer/
│       ├── index.html       # 主屏与全屏目录骨架
│       ├── styles.css       # Braun / Teenage Engineering 哑光工业风样式
│       ├── app.js           # 状态机、YouTube IFrame 控制器与刻度进度/音量条
│       ├── oscilloscope.js  # 60fps 实验室示波器引擎 (OSC / FFT / XY)
│       ├── lyrics.js        # LRC 同步歌词解析与滚动匹配
│       ├── menuViews.js     # 00 // 全功能目录及全部二级子页
│       └── catalog.js       # 52 周路线、风格中英映射、国家与厂牌基座
└── test/
    └── crateService.test.js # 解析器与 LRC 单元测试
```

---

## 致谢与声明

- 唱片元数据与随机发现由 [CrateDrop](https://www.cratedrop.app) 与 [Discogs](https://www.discogs.com) 提供，音源由 YouTube 嵌入播放器提供，歌词由 [LRCLIB](https://lrclib.net) 提供。
- 本项目为非官方第三方开源桌面客户端，遵循 [MIT License](./LICENSE)。
