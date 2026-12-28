package cn.yifan.pomoplay;
import android.app.Activity;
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
 private final class Touch {
  @JavascriptInterface public void pulse(int power){
   long now=SystemClock.uptimeMillis();
   if(now-lastPulse<50)return;
   lastPulse=now;
   Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);
   if(v!=null && v.hasVibrator()){
    int i=Math.max(1,Math.min(power,3));
    try{v.vibrate(VibrationEffect.createOneShot(4+5*i,v.hasAmplitudeControl()?42+42*i:VibrationEffect.DEFAULT_AMPLITUDE));}catch(RuntimeException ignored){}
   }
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
 @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
 @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
 @Override protected void onDestroy(){finishPhoto(null);if(web!=null){web.removeJavascriptInterface("SoftideTouch");web.destroy();web=null;}super.onDestroy();}
}
