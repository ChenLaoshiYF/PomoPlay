package cn.yifan.pomoplay;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.drawable.Icon;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;

/** All launcher commands open a local view. No task title is published. */
final class Launcher {
    private static final int[] DESTINATIONS = {2, 6, 3, 5};
    private static final String[] NAMES = {"新建计划", "随手记", "解压玩具", "折叠桌钟"};
    private static final int[] COLORS = {0xffc9422e, 0xff326c60, 0xff815698, 0xff26344d};

    private static Icon art(int index) {
        Bitmap bitmap = Bitmap.createBitmap(144,144,Bitmap.Config.ARGB_8888);
        Canvas draw = new Canvas(bitmap);
        draw.drawColor(COLORS[index]);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(Color.WHITE);
        p.setStrokeWidth(6);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStyle(Paint.Style.STROKE);
        if (index == 0) {
            draw.drawRoundRect(43,47,101,101,12,12,p);
            draw.drawLine(57,41,57,53,p);
            draw.drawLine(87,41,87,53,p);
            draw.drawLine(72,64,72,86,p);
            draw.drawLine(61,75,83,75,p);
        } else if (index == 1) {
            draw.drawRoundRect(48,42,97,102,8,8,p);
            for (int i=55;i<=90;i+=17) draw.drawLine(42,i,54,i,p);
            draw.drawLine(68,61,84,61,p);
            draw.drawLine(68,76,79,76,p);
        } else if (index == 2) {
            for (int x=0;x<2;x++) for (int y=0;y<2;y++) {
                p.setStyle(x==y ? Paint.Style.FILL : Paint.Style.STROKE);
                draw.drawCircle(56+32*x,56+32*y,11,p);
            }
        } else {
            draw.drawCircle(71,72,29,p);
            draw.drawLine(71,72,71,55,p);
            draw.drawLine(71,72,85,80,p);
            draw.drawLine(33,72,41,72,p);
            draw.drawLine(101,72,109,72,p);
        }
        return Icon.createWithAdaptiveBitmap(bitmap);
    }

    static void install(Context c) {
        try {
            ShortcutManager manager = c.getSystemService(ShortcutManager.class);
            if (manager==null || manager.isRateLimitingActive()) return;
            int n = Math.min(manager.getMaxShortcutCountPerActivity(),DESTINATIONS.length);
            List<ShortcutInfo> previous = manager.getDynamicShortcuts();
            boolean current = n == previous.size();
            for (ShortcutInfo item : previous) {
                int i = item.getRank();
                if (i<0 || i>=n || !("pomo-"+DESTINATIONS[i]).equals(item.getId())
                        || !NAMES[i].contentEquals(item.getShortLabel())) current=false;
            }
            if (current) return;
            ArrayList<ShortcutInfo> items = new ArrayList<>();
            for (int i=0;i<n;i++) {
                int page = DESTINATIONS[i];
                Intent intent = new Intent(c,MainActivity.class)
                    .setAction("cn.yifan.pomoplay.OPEN."+page+".0")
                    .putExtra("screen",page)
                    .putExtra("task",0)
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
                items.add(new ShortcutInfo.Builder(c,"pomo-"+page)
                    .setShortLabel(NAMES[i]).setRank(i).setIcon(art(i)).setIntent(intent).build());
            }
            manager.setDynamicShortcuts(items);
        } catch (RuntimeException unavailable) {
            // Locked profiles or custom launchers can disable shortcuts.
        }
    }

    static void pinWidget(Context c) {
        try {
            AppWidgetManager widgets = AppWidgetManager.getInstance(c);
            if (widgets!=null && widgets.isRequestPinAppWidgetSupported() &&
                widgets.requestPinAppWidget(new ComponentName(c,TodayWidget.class),null,null)) return;
        } catch (RuntimeException unavailable) {}
        Toast.makeText(c,"长按桌面空白处，在小组件里找到番茄小憩",Toast.LENGTH_LONG).show();
    }
}
