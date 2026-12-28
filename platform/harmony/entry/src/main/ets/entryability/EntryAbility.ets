import { UIAbility } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import { hilog } from '@kit.PerformanceAnalysisKit';

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    stage.getMainWindowSync().setWindowLayoutFullScreen(false).catch((e: BusinessError) => {
      hilog.warn(0, 'PomoPlay', 'Using default window bounds %{public}d', e.code);
    });
    stage.loadContent('pages/Index').catch((e: BusinessError) => {
      hilog.error(0, 'PomoPlay', 'Loading stage failed %{public}d', e.code);
    });
  }
}
