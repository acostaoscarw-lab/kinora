package app.kinora.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Kinora para celulares Android: la app web a pantalla completa, más avisos, marcador en vivo y widget. */
public class MainActivity extends Activity {
    static final String HOME = "https://acostaoscarw-lab.github.io/kinora/";
    WebView web;
    View fullView;
    WebChromeClient.CustomViewCallback fullCb;
    FrameLayout root;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        root = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(0xff110c13);
        root.addView(web);
        setContentView(root);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " KinoraApp/1.0");
        web.addJavascriptInterface(new Bridge(this), "KinoraAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) { return open(url); }
            // Android 7+ usa este (no existe en el SDK 23 con el que se compila, por eso sin @Override)
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return open(r.getUrl().toString()); }
        });
        web.setWebChromeClient(new WebChromeClient() { // pantalla completa del reproductor
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) { fullView = view; fullCb = cb; root.addView(view); web.setVisibility(View.GONE); immersive(true); }
            @Override
            public void onHideCustomView() { if (fullView != null) root.removeView(fullView); fullView = null; web.setVisibility(View.VISIBLE); if (fullCb != null) fullCb.onCustomViewHidden(); immersive(false); }
        });
        Notif.channels(this);
        Notif.askPermission(this);
        web.loadUrl(HOME + hashFrom(getIntent()));
    }

    /** Lo que no es Kinora (Netflix, Disney+, YouTube…) se abre en su app o en el navegador. */
    boolean open(String url) {
        if (url.startsWith(HOME)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { /* sin app para abrirlo */ }
        return true;
    }

    String hashFrom(Intent i) { String h = i != null ? i.getStringExtra("hash") : null; return h != null ? h : ""; }

    @Override
    protected void onNewIntent(Intent i) { // tocar un aviso o el widget con Kinora abierta
        super.onNewIntent(i);
        String h = hashFrom(i);
        if (h.length() > 0) web.evaluateJavascript("location.hash=" + org.json.JSONObject.quote(h.replace("#", "")), null);
    }

    void immersive(boolean on) {
        getWindow().getDecorView().setSystemUiVisibility(on ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
    }

    @Override
    public void onBackPressed() {
        if (fullView != null) { if (fullCb != null) fullCb.onCustomViewHidden(); return; }
        web.evaluateJavascript("window.KinoraBack&&KinoraBack()?1:0", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); }
        });
    }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); web.evaluateJavascript("window.KinoraNativeResume&&KinoraNativeResume()", null); }
    @Override
    protected void onPause() { web.onPause(); super.onPause(); }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) { /* el permiso de avisos se pide una vez al abrir */ }

    static boolean atLeast(int api) { return Build.VERSION.SDK_INT >= api; }
}
