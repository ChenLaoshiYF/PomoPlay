package cn.yifan.pomoplay;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import android.webkit.WebView;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Locale;

// The system document picker grants access only to the single document chosen.
final class LocalFiles {
    static final int PICK = 204, SAVE = 205;
    private final MainActivity owner;
    private ValueCallback<Uri[]> waiting;
    private byte[] output;
    private String[] allowed;
    private boolean image;

    LocalFiles(MainActivity a){owner=a;}
    void finish(Uri uri) {
        ValueCallback<Uri[]> reply=waiting;
        waiting=null;
        if(reply!=null)reply.onReceiveValue(uri==null?null:new Uri[]{uri});
    }
    boolean pick(ValueCallback<Uri[]> cb, FileChooserParams params){
        if(!owner.activePage() || params.getMode()!=FileChooserParams.MODE_OPEN)return false;
        finish(null);
        waiting=cb;
        String accept=Arrays.toString(params.getAcceptTypes()).toLowerCase(Locale.ROOT);
        image=accept.contains("image/");
        allowed=image?new String[]{"image/jpeg","image/png","image/webp","image/avif"}
           :new String[]{"application/json","text/calendar","application/ics","text/x-vcalendar","text/plain","application/octet-stream"};
        Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType(image?"image/*":"*/*");
        pick.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
        pick.putExtra(Intent.EXTRA_MIME_TYPES,allowed);
        try{owner.startActivityForResult(pick,PICK);}catch(RuntimeException e){finish(null);}
        return true;
    }
    void save(String filename,String text){
        if(!owner.activePage()||output!=null||filename==null||text==null||text.length()>12000000||
             !filename.matches("PomoPlay-[0-9]{4}-[0-9]{2}-[0-9]{2}(?:\\.(?:json|ics)|-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.csv|-(?:day|week|month|year)\\.png)")){owner.saved(false);return;}
        boolean png=filename.endsWith(".png");
        String type=png?"image/png":filename.endsWith(".ics")?"text/calendar":filename.endsWith(".csv")?"text/csv":"application/json";
        Intent make=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type);
        make.putExtra(Intent.EXTRA_TITLE,filename);
        make.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
        try{output=png?android.util.Base64.decode(text,android.util.Base64.DEFAULT):text.getBytes(StandardCharsets.UTF_8);}
        catch(IllegalArgumentException malformed){owner.saved(false);return;}
        try{owner.startActivityForResult(make,SAVE);}
        catch(RuntimeException e){output=null;owner.saved(false);}
    }
    void result(int code,int result,Intent data){
        Uri uri=result==Activity.RESULT_OK&&data!=null?data.getData():null;
        if(code==PICK){
           if(uri!=null&&"content".equals(uri.getScheme())){
               try{
                  String type=owner.getContentResolver().getType(uri);
                  if(Arrays.asList(allowed).contains(type)||(!image&&type==null)){finish(uri);return;}
               }catch(RuntimeException ignored){}
           }
           finish(null);
        }else if(code==SAVE){
           final byte[] bytes=output;output=null;
           if(uri==null||!"content".equals(uri.getScheme())||bytes==null){owner.saved(false);return;}
           new Thread(()->{
               try(OutputStream stream=owner.getContentResolver().openOutputStream(uri,"wt")){
                   if(stream==null)throw new java.io.IOException();
                   stream.write(bytes);
               }catch(Exception failed){owner.runOnUiThread(()->owner.saved(false));return;}
               owner.runOnUiThread(()->owner.saved(true));
           },"PomoPlayDocument").start();
        }
    }
}
