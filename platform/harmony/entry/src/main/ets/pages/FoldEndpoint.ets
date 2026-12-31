import { display, window } from '@kit.ArkUI';
import { webview } from '@kit.ArkWeb';
import { common } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';

interface PostureInfo {
  axis: string;
  ratio: number;
  gap: number;
  state: string;
  located: boolean;
}

// The public display APIs use physical pixels. Report an in-window ratio and
// let WebKit handle pixel density. An off-window crease must not trigger a desk.
export class FoldEndpoint {
  private controller: webview.WebviewController;
  private win?: window.Window;
  private width: number = 0;
  private height: number = 0;
  private left: number = 0;
  private top: number = 0;
  private degrees: number = -1;
  private isOn: boolean = false;
  private attached: boolean = false;
  private previous: string = '';

  constructor(controller: webview.WebviewController) {
    this.controller = controller;
  }

  private angleListener = (v: Array<number>): void => {
    // A tri-fold has two hinges. Do not guess which is being watched.
    const a: number = v.length === 1 ? v[0] : -1;
    if (a < 0 || a > 180 || !Number.isFinite(a) || Math.abs(this.degrees - a) < 0.3) {
      return;
    }
    this.degrees = a;
    this.sync();
  }
  private postureListener = (v: display.FoldStatus): void => {
    this.degrees = -1;
    this.sync();
  }
  private moveListener = (): void => { this.sync(); }

  enable(host: common.UIAbilityContext): void {
    if (canIUse('SystemCapability.Window.SessionManager')) {
      if (this.isOn) { return; }
      try { if (!display.isFoldable()) { return; } } catch (_) { return; }
      this.isOn = true;
      try { display.on('foldStatusChange', this.postureListener); } catch (_) {}
      try { display.on('foldAngleChange', this.angleListener); } catch (_) {}
      try {
        window.getLastWindow(host).then((w: window.Window) => {
          if (!this.isOn) { return; }
          this.win = w;
          try { w.on('windowSizeChange', this.moveListener); } catch (_) {}
          this.sync();
        }).catch((_err: BusinessError) => { this.sync(); });
      } catch (_) {}
    }
  }
  attach(): void {
    this.attached = true;
    this.previous = '';
    this.sync();
  }
  area(w: number, h: number, left: number, top: number): void {
    this.width = w;
    this.height = h;
    this.left = left;
    this.top = top;
    this.sync();
  }
  disable(): void {
    if (canIUse('SystemCapability.Window.SessionManager')) {
      if (!this.isOn) { return; }
      this.isOn = false;
      try { display.off('foldStatusChange', this.postureListener); } catch (_) {}
      try { display.off('foldAngleChange', this.angleListener); } catch (_) {}
      try { this.win?.off('windowSizeChange', this.moveListener); } catch (_) {}
      this.win = undefined;
      this.degrees = -1;
      this.previous = '';
    }
  }
  private sync(): void {
    if (canIUse('SystemCapability.Window.SessionManager')) {
      if (!this.attached || !this.isOn || this.width <= 0 || this.height <= 0) { return; }
      let status: string = 'unknown';
      try {
        const state = display.getFoldStatus();
        if (state === display.FoldStatus.FOLD_STATUS_HALF_FOLDED) { status = 'half'; }
        if (state === display.FoldStatus.FOLD_STATUS_EXPANDED || state === display.FoldStatus.FOLD_STATUS_FOLDED) { status = 'flat'; }
      } catch (_) {}
      let info: PostureInfo | null = { axis: this.width > this.height ? 'x' : 'y', ratio: 0.5, gap: 0, state: status, located: false };
      let angle = this.degrees;
      try {
        const regions = display.getCurrentFoldCreaseRegion().creaseRects;
        if (regions.length > 1) { info = null; angle = -1; }
        if (this.win && regions.length === 1) {
          const fold = regions[0];
          const rect = this.win.getWindowProperties().windowRect;
          const horizontal = fold.width > fold.height;
          const span = horizontal ? this.height : this.width;
          const gap = horizontal ? fold.height : fold.width;
          const x = fold.left - rect.left - this.left;
          const y = fold.top - rect.top - this.top;
          const split = ((horizontal ? y : x) + gap / 2) / span;
          if (split > 0.14 && split < 0.86 && x <= this.width && x + fold.width >= 0 && y <= this.height && y + fold.height >= 0) {
            info = { axis: horizontal ? 'y' : 'x', ratio: split, gap: gap / span, state: status, located: true };
          } else { info = null; angle = -1; }
        }
      } catch (_) {}
      const next = 'window.PomoLayout?.(' + JSON.stringify(info) + ');window.PomoHinge?.(' +
        (angle >= 0 ? String(angle) : 'null') + ')';
      if (next === this.previous) { return; }
      this.previous = next;
      try { this.controller.runJavaScript(next).catch((_err: BusinessError) => {}); } catch (_) {}
    }
  }
}
