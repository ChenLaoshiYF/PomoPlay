# 番茄小憩 · PomoPlay

[打开网页版](https://chenlaoshiyf.github.io/PomoPlay/play/) · [下载 0.7.1](https://github.com/ChenLaoshiYF/PomoPlay/releases/tag/v0.7.1) · [官网与互动演示](https://chenlaoshiyf.github.io/PomoPlay/) · [52 秒有声演示](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay-Preview.mp4) · [玩法图解](https://chenlaoshiyf.github.io/PomoPlay/guide/) · [使用说明](docs/0.7.1.md) · [测试记录](docs/0.7-验收.md) · [交互研究](docs/0.7-交互研究.md)

开发人员　小陈同学和小余同学

找不到按钮时，从右上角「偏好设置 → 玩法与按钮」进去，或在主界面按 `?`。搜「换鞋」「三层」「短休」都可以。从说明底部直接去对应功能。文字说明可以离线用，图解在官网打开。

从四象限里挑一件事，点它旁边的三角形。番茄钟开始走，任务留在手边。突然想到明天要带伞，按 `J` 记一句，回去接着做。休息时换一场雨，听咸鸭蛋的壳在指下裂开。

![桌面版实际界面，四象限计划与三维番茄钟并排显示](site/media/today.webp)

| [选皮肤](https://chenlaoshiyf.github.io/PomoPlay/play/?open=skin) | [试折叠桌钟](https://chenlaoshiyf.github.io/PomoPlay/play/?open=desk) | [进玩具箱](https://chenlaoshiyf.github.io/PomoPlay/play/?open=toys) |
| --- | --- | --- |
| ![限定皮肤](site/media/wardrobe.webp) | ![折痕两侧共享同一个三维视点](site/media/fold.webp) | ![手指拉伸麻薯小猫](site/media/cat.webp) |

- **想给今天换个样子**，在「偏好设置 → 外观与皮肤」选 8 套常驻或 10 套限定。按住预览，松手后点「用这套」保存。「我的 → 换装」还能给小茄换头饰和鞋。
- **想换一种计时**，点钟面边的摆件按钮，试试雪线缆车、林间小火车、鲸鱼浅湾和流金沙漏。时长、任务与进度都跟着走。
- **想先做再整理**，用[随手记](https://chenlaoshiyf.github.io/PomoPlay/play/?open=jot)把灵感放进收件箱，稍后拖到日历，或从[今日计划](https://chenlaoshiyf.github.io/PomoPlay/play/?open=plan)排进空档。
- **想留份记录**，到「我的」看心情月历、目标与习惯、统计复盘。能导出日历、表格、图片和本机备份。无账号、广告或内购。

| 今天的时间线 | 温室里的小茄 | 手记与心情月历 |
| --- | --- | --- |
| ![日程和重叠时段](site/media/agenda.webp) | ![小院](site/media/room.webp) | ![心情月历](site/media/mood.webp) |

## 下载与运行

| 平台 | 下载 | 使用说明 |
| --- | --- | --- |
| 在线与安装到主屏幕 | [打开应用](https://chenlaoshiyf.github.io/PomoPlay/play/) | 先打开计时和计划，再分批加载素材。「偏好设置」可暂停或继续下载。等提示「已缓存全部」后再断网。 |
| Windows x64 | [便携 EXE](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay.exe) | 双击启动，依赖 WebView2 Runtime。无发行者签名。 |
| 浏览器 | [离线 HTML](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay.html) | 下载后用近期版本的 Edge 或 Chrome 打开，无需服务器。 |
| Android | [测试版 APK](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay-Android.apk) | Android 8.0 起，需要较新的系统 WebView。使用测试签名，已在 Android 14 模拟器安装和操作。 |
| macOS | [双架构 ZIP](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay-macOS.zip) | 面向 macOS 12 及以上版本，含 Intel 与 Apple Silicon 两种架构和独立网页。未经 Mac 实机验证、Developer ID 签名和公证。系统拦截时可打开包里的网页。 |
| HarmonyOS | [Stage 工程](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay-HarmonyOS-Stage.zip) | 用 DevEco Studio 配置设备签名并构建。商用鸿蒙手机未实测。 |
| OpenHarmony | [未签名 HAP](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.7.1/PomoPlay-OpenHarmony-unsigned.hap) | 供开发测试，需要匹配的系统和本地签名。本版本未经真机测试。 |

## 试试手感

打开同一种玩具，试试轻点、长按、拖动和突然松手。普通触屏可以用按住的时长控制力度。设备提供接触宽高或笔压时，指腹和笔尖会留下不同形状的凹痕。几个指头挤到一起时，重叠的区域会分摊压力。

| 试试这个动作 | 观察手下的变化 |
| --- | --- |
| 在「麻薯小猫」脸上按住画小圈，再用两指拉开 | 两个指印分别跟随触点，表情贴着表皮一起拉伸。换「慢弹吐司」后指印停留更久，换「摇摇布丁」则会晃过原位。 |
| 在工坊轻敲「咔嚓咸鸭蛋」，接着在裂口旁按住 | 细缝沿受力区扩展，壳片落下后逐渐停稳。换「金箔蜂蜜胶」往外拉，薄处透出木纹，细丝拉断后收回。 |
| 缓慢压下「液压粉碎机」，中途抬手 | 印刷罐身逐段起褶，压板升回后仍然留有折痕。切动力沙时，沙片会顺着刀口倾倒、挤在一起。 |
| 沿着彩虹泡泡板划过，再换气泡纸 | 硅胶从一侧翻到另一侧，塑料气泡泄气后留下褶皱。接触、滑动、破裂和松手分别发声。 |
| 摇一摇水晶球，然后点池水或划过雨窗 | 球内雪片随水流打转，窗光留在房间一侧。池面波纹使水底变形，游鱼受惊散开，雨滴相遇会并成大滴。 |

![程序内的按压、拉伸、碎裂与切片](docs/images/materials.jpg)

### 从手作到机械

- **旋转陶坊**里把瓶颈收细，看瓶肩如何鼓起。切到青花款，纹样会跟着瓶身走。
- **沙画转盘**上按住一处等它转起来，再慢慢向外移动。抬手后转盘靠惯性滑一小段，沟边留着挤起来的沙。
- **顺滑拉链**上捏住拉片，拉到一半反向。两排齿从滑块两端依次咬合或分离，松手时拉片还会轻摆。
- **牛顿摆**里拖动从左数第二颗球，同时拉起两颗。松手后观察另一端，再换木纹款比较撞击声音与停摆时间。
- **洗地毯**时快速刷过一条对角线。海绵带着孔洞移动，湿痕和泡沫留在原处，过一会儿才散掉。

![程序内的拉坯、拉链、流沙、海绵、木盘、绳结和弹球](docs/images/workshop.jpg)

## 第一次怎么玩

1. **开始专注。** 默认专注 25 分钟、短休 5 分钟、长休 15 分钟。点时间可以修改。默认每完成四次专注后长休，可改轮数和是否自动休息。切换玩具时计时继续，用小钟旁的播放或暂停键控制。
2. **听雨。** 点右上角「风景与声音」的落日图标，选「听雨竹庐」，点播放。进入「白噪音」，把白噪音调至 20% 左右，再按自己的喜好调雨声和山溪。首页「聆听」也能直接播放。首次打开环境声默认暂停。
3. **捏一捏。** 进入「捏泥工坊」，轻敲「咔嚓咸鸭蛋」听裂响，长按让流心溢出。换「金箔蜂蜜胶」试试拉伸、滴色和撒料。按住时环境声会自动降低，松手后恢复。可在「音效」试听或单独调节五组声音。
4. **保存搭配。** 在「搭配」中选用 8 套预设，或保存自己的组合，最多 30 套。展开「在另一台设备上用这套搭配」，点「复制当前」，将搭配码粘到另一端并点「应用搭配码」。它只带声音、音量和背景设置，照片和自定义名称都留在原设备。

| 换一处风景 | 叠加环境声 |
| --- | --- |
| ![选择风景](docs/images/views.jpg) | ![三声部混音](docs/images/sound.jpg) |

- **风景**有晨雾雪山、听雨竹庐、海岸落日、星河露营、雪夜木屋、山野花田，另有 6 种纯色和本机照片。可调明暗、虚化、动态天气、自动换景及环境声联动。
- **声音**有白、粉红、棕、蓝噪音，风扇、气流，雨、海浪、山溪、林风、鸟鸣、虫鸣、柴火、夜车、键盘和倒茶。16 路都能独立调节。可跟随番茄钟或选 1 至 120 分钟的定时档位，临近结束渐弱。
- **玩具箱**收录 60 项活动，每项 3 个选项，部分改变图案、材料或难度。可搜索、收藏、随机选。试试液压粉碎、切动力沙、洗地毯、雾窗涂鸦、摇摇水晶球、磁流体和叠石平衡。
- **捏泥工坊**有 28 款配方、17 种手法。调黏度、拉丝、回弹和流心，在变形后的泥上最多裹三层壳。可撤销最近 14 步。保存的作品在「配方 → 作品」中打开。手机上左右划动工具栏可换手法。
- **键盘**用空格控制计时，R 重玩，F 切换沉浸视图，Esc 返回。在番茄钟页按 F 可只看风景。

![长按咸鸭蛋，脆壳破裂后露出流心](docs/images/studio.jpg)

## 存储和使用边界

在「我的 → 偏好与备份」导出明文 JSON，换设备时读取文件、核对内容并确认替换。记录可能含手记照片，请自己保存好。工坊作品和自选背景图片不随备份转移。

偏好、作品、搭配和照片都保存在本机。不同应用和浏览器各有存储空间。清理数据、移动 HTML 或切换浏览器可能导致存档不可见。应用挂起后按实际时间校准计时，系统休眠期间无法保证播放和响铃。

工坊需要 WebAssembly。推荐开启 WebGL，无法使用时程序尝试较低分辨率的软件渲染。按压、黏性与开裂为交互近似。压力取决于设备输入，普通屏幕无法对手指施加反作用力。振动和声道表现因设备而异。

双眼跟随默认关闭。在折叠桌钟里主动开启、同意相机授权后，程序在本地估计眼睛的位置和距离，用于改变观察视点。它无法判断你正在看哪一行字。切到后台或离开桌钟会停止取景。也可以直接拖动画面或手动调折痕、开合角度和高度。

## 从源码构建

使用近期 Node.js 和 npm。仓库包含预编译的 `assets/material.wasm` 和 `assets/eyes.wasm`。在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm test
```

离线单文件是 `dist/index.html`。另外运行 `npm run site` 可构建官网及 `dist/site/play/`，用 HTTP 在本机预览，发布时以 `dist/site` 为站点根目录。离线安装需要 localhost 或 HTTPS。当前主分支的网页首份 HTML 约 1.87 MB，另有约 10.7 MB 的静态素材。省流量模式下默认按需加载。升级时复用已有素材，并等旧窗口全部关闭后再切换。单文件 HTML 与各原生包继续内嵌全部素材。官网截图来自 `python tests/showcase.py publish`，更新截图需要 Playwright、Edge、Pillow 和 ffmpeg。`python tests/tour.py --publish` 用同一套示例日程渲染演示，并更新网站用的压缩版视频。

重编材料内核使用 `npm run kernel`。重编视点估计内核用 `python tools/vision.py`，可追加已下载的 YuNet ONNX 路径，脚本会核对固定版本的 SHA-256。二者需要 Rust 和 `wasm32-unknown-unknown` 标准库，完成后重新构建页面。

| 原生外壳 | 命令和依赖 |
| --- | --- |
| Windows | 在 PowerShell 运行 `./tools/windows.ps1 -SelfTest $true`，使用 .NET Framework x64、WebView2 SDK 和运行时。SDK 缺失时从 NuGet 下载。 |
| Android | `python tools/android.py`，需要 JDK、ANDROID_HOME、平台 34、Build Tools 35.0.0。默认在仓库上一级生成测试密钥，不能用作生产签名。 |
| macOS | `python tools/macos.py`，需要 Clang 与 ld64.lld，可用 POMO_LLVM 指定工具目录。 |
| HarmonyOS | `python tools/harmony.py --project-only` 生成 Stage 工程。去掉参数另编译 OpenHarmony HAP，需要 OHOS_BASE_SDK_HOME、26.0.0 SDK 和 hvigor。 |

浏览器测试使用 Python、Playwright 和 Pillow。安装对应浏览器，或将环境变量 `POMO_ENGINE` 设为 `edge` 复用系统 Edge。运行 `python tests/environment.py`、`python tests/regression.py` 和 `python tests/desk.py edge`。另可用 `python tests/tracking.py` 查看移动指印误差和沉浸视图背景拼接。`tests/lens.py`、`tests/cleaning.py`、`tests/fastener.py` 和 `tests/draws.py` 分别检查菜单切换、刷洗、拉链和工坊绘制。按钮与皮肤复查用 `python tests/controls.py`、`python tests/contrast.py` 和 `python tests/festival.py`。原生包全部生成后运行 `python tests/packages.py` 比对资源。详见 [本版测试记录](docs/0.7-验收.md) 与 [早期测试记录](docs/验收记录.md)。页面上的调试接口通过 `#lab` 启用。

## 开源许可

项目按 [MIT](LICENSE) 开源。详见 [素材说明](assets/README.md) 和 [第三方声明](THIRD_PARTY_NOTICES.txt)。风景和拟音为本项目制作，包含生成式工具辅助制作的素材。项目没有配乐。
