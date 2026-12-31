package cn.yifan.pomoplay;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// One pending alarm covers all reminders. Rescheduling replaces it, so resets,
// edits and undo cannot leave an old timer waiting in AlarmManager.
public final class Reminders extends BroadcastReceiver {
    private static final String CHANNEL="pomoplay.time";
    private static final String PREF="pomo-reminders";
    private static final int BASE=10134;
    static volatile boolean foreground;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREF,Context.MODE_PRIVATE);
    }
    static boolean allowed(Context c) {
        NotificationManager m=c.getSystemService(NotificationManager.class);
        if(m==null||!m.areNotificationsEnabled())return false;
        NotificationChannel channel=m.getNotificationChannel(CHANNEL);
        return channel==null||channel.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    static boolean precise(Context c) {
        AlarmManager a=c.getSystemService(AlarmManager.class);
        return a!=null && (Build.VERSION.SDK_INT<31||a.canScheduleExactAlarms());
    }
    static PendingIntent launch(Context c,int action,int task) {
        Intent i=new Intent(c,MainActivity.class).setAction("cn.yifan.pomoplay.OPEN."+action+"."+task);
        i.putExtra("screen",action).putExtra("task",task)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c,BASE+action,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static JSONObject snapshot(Context c) {
        try{return new JSONObject(prefs(c).getString("state","{}"));}
        catch(JSONException e){return new JSONObject();}
    }
    static void sync(Context c,String data) {
        if(data==null||data.length()>2000000)return;
        try{
            JSONObject value=new JSONObject(data);
            if(!value.has("events"))return;
            if(!value.optBoolean("enabled")||!allowed(c))value.put("events",new JSONArray());
            prefs(c).edit().putString("state",value.toString()).apply();
            arm(c,value);
            TodayWidget.refresh(c,value);
        }catch(JSONException ignored){}
    }
    private static void arm(Context c,JSONObject state) {
        AlarmManager service=c.getSystemService(AlarmManager.class);
        if(service==null)return;
        PendingIntent alarm=PendingIntent.getBroadcast(c,BASE,new Intent(c,Reminders.class),
             PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        JSONArray events=state.optJSONArray("events");
        long at=0;
        if(events!=null&&events.length()>0&&state.optBoolean("enabled")&&allowed(c)){
            JSONObject first=events.optJSONObject(0);
            if(first!=null)at=first.optLong("at");
        }
        long until=state.optLong("until");
        JSONObject after=state.optJSONObject("after");
        if(until>0&&until<=System.currentTimeMillis()&&after!=null)until=after.optLong("until");
        // An installed widget must stop its visible countdown even if alerts
        // have not been enabled. Never wake the device for the widget alone.
        if(until>System.currentTimeMillis()&&TodayWidget.installed(c)&&(at==0||until<at)){
            service.set(AlarmManager.RTC,until,alarm);
        }else if(at>0){
            if(precise(c)){
                try{service.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,alarm);return;}
                catch(SecurityException permissionChanged){}
            }
            service.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,alarm);
        }else service.cancel(alarm);
    }
    private static void notify(Context c,JSONObject event,int more) {
        NotificationManager m=c.getSystemService(NotificationManager.class);
        if(m==null||!allowed(c))return;
        NotificationChannel channel=new NotificationChannel(CHANNEL,"番茄与计划",NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("计时结束和已开启提醒的计划");
        m.createNotificationChannel(channel);
        int id=event.optInt("id",0);
        String title=event.optString("label","番茄小憩");
        String text=event.optString("body","");
        if(more>0)text+="　另有 "+more+" 项提醒";
        Notification n=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.notice).setColor(0xffd34129)
            .setContentTitle(title).setContentText(text)
            .setShowWhen(true).setWhen(event.optLong("at"))
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setCategory(id>0?Notification.CATEGORY_REMINDER:Notification.CATEGORY_ALARM)
            .setAutoCancel(true).setContentIntent(launch(c,id>0?1:0,id)).build();
        try{m.notify(BASE+id,n);}catch(SecurityException denied){}
    }
    @Override public void onReceive(Context c,Intent ignored) {
        JSONObject state=snapshot(c);
        JSONArray events=state.optJSONArray("events");
        long now=System.currentTimeMillis();
        JSONArray future=new JSONArray();
        JSONObject first=null;
        int count=0;
        boolean changedZone=ignored!=null&&Intent.ACTION_TIMEZONE_CHANGED.equals(ignored.getAction());
        java.util.ArrayList<JSONObject> queue=new java.util.ArrayList<>();
        if(events!=null)for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);
            if(e==null)continue;
            long at=e.optLong("at");
            // Scheduled tasks are local wall times. An in-progress countdown
            // keeps its absolute end across a change of time zone.
            if(changedZone&&e.has("wall")){
                try{
                    at=java.time.LocalDateTime.parse(e.getString("wall"))
                        .atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli()-60000L*e.optInt("lead");
                    e.put("at",at);
                }catch(java.time.DateTimeException|JSONException invalid){continue;}
            }
            if(at>now)queue.add(e);
            else if(now-at<3600000L){
                if(first==null)first=e;
                count++;
            }
        }
        if(changedZone)java.util.Collections.sort(queue,(a,b)->Long.compare(a.optLong("at"),b.optLong("at")));
        for(JSONObject item:queue)future.put(item);
        if(first!=null&&!foreground&&state.optBoolean("enabled"))notify(c,first,count-1);
        try{state.put("events",future);}catch(JSONException ignoredError){}
        prefs(c).edit().putString("state",state.toString()).apply();
        arm(c,state);
        TodayWidget.refresh(c,state);
    }
}
