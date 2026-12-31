import { common, abilityAccessCtrl } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { vibrator } from '@kit.SensorServiceKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { util } from '@kit.ArkTS';
import { fileIo as fs } from '@kit.CoreFileKit';
import picker from '@ohos.file.picker';

export class TouchBridge {
  host?: common.UIAbilityContext;
  private controller: webview.WebviewController;
  private token: number = 0;
  private approved: number = 0;
  private saving: boolean = false;
  private last: number = 0;

  constructor(controller: webview.WebviewController) {
    this.controller = controller;
  }
  private send(script: string): void {
    try { this.controller.runJavaScript(script).catch((_err: BusinessError) => {}); } catch (_) {}
  }
  website(updates: boolean): void {
    const url = updates ? 'https://github.com/ChenLaoshiYF/PomoPlay/releases/latest' : 'https://chenlaoshiyf.github.io/PomoPlay/';
    this.host?.startAbility({ action: 'ohos.want.action.viewData', uri: url }).catch((_e: BusinessError) => {});
  }
  guide(topic: number): void {
    if (!Number.isInteger(topic) || topic < 1 || topic > 18) { return; }
    const url = 'https://chenlaoshiyf.github.io/PomoPlay/guide/#' + topic.toString();
    this.host?.startAbility({ action: 'ohos.want.action.viewData', uri: url }).catch((_e: BusinessError) => {});
  }
  camera(id: number): void {
    this.token = id;
    this.approved = 0;
    if (id <= 0 || !Number.isInteger(id) || !this.host) { return; }
    try {
      const manager = abilityAccessCtrl.createAtManager();
      manager.requestPermissionsFromUser(this.host, ['ohos.permission.CAMERA']).then(result => {
        if (this.token !== id) { return; }
        const allow = result.authResults.length === 1 && result.authResults[0] === 0;
        this.approved = allow ? id : 0;
        this.send('window.PomoCamera?.(' + id + ',' + allow + ')');
      }).catch((_e: BusinessError) => { this.send('window.PomoCamera?.(' + id + ',false)'); });
    } catch (_) { this.send('window.PomoCamera?.(' + id + ',false)'); }
  }
  video(request: PermissionRequest): void {
    const origin = request.getOrigin();
    const resources = request.getAccessibleResource();
    if (this.token > 0 && this.token === this.approved && resources.length === 1 &&
        resources[0] === ProtectedResourceType.VIDEO_CAPTURE &&
        (origin.startsWith('resource:') || origin.startsWith('file:'))) {
      this.approved = 0;
      request.grant([ProtectedResourceType.VIDEO_CAPTURE]);
    } else { request.deny(); }
  }
  document(name: string, text: string): void {
    if (this.saving || !/^PomoPlay-[0-9]{4}-[0-9]{2}-[0-9]{2}(?:\.(?:json|ics)|-[0-9]{4}-[0-9]{2}-[0-9]{2}\.csv|-(?:day|week|month|year)\.png)$/.test(name) || text.length > 12000000) {
      this.send('window.PomoSaved?.(false)');
      return;
    }
    this.saving = true;
    this.writeSelected(name, text).then(ok => {
      this.saving = false;
      this.send('window.PomoSaved?.(' + ok + ')');
    }).catch((_err: BusinessError) => {
      this.saving = false;
      this.send('window.PomoSaved?.(false)');
    });
  }
  private async writeSelected(name: string, text: string): Promise<boolean> {
    try {
      const dialog = new picker.DocumentViewPicker();
      const options: picker.DocumentSaveOptions = { newFileNames: [name] };
      const files = await dialog.save(options);
      if (!files || files.length !== 1) { return false; }
      const bytes = name.endsWith('.png') ? new util.Base64Helper().decodeSync(text) : new util.TextEncoder().encodeInto(text);
      const file = await fs.open(files[0], fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC);
      try {
        let written: number = 0;
        while (written < bytes.byteLength) {
          const chunk = bytes.buffer.slice(bytes.byteOffset + written, bytes.byteOffset + bytes.byteLength);
          const length = await fs.write(file.fd, chunk);
          if (length <= 0) { return false; }
          written += length;
        }
        return true;
      } finally { await fs.close(file); }
    } catch (_) { return false; }
  }
  pulse(level: number): void { this.feel(0, level); }
  feel(kind: number, level: number): void {
    if (kind < 0 || kind > 5 || level < 1 || level > 3) { return; }
    const lengths: number[] = [8, 12, 7, 16, 6, 5];
    const duration: number = lengths[Math.round(kind)] + (Math.round(level) - 1) * 3;
    const now: number = Date.now();
    if (now - this.last < 60) { return; }
    this.last = now;
    if (canIUse('SystemCapability.Sensors.MiscDevice')) {
      try {
        vibrator.startVibration({ type: 'time', duration: duration },
          { usage: 'touch' }).catch((_e: BusinessError) => {});
      } catch (_) {}
    }
  }
}
