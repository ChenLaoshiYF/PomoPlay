# 素材与许可

本目录随 PomoPlay 提供。项目贡献者在其拥有的权利范围内，按根目录 MIT 许可授权使用、修改和再分发原创素材。第三方组件由各自许可证约束，见 [第三方声明](../THIRD_PARTY_NOTICES.txt)。

| 文件 | 来源与用途 |
| --- | --- |
| views/*.webp | 为本项目使用 OpenAI 图像工具生成的六张背景。风景与桌面共用画面接缝，动态雨雪等效果由应用单独绘制。 |
| sounds/*.mp3 | 通过 OpenAI Sound 生成的环境拟音，经过截取、滤波、动态控制及压缩。载入后对通道首尾等功率交叉淡化。 |
| 根目录的 MP3 | 同一工作流制作的非音乐拟音素材。不同片段配合程序合成表现触感、碰撞、切割与清洗。时间位置和发声参数在 src/audio.js 与 src/foley.js。 |
| icon、launch、PomoPlay.icns | 源图在 src/logo.js，运行 python tools/icons.py 可生成多平台图标。 |
| thumbs.json、recipes.json | 本项目渲染得到的缩略图。构建后使用 tests/thumbs.py 与 tests/recipes.py 更新。 |
| villa/*.webp | 为小院单独用 OpenAI 图像工具制作的日景和夜景插画，转换为 WebP。番茄伙伴、头饰、鞋、植物、互动与动效由程序绘制。 |
| models/*.webp | 五件计时摆件在应用内的 WebGL 实际渲染。POMO_FIGURE_THUMBS=1 时运行 tests/travel.py 导出。 |
| eyes.wasm | 本地视点追踪，含 YuNet 2023mar 的 MIT 许可权重。推理源文件 engine/eyes.rs，构建入口 tools/vision.py。 |
| material.wasm | 由 engine/ 下的 Rust 源码构建。运行 npm run kernel 可重新生成。 |

不包含用户选入的照片、个人存档、在线音源、歌曲、录音授权文件或第三方商业游戏素材。
