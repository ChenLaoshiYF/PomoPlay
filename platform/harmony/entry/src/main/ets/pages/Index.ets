import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import picker from '@ohos.file.picker';
import { vibrator } from '@kit.SensorServiceKit';
import { BusinessError } from '@kit.BasicServicesKit';

class TouchBridge {
  private last: number = 0;
  pulse(level: number): void {
    const now: number = Date.now();
    if (now - this.last < 60) { return; }
    this.last = now;
    try {
      vibrator.startVibration({ type: 'time', duration: Math.max(7, Math.min(19, 5 + level * 4)) },
        { usage: 'touch' }).catch((_e: BusinessError) => {});
    } catch (_e) {}
  }
}
@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();
  private bridge: TouchBridge = new TouchBridge();
  onBackPress(): boolean {
    this.controller.runJavaScript('window.PomoBack && window.PomoBack()').then((r: string) => {
      if (r !== 'true') {
        const host: common.UIAbilityContext = this.getUIContext().getHostContext() as common.UIAbilityContext;
        host.terminateSelf().catch((_e: BusinessError) => {});
      }
    }).catch((_e: BusinessError) => {});
    return true;
  }
  build() {
    Column() {
      Web({ src: $rawfile('index.html'), controller: this.controller })
        .width('100%').height('100%')
        .javaScriptAccess(true)
        .domStorageAccess(true)
        .zoomAccess(false)
        .onShowFileSelector((event) => {
          if (!event) { return false; }
          const result = event.result;
          const opts: picker.DocumentSelectOptions = {
            maxSelectNumber: 1, fileSuffixFilters: ['.jpg', '.jpeg', '.png', '.webp', '.avif']
          };
          try {
            const dialog = new picker.DocumentViewPicker();
            dialog.select(opts).then((items: string[]) => {
              result.handleFileList(items.slice(0, 1));
            }).catch((_err: BusinessError) => { result.handleFileList([]); });
          } catch (_err) { result.handleFileList([]); }
          return true;
        })
        .fileAccess(false)
        .javaScriptProxy({ object: this.bridge, name: 'SoftideTouch', methodList: ['pulse'], controller: this.controller })
    }.width('100%').height('100%').backgroundColor('#FAF9F5')
  }
}
