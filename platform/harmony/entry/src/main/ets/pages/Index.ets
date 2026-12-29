import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import picker from '@ohos.file.picker';
import { vibrator } from '@kit.SensorServiceKit';
import { BusinessError } from '@kit.BasicServicesKit';

class TouchBridge {
  host?: common.UIAbilityContext;
  website(updates: boolean): void {
    const url = updates ? 'https://github.com/ChenLaoshiYF/PomoPlay/releases/latest' : 'https://chenlaoshiyf.github.io/PomoPlay/';
    this.host?.startAbility({ action: 'ohos.want.action.viewData', uri: url }).catch((_e: BusinessError) => {});
  }
  private last: number = 0;
  pulse(level: number): void {
    this.feel(0, level);
  }
  feel(kind: number, level: number): void {
    if (kind < 0 || kind > 5 || level < 1 || level > 3) { return; }
    const lengths: number[] = [8, 12, 7, 16, 6, 5];
    const duration: number = lengths[Math.round(kind)] + (Math.round(level) - 1) * 3;
    const now: number = Date.now();
    if (now - this.last < 60) { return; }
    this.last = now;
    try {
      vibrator.startVibration({ type: 'time', duration: duration },
        { usage: 'touch' }).catch((_e: BusinessError) => {});
    } catch (_e) {}
  }
}
@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();
  private bridge: TouchBridge = new TouchBridge();
  aboutToAppear(): void {
    this.bridge.host = this.getUIContext().getHostContext() as common.UIAbilityContext;
  }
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
        .javaScriptProxy({ object: this.bridge, name: 'SoftideTouch', methodList: ['pulse', 'feel', 'website'], controller: this.controller })
    }.width('100%').height('100%').backgroundColor('#FAF9F5')
  }
}
