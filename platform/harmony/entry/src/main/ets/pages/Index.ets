import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import picker from '@ohos.file.picker';
import { BusinessError } from '@kit.BasicServicesKit';

import { FoldEndpoint } from './FoldEndpoint';
import { TouchBridge } from './Bridge';
@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();
  private bridge: TouchBridge = new TouchBridge(this.controller);
  private fold: FoldEndpoint = new FoldEndpoint(this.controller);
  aboutToAppear(): void {
    this.bridge.host = this.getUIContext().getHostContext() as common.UIAbilityContext;
  }
  onPageShow(): void {
    if (this.bridge.host) { this.fold.enable(this.bridge.host); }
  }
  onPageHide(): void {
    this.fold.disable();
    this.bridge.camera(0);
    try { this.controller.runJavaScript('window.PomoSuspend?.()').catch((_e: BusinessError) => {}); } catch (_) {}
  }
  aboutToDisappear(): void { this.fold.disable(); }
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
        .onPageEnd(() => { this.fold.attach(); })
        .onAreaChange((_old: Area, area: Area) => {
          const ui = this.getUIContext();
          this.fold.area(ui.vp2px(Number(area.width)), ui.vp2px(Number(area.height)),
            ui.vp2px(Number(area.globalPosition.x || 0)), ui.vp2px(Number(area.globalPosition.y || 0)));
        })
        .onLoadIntercept((event) => {
          if (!event || !event.data.isMainFrame()) { return false; }
          const url = event.data.getRequestUrl();
          return !((url.startsWith('resource:') || url.startsWith('file:')) && url.endsWith('/index.html'));
        })
        .onPermissionRequest((event) => {
          if (event) { this.bridge.video(event.request); }
        })
        .onShowFileSelector((event) => {
          if (!event) { return false; }
          const result = event.result;
          const accepts = event.fileSelector.getAcceptType().join(',');
          const opts: picker.DocumentSelectOptions = {
            maxSelectNumber: 1, fileSuffixFilters: accepts.includes('image/') ? ['.jpg', '.jpeg', '.png', '.webp', '.avif'] : ['.ics', '.json']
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
        .javaScriptProxy({ object: this.bridge, name: 'SoftideTouch', methodList: ['pulse', 'feel', 'website', 'guide', 'camera', 'document'], controller: this.controller })
    }.width('100%').height('100%').backgroundColor('#FAF9F5')
  }
}
