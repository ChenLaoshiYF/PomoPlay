# 番茄小憩 · PomoPlay

打开番茄钟，选一处风景，在雨声里捏一只麻薯小猫，或把咸鸭蛋的脆壳一片片剥开。做完一段专注，再去玩具箱挑一个小游戏。全程可以离线，无账号、广告或内购。

[下载 0.3.0](https://github.com/ChenLaoshiYF/PomoPlay/releases/tag/v0.3.0) · [看 22 秒有声演示](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay-Preview.mp4) · [验收记录](docs/验收记录.md) · [调研与设计](docs/调研与设计.md)

![番茄钟和玩具箱](docs/images/home.jpg)

## 下载与运行

| 平台 | 下载 | 使用说明 |
| --- | --- | --- |
| Windows x64 | [便携 EXE](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay.exe) | 双击启动，依赖 WebView2 Runtime。无发行者签名。 |
| 浏览器 | [离线 HTML](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay.html) | 下载后用近期版本的 Edge 或 Chrome 打开，无需服务器。 |
| Android | [测试版 APK](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay-Android.apk) | Android 8.0 起，需要较新的系统 WebView。使用测试签名，已在 Android 14 模拟器安装和操作。 |
| macOS | [双架构 ZIP](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay-macOS.zip) | 面向 macOS 12 及以上版本，含 Intel 与 Apple Silicon 两种架构和独立网页。未经 Mac 实机验证、Developer ID 签名和公证。系统拦截时可打开包里的网页。 |
| HarmonyOS | [Stage 工程](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay-HarmonyOS-Stage.zip) | 用 DevEco Studio 配置设备签名并构建。商用鸿蒙手机未实测。 |
| OpenHarmony | [未签名 HAP](https://github.com/ChenLaoshiYF/PomoPlay/releases/download/v0.3.0/PomoPlay-OpenHarmony-unsigned.hap) | 供开发测试，需要匹配的系统和本地签名。已用临时签名在独立虚拟机运行。 |

## 第一次怎么玩

1. **开始专注。** 默认专注 25 分钟、短休 5 分钟、长休 15 分钟。点时间可以修改。每四次专注后长休。切换玩具时计时继续，点小钟可暂停。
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

偏好、作品、搭配和照片都保存在本机。不同应用和浏览器各有存储空间。清理数据、移动 HTML 或切换浏览器可能导致存档不可见。应用挂起后按实际时间校准计时，系统休眠期间无法保证播放和响铃。

工坊需要 WebAssembly。推荐开启 WebGL，无法使用时程序尝试较低分辨率的软件渲染。按压、黏性与开裂为交互近似。压力取决于设备输入，普通屏幕无法对手指施加反作用力。振动和声道表现因设备而异。

## 从源码构建

使用近期 Node.js 和 npm。仓库包含预编译的 `assets/material.wasm`。在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm test
```

产物是 `dist/index.html`。修改 `engine/` 中的 Rust 内核后，用装有 `wasm32-unknown-unknown` 标准库的 Rust 执行 `npm run kernel`，再构建页面。

| 原生外壳 | 命令和依赖 |
| --- | --- |
| Windows | 在 PowerShell 运行 `./tools/windows.ps1 -SelfTest $true`，使用 .NET Framework x64、WebView2 SDK 和运行时。SDK 缺失时从 NuGet 下载。 |
| Android | `python tools/android.py`，需要 JDK、ANDROID_HOME、平台 34、Build Tools 35.0.0。默认在仓库上一级生成测试密钥，不能用作生产签名。 |
| macOS | `python tools/macos.py`，需要 Clang 与 ld64.lld，可用 POMO_LLVM 指定工具目录。 |
| HarmonyOS | `python tools/harmony.py --project-only` 生成 Stage 工程。去掉参数另编译 OpenHarmony HAP，需要 OHOS_BASE_SDK_HOME、26.0.0 SDK 和 hvigor。 |

浏览器测试使用 Python、Playwright 和 Pillow。安装对应浏览器，或将环境变量 `POMO_ENGINE` 设为 `edge` 复用系统 Edge。运行 `python tests/environment.py`、`python tests/regression.py` 和 `python tests/desk.py edge`。更多检查见 [验收记录](docs/验收记录.md)。页面上的调试接口通过 `#lab` 启用。

## 开源许可

项目按 [MIT](LICENSE) 开源。详见 [素材说明](assets/README.md) 和 [第三方声明](THIRD_PARTY_NOTICES.txt)。风景和拟音为本项目制作，包含生成式工具辅助制作的素材。项目没有配乐。
