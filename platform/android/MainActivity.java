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
 private static final int PICK_PHOTO=204;
 private ValueCallback<Uri[]> waitingForPhoto;
 private void finishPhoto(Uri uri){
  ValueCallback<Uri[]> deliver=waitingForPhoto;
  waitingForPhoto=null;
  if(deliver!=null)deliver.onReceiveValue(uri==null?null:new Uri[]{uri});
 }
 @Override protected void onActivityResult(int request,int result,Intent intent){
  super.onActivityResult(request,result,intent);
  if(request!=PICK_PHOTO||waitingForPhoto==null)return;
  Uri uri=result==RESULT_OK&&intent!=null?intent.getData():null;
  if(uri!=null&&"content".equals(uri.getScheme())){
   try{
    String mime=getContentResolver().getType(uri);
    if(mime!=null&&mime.matches("image/(jpeg|png|webp|avif)")){finishPhoto(uri);return;}
   }catch(RuntimeException ignored){}
  }
  finishPhoto(null);
 }
 private static final String PAGE="https://pomoplay.invalid/index.html";
 private SensorManager manager;
 private Sensor hinge;
 private volatile float degrees=-1;
 private final SensorEventListener listener=new SensorEventListener(){
  public void onAccuracyChanged(Sensor sensor,int accuracy){}
  public void onSensorChanged(SensorEvent event){
   float v=event.values[0];
   if(!resumed||web==null||!(v>=0&&v<=180)||Math.abs(v-degrees)<0.75f)return;
   degrees=v;
   web.evaluateJavascript("window.PomoHinge && window.PomoHinge("+v+")",null);
  }
 };
 private final class Touch {
  @JavascriptInterface public float hinge(){return degrees;}
  @JavascriptInterface public void website(final boolean updates){
   runOnUiThread(new Runnable(){public void run(){
    if(!resumed||web==null||!PAGE.equals(web.getUrl()))return;
    Uri uri=Uri.parse(updates?"https://github.com/ChenLaoshiYF/PomoPlay/releases/latest":"https://chenlaoshiyf.github.io/PomoPlay/");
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
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  int bg=Color.rgb(250,249,245);getWindow().setStatusBarColor(bg);getWindow().setNavigationBarColor(bg);immersive(false);
  if(Build.VERSION.SDK_INT>=30){
   manager=getSystemService(SensorManager.class);
   if(manager!=null)hinge=manager.getDefaultSensor(Sensor.TYPE_HINGE_ANGLE);
  }
  web=new WebView(this);web.setBackgroundColor(bg);setContentView(web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setBlockNetworkLoads(true);settings.setSupportZoom(false);
  settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.addJavascriptInterface(new Touch(),"SoftideTouch");
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(!PAGE.equals(v.getUrl())||params.getMode()!=FileChooserParams.MODE_OPEN)return false;
    finishPhoto(null);
    waitingForPhoto=cb;
    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
    pick.addCategory(Intent.CATEGORY_OPENABLE);
    pick.setType("image/*");
    pick.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
    pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp","image/avif"});
    try{startActivityForResult(pick,PICK_PHOTO);}catch(RuntimeException e){finishPhoto(null);}
    return true;
   }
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
  web.loadUrl(PAGE);
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("window.PomoBack && window.PomoBack()",new ValueCallback<String>(){
   public void onReceiveValue(String handled){if(!"true".equals(handled))moveTaskToBack(true);}
  });
 }
 @Override protected void onResume(){super.onResume();resumed=true;if(web!=null)web.onResume();if(hinge!=null)manager.registerListener(listener,hinge,SensorManager.SENSOR_DELAY_UI);}
 @Override protected void onPause(){resumed=false;if(hinge!=null)manager.unregisterListener(listener);if(web!=null)web.onPause();super.onPause();}
 @Override protected void onDestroy(){finishPhoto(null);if(web!=null){web.removeJavascriptInterface("SoftideTouch");web.destroy();web=null;}super.onDestroy();}
}
