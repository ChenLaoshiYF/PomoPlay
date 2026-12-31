package cn.yifan.pomoplay;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.SystemClock;
import android.os.Bundle;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.content.res.Configuration;
import android.util.TypedValue;
import java.util.Calendar;
import org.json.JSONArray;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

public final class TodayWidget extends AppWidgetProvider {
    private static int[] ids(Context c){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        if(m==null)return new int[0];
        return m.getAppWidgetIds(new ComponentName(c,TodayWidget.class));
    }
    static boolean installed(Context c){return ids(c).length>0;}
    static void refresh(Context c,JSONObject state){
        int[] entries=ids(c);
        if(entries.length!=0)update(c,AppWidgetManager.getInstance(c),entries,state);
    }
    private static int tint(JSONObject colors,String field,int fallback){
        try{return Color.parseColor(colors.optString(field));}
        catch(RuntimeException bad){return fallback;}
    }
    private static String duration(int seconds){
        if(seconds>0&&seconds<60)return seconds+" 秒";
        int mins=seconds/60;
        return mins>99?(mins/60)+"时 "+(mins%60)+"分":mins+" 分钟";
    }
    // The system receives a 77 KiB aggregate chart, never plan titles, photos or notes.
    private static Bitmap week(JSONArray values,int ink,int jam){
        Bitmap image=Bitmap.createBitmap(224,88,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(image);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTextAlign(Paint.Align.CENTER);
        p.setTextSize(20);
        int peak=60;
        for(int i=0;i<7;i++)peak=Math.max(peak,values.optInt(i));
        int today=Calendar.getInstance().get(Calendar.DAY_OF_WEEK)-1;
        for(int i=0;i<7;i++){
            int x=16+i*32,n=values.optInt(i);
            p.setColor(ink);p.setAlpha(22);
            canvas.drawRoundRect(x-8,2,x+8,56,8,8,p);
            p.setColor(jam);p.setAlpha(i==6?255:165);
            if(n>0)canvas.drawRoundRect(x-8,56-Math.max(9,54f*n/peak),x+8,56,8,8,p);
            p.setColor(i==6?jam:ink);
            canvas.drawText(i==6?"今":String.valueOf("日一二三四五六".charAt((today+1+i)%7)),x,81,p);
        }
        return image;
    }
    static RemoteViews view(Context c,JSONObject state,boolean large,boolean compact){

        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.today);
        long now=System.currentTimeMillis(),until=state.optLong("until"),since=state.optLong("since");
        JSONObject after=state.optJSONObject("after");
        boolean auto=until>0&&until<=now&&after!=null;
        if(auto)until=after.optLong("until");
        boolean running=until>now||since>0;
        String date=new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(new Date(now));
        boolean today=date.equals(state.optString("day"));
        String label=(auto?after:state).optString("label","专注");
        JSONObject colors=state.optJSONObject("colors");
        int paper=tint(colors,"paper",0xfffffbf3),soft=tint(colors,"soft",0xfffaecda);
        int ink=tint(colors,"ink",0xff3a302a),jam=tint(colors,"jam",0xffac341d);
        v.setInt(R.id.panelFill,"setColorFilter",paper);
        v.setInt(R.id.trendFill,"setColorFilter",soft);
        v.setInt(R.id.keyFill,"setColorFilter",jam);
        v.setTextColor(R.id.addText,paper);
        for(int id:new int[]{R.id.phase,R.id.playToy})v.setTextColor(id,jam);
        for(int id:new int[]{R.id.summary,R.id.counter,R.id.staticTime,R.id.dayLabel,R.id.dayTotal})v.setTextColor(id,ink);
        float size=compact||state.optString("time").length()>5?21:29;
        for(int id:new int[]{R.id.counter,R.id.staticTime})v.setTextViewTextSize(id,TypedValue.COMPLEX_UNIT_SP,size);
        JSONArray values=state.optJSONArray("week");
        JSONObject upcoming=state.optJSONObject("upcoming");
        JSONArray counts=upcoming==null?null:upcoming.optJSONArray(date);
        if(!today&&counts!=null&&values!=null){
            try{
                long offset=java.time.temporal.ChronoUnit.DAYS.between(
                    java.time.LocalDate.parse(state.optString("day")),java.time.LocalDate.parse(date));
                JSONArray shifted=new JSONArray();
                if(offset>=1&&offset<=7){
                  for(int i=0;i<7;i++)shifted.put(values.optInt(i+(int)offset));
                  values=shifted;
                }
            }catch(java.time.DateTimeException ignored){}
        }
        // Display the completed round immediately even if WebView is asleep.
        // Never mutate the saved snapshot. The next sync replaces this preview
        // with actual ledger entries, including those completed past midnight.
        long at=state.optLong("until");
        if(values!=null&&at>0&&at<=now&&state.optInt("credit")>0){
            int age=(int)java.time.temporal.ChronoUnit.DAYS.between(
                java.time.Instant.ofEpochMilli(at).atZone(java.time.ZoneId.systemDefault()).toLocalDate(),
                java.time.LocalDate.parse(date));
            JSONArray display=new JSONArray();
            for(int i=0;i<7;i++)display.put(values.optInt(i)+(i==6-age?state.optInt("credit"):0));
            values=display;
        }
        boolean show=large&&(today||counts!=null)&&values!=null&&values.length()==7;
        v.setViewVisibility(R.id.pulse,show?View.VISIBLE:View.GONE);
        if(show){
            v.setTextViewText(R.id.dayTotal,duration(values.optInt(6)));
            v.setImageViewBitmap(R.id.week,week(values,ink,jam));
            int sum=0;for(int i=0;i<7;i++)sum+=values.optInt(i);
            v.setContentDescription(R.id.week,"近七天共专注 "+duration(sum)+"，查看统计");
            v.setOnClickPendingIntent(R.id.pulse,Reminders.launch(c,4,0));
        }
        int done=counts!=null?counts.optInt(1):state.optInt("done");
        int total=counts!=null?counts.optInt(0):state.optInt("count");
        v.setTextViewText(R.id.summary,today||counts!=null?"今日完成 "+done+" / "+total:"打开今日计划");
        v.setTextViewText(R.id.phase,until>0&&until<=now?label+"结束":label);
        v.setViewVisibility(R.id.counter,running?View.VISIBLE:View.GONE);
        v.setViewVisibility(R.id.staticTime,running?View.GONE:View.VISIBLE);
        v.setTextViewText(R.id.staticTime,until>0&&until<=now?"00:00":state.optString("time","25:00"));
        v.setChronometerCountDown(R.id.counter,until>now);
        long base=SystemClock.elapsedRealtime()+(until>now?until:since-state.optLong("elapsed"))-now;
        v.setChronometer(R.id.counter,base,null,running);
        v.setOnClickPendingIntent(R.id.widget,Reminders.launch(c,0,0));
        v.setOnClickPendingIntent(R.id.summary,Reminders.launch(c,1,0));
        v.setOnClickPendingIntent(R.id.newTask,Reminders.launch(c,2,0));
        v.setOnClickPendingIntent(R.id.playToy,Reminders.launch(c,3,0));
        return v;
    }
    private static void update(Context c,AppWidgetManager manager,int[] ids,JSONObject state){
        if(manager==null||ids.length==0)return;
        for(int id:ids){
            Bundle opts=manager.getAppWidgetOptions(id);
            boolean tall=c.getResources().getConfiguration().orientation==Configuration.ORIENTATION_PORTRAIT;
            int h=opts.getInt(tall?AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,0);
            int w=opts.getInt(tall?AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,0);
            manager.updateAppWidget(id,view(c,state,h>=173,w<252||h<126));
        }
    }
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){
        update(c,m,new int[]{id},Reminders.snapshot(c));
    }
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] widgets){
        update(c,m,widgets,Reminders.snapshot(c));
    }
}
