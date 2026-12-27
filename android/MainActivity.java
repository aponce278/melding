package studio.melding.offline;
import android.app.Activity;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;
public class MainActivity extends Activity {
 private WebView web;
 protected void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  setContentView(web);
  web.setOnApplyWindowInsetsListener((v,insets)->{
   if(android.os.Build.VERSION.SDK_INT>=35){
    android.graphics.Insets bar=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(bar.left,bar.top,bar.right,bar.bottom);
   }
   return insets;
  });
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
  });
  try(InputStream in=getAssets().open("melding.html")){
   ByteArrayOutputStream buf=new ByteArrayOutputStream();
   byte[] chunk=new byte[16384];int n;
   while((n=in.read(chunk))!=-1)buf.write(chunk,0,n);
   web.loadDataWithBaseURL("https://melding.invalid/",buf.toString("UTF-8"),"text/html","UTF-8",null);
  }catch(IOException e){throw new IllegalStateException(e);}
 }
 public void onWindowFocusChanged(boolean focus){
  super.onWindowFocusChanged(focus);
  if(web!=null)web.setKeepScreenOn(focus);
 }
 protected void onPause(){web.evaluateJavascript("if(typeof suspend==='function')suspend()",null);super.onPause();}
}
