package cn.yifan.pomoplay;
import android.app.Activity;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.graphics.Color;
import android.content.Intent;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;

public final class MainActivity extends Activity {
 private WebView web;
 private long lastPulse;
 private volatile boolean resumed;
 private final LocalFiles files=new LocalFiles(this);
 private final VideoAccess video=new VideoAccess(this);
 private FoldInfo fold;
 private static final int ALERT_ACCESS=404;
 private volatile String shortcut="null";
 // A WebView selection toolbar can outlive its dialog after a picker or
 // notification takes focus. Keep normal copy/paste when editing in place.
 private ActionMode selection;
 @Override public void onActionModeStarted(ActionMode mode){
   super.onActionModeStarted(mode);
   if(mode.getType()==ActionMode.TYPE_FLOATING)selection=mode;
 }
 @Override public void onActionModeFinished(ActionMode mode){
   if(mode==selection)selection=null;
   super.onActionModeFinished(mode);
 }
 private void clearSelection(){
   ActionMode active=selection;selection=null;
   if(active!=null)active.finish();
 }
 private void readShortcut(Intent i){
   if(i==null)return;
   int screen=i.getIntExtra("screen",-1),task=i.getIntExtra("task",0);
   if(screen<0||screen>6||task<0||!("cn.yifan.pomoplay.OPEN."+screen+"."+task).equals(i.getAction()))return;
   clearSelection();
   shortcut="["+screen+","+task+"]";
   if(web!=null)web.evaluateJavascript("window.PomoShortcut && window.PomoShortcut()",null);
   i.removeExtra("screen");i.removeExtra("task");
 }
 @Override protected void onNewIntent(Intent next){
   super.onNewIntent(next);setIntent(next);readShortcut(next);
 }
 private void updateAccess(){
   if(web!=null)web.evaluateJavascript("window.PomoAccess && window.PomoAccess()",null);
 }
 private void alerts(boolean exact){
   if(!activePage())return;
   try{
     if(exact){
       if(Build.VERSION.SDK_INT>=31&&!Reminders.precise(this))
        startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));
       return;
     }
     if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED
        &&(!Reminders.prefs(this).getBoolean("asked",false)||shouldShowRequestPermissionRationale(android.Manifest.permission.POST_NOTIFICATIONS))){
        Reminders.prefs(this).edit().putBoolean("asked",true).apply();
        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},ALERT_ACCESS);
     }else if(!Reminders.allowed(this)){
        startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
          .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));
     }else updateAccess();
   }catch(RuntimeException notSupported){updateAccess();}
 }
 boolean activePage(){return resumed&&web!=null&&(PAGE.equals(web.getUrl())||(PAGE+"#lab").equals(web.getUrl()));}
 void reportCamera(int token,boolean ok){
   if(web==null)return;
   // Wait for the permission activity's transition and WebView visibility.
   web.postDelayed(()->{
     if(web!=null)web.evaluateJavascript("window.PomoCamera && window.PomoCamera("+token+","+(ok&&activePage())+")",null);
   },ok?300:0);
 }
 void saved(boolean ok){if(web!=null)web.evaluateJavascript("window.PomoSaved && window.PomoSaved("+ok+")",null);}
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);files.result(code,result,data);
 }
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] status){
   super.onRequestPermissionsResult(code,permissions,status);
   if(code==VideoAccess.REQUEST)video.result(status);
   if(code==ALERT_ACCESS)updateAccess();
 }
 private static final String PAGE="https://pomoplay.invalid/index.html";
 private SensorManager manager;
 private Sensor hinge;
 private volatile float degrees=-1;
 private final SensorEventListener listener=new SensorEventListener(){
  public void onAccuracyChanged(Sensor sensor,int accuracy){}
  public void onSensorChanged(SensorEvent event){
   float v=event.values[0];
   if(!resumed||web==null||!(v>=0&&v<=180)||Math.abs(v-degrees)<0.25f)return;
   degrees=v;
   web.evaluateJavascript("window.PomoHinge && window.PomoHinge("+v+")",null);
  }
 };
 private final class Touch {
  @JavascriptInterface public void camera(int token){
    runOnUiThread(()->{if(token<=0)video.deny();else video.begin(token);});
  }
  @JavascriptInterface public void widget(){
    runOnUiThread(()->{if(activePage())Launcher.pinWidget(MainActivity.this);});
  }
  @JavascriptInterface public String shortcut(){String next=shortcut;shortcut="null";return next;}
  @JavascriptInterface public boolean allowed(){return Reminders.allowed(MainActivity.this);}
  @JavascriptInterface public boolean precise(){return Reminders.precise(MainActivity.this);}
  @JavascriptInterface public void access(boolean exact){runOnUiThread(()->alerts(exact));}
  @JavascriptInterface public void schedule(String data){
   runOnUiThread(()->{if(web!=null)Reminders.sync(MainActivity.this,data);});
  }
  @JavascriptInterface public String layout(){return fold==null?"null":fold.current();}
  @JavascriptInterface public void document(String name,String text){runOnUiThread(()->files.save(name,text));}
  @JavascriptInterface public float hinge(){return degrees;}
  @JavascriptInterface public void website(final boolean updates){
   openOfficial(updates?"https://github.com/ChenLaoshiYF/PomoPlay/releases/latest":"https://chenlaoshiyf.github.io/PomoPlay/");
  }
  @JavascriptInterface public void guide(final int topic){
   if(topic>=1 && topic<=18) openOfficial("https://chenlaoshiyf.github.io/PomoPlay/guide/#"+topic);
  }
  private void openOfficial(final String target){
   runOnUiThread(new Runnable(){public void run(){
    if(!resumed||web==null||!PAGE.equals(web.getUrl()))return;
    Uri uri=Uri.parse(target);
    try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(RuntimeException ignored){}
   }});
  }
  @JavascriptInterface public void pulse(int power){ feel(0,power); }
  @JavascriptInterface public void feel(final int kind,final int power){
   if(kind<0||kind>5||power<1||power>3||!resumed)return;
   final long when=SystemClock.uptimeMillis();
   if(when-lastPulse<50)return;
   lastPulse=when;
   runOnUiThread(new Runnable(){public void run(){
    if(!resumed||web==null||!web.isHapticFeedbackEnabled()||SystemClock.uptimeMillis()-when>100)return;
    try{
     if(android.provider.Settings.System.getInt(getContentResolver(),
         android.provider.Settings.System.HAPTIC_FEEDBACK_ENABLED,1)==0)return;
     Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);
     if(v==null || !v.hasVibrator())return;
     if(!v.hasAmplitudeControl()){
      web.performHapticFeedback(kind==5?HapticFeedbackConstants.CLOCK_TICK:
          power==1?HapticFeedbackConstants.KEYBOARD_TAP:HapticFeedbackConstants.VIRTUAL_KEY);
      return;
     }
     // Timings are in milliseconds. Each envelope stops on its own.
     int peak=74+power*49;
     VibrationEffect hit;
     switch(kind){
      case 1: // Compliant surface, diffuse attack
       hit=VibrationEffect.createWaveform(new long[]{5,6,5},new int[]{peak/4,peak*2/3,peak/3},-1);break;
      case 2: // Shell fracture, main event then one small grain impact
       hit=VibrationEffect.createWaveform(new long[]{6,12,4},new int[]{peak,0,peak*2/5},-1);break;
      case 3: // Buckling metal
       hit=VibrationEffect.createWaveform(new long[]{5,8,6},new int[]{peak*2/3,peak,peak/4},-1);break;
      case 4: // Membrane release
       hit=VibrationEffect.createWaveform(new long[]{4,4},new int[]{peak,peak/3},-1);break;
      case 5:
       hit=VibrationEffect.createOneShot(5,peak*3/5);break;
      default:
       hit=VibrationEffect.createOneShot(4+3*power,peak*4/5);
     }
     android.media.AudioAttributes attrs=new android.media.AudioAttributes.Builder()
       .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
       .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).build();
     v.vibrate(hit,attrs);
    }catch(RuntimeException ignored){}
   }});
  }
  @JavascriptInterface public void awake(final boolean enabled){
   runOnUiThread(new Runnable(){public void run(){
    if(web!=null)web.setKeepScreenOn(enabled);
   }});
  }
  @JavascriptInterface public void screen(final boolean enabled){
   runOnUiThread(new Runnable(){public void run(){immersive(enabled);}});
  }
 }
 private void immersive(boolean enabled){
  int flags=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
  if(enabled)flags|=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_FULLSCREEN;
  getWindow().getDecorView().setSystemUiVisibility(flags);
  if(fold!=null&&web!=null){
    web.post(()->fold.measure());
    web.postDelayed(()->fold.measure(),350);
    web.postDelayed(()->fold.measure(),950);
  }
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  int bg=Color.rgb(250,249,245);getWindow().setStatusBarColor(bg);getWindow().setNavigationBarColor(bg);immersive(false);
  if(Build.VERSION.SDK_INT>=30){
   manager=getSystemService(SensorManager.class);
   if(manager!=null)hinge=manager.getDefaultSensor(Sensor.TYPE_HINGE_ANGLE);
  }
  web=new WebView(this);web.setBackgroundColor(bg);setContentView(web);fold=new FoldInfo(this,web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setBlockNetworkLoads(true);settings.setSupportZoom(false);
  settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.addJavascriptInterface(new Touch(),"SoftideTouch");
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    return files.pick(cb,params);
   }
   @Override public void onPermissionRequest(PermissionRequest req){video.receive(req);}
   @Override public void onPermissionRequestCanceled(PermissionRequest req){video.cancelled(req);}
   @Override public boolean onConsoleMessage(ConsoleMessage m){
    if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
      android.util.Log.e("PomoPlay","page "+m.lineNumber()+" "+m.message().substring(0,Math.min(180,m.message().length())));
    return true;
   }
  });
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    try{
     if(PAGE.equals(req.getUrl().toString()))return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));
    }catch(IOException ignored){}
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  Launcher.install(this);
  readShortcut(getIntent());
  web.loadUrl(PAGE);
 }
 @Override public void onBackPressed(){
  if(selection!=null){clearSelection();return;}
  web.evaluateJavascript("window.PomoBack && window.PomoBack()",new ValueCallback<String>(){
   public void onReceiveValue(String handled){if(!"true".equals(handled))moveTaskToBack(true);}
  });
 }
 @Override protected void onStart(){super.onStart();if(fold!=null)fold.start();}
 @Override protected void onResume(){
  super.onResume();resumed=true;Reminders.foreground=true;updateAccess();
  if(web!=null)web.onResume();
  video.resume();
  if(hinge!=null)manager.registerListener(listener,hinge,SensorManager.SENSOR_DELAY_UI);
 }
 @Override protected void onPause(){
  resumed=false;Reminders.foreground=false;
  clearSelection();
  if(hinge!=null)manager.unregisterListener(listener);
  if(web!=null)web.onPause();
  super.onPause();
 }
 @Override protected void onStop(){
  if(fold!=null)fold.stop();
  if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('pomo-suspend'))",null);
  video.deny();
  super.onStop();
 }
 @Override protected void onDestroy(){
  files.finish(null);video.deny();
  if(web!=null){web.removeJavascriptInterface("SoftideTouch");web.destroy();web=null;}
  super.onDestroy();
 }
}
