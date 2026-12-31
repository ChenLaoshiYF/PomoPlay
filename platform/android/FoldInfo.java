package cn.yifan.pomoplay;

import android.app.Activity;
import android.graphics.Rect;
import android.webkit.WebView;

import androidx.core.util.Consumer;
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter;
import androidx.window.layout.DisplayFeature;
import androidx.window.layout.FoldingFeature;
import androidx.window.layout.WindowInfoTracker;
import androidx.window.layout.WindowLayoutInfo;

import java.util.Locale;

// No vendor model table. WindowManager supplies the actual axis, state and
// bounds for this activity. Hinge angle is a separate optional Android sensor.
final class FoldInfo implements Consumer<WindowLayoutInfo> {
    private final Activity activity;
    private final WebView web;
    private WindowInfoTrackerCallbackAdapter tracker;
    private WindowLayoutInfo info;
    private boolean listening;
    private volatile String report = "null";

    FoldInfo(Activity a, WebView w) {
        activity = a;
        web = w;
        web.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> send());
    }
    void measure() { send(); }
    void start() {
        if (listening) return;
        try {
            if (tracker == null)
                tracker = new WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(activity));
            listening = true;
            tracker.addWindowLayoutInfoListener(activity, action -> web.post(action), this);
        } catch (RuntimeException | LinkageError unsupported) {
            listening = false;
            android.util.Log.w("PomoPlay","Window layout unavailable",unsupported);
        }
    }
    void stop() {
        if (!listening) return;
        listening = false;
        try { tracker.removeWindowLayoutInfoListener(this); }
        catch (RuntimeException | LinkageError ignored) {}
    }
    @Override public void accept(WindowLayoutInfo next) {
        if (!listening) return;
        info = next;
        send();
    }
    String current() { return report; }
    private void send() {
        if (!listening || info == null || web.getWidth() < 2 || web.getHeight() < 2) return;
        int[] loc = new int[2];
        web.getLocationInWindow(loc);
        String next = "null";
        for (DisplayFeature feature:info.getDisplayFeatures()) {
            if (!(feature instanceof FoldingFeature)) continue;
            FoldingFeature fold = (FoldingFeature)feature;
            boolean x = fold.getOrientation() == FoldingFeature.Orientation.VERTICAL;
            Rect rect = fold.getBounds();
            float span = x ? web.getWidth() : web.getHeight();
            float mid = x ? rect.exactCenterX() - loc[0] : rect.exactCenterY() - loc[1];
            if (mid <= 0 || mid >= span) continue;
            float gap = fold.getOcclusionType() == FoldingFeature.OcclusionType.FULL
                    ? (x ? rect.width() : rect.height()) / span : 0;
            String state = fold.getState() == FoldingFeature.State.HALF_OPENED ? "half" : "flat";
            next = String.format(Locale.ROOT,
                "{\"axis\":\"%s\",\"ratio\":%.7f,\"gap\":%.7f,\"state\":\"%s\"}",
                x ? "x" : "y", mid/span, gap, state);
            break;
        }
        if (next.equals(report)) return;
        report = next;
        web.evaluateJavascript("window.PomoLayout && window.PomoLayout("+next+")", null);
    }
}
