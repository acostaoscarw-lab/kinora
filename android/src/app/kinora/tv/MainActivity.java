package app.kinora.tv;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Kinora para Android TV / Chromecast con Google TV.
 * Muestra la app web de Kinora a pantalla completa (se actualiza sola: el contenido vive en GitHub Pages)
 * y, cuando se toca «Ver en Netflix», «Ver en Disney+», etc., abre la app oficial de esa plataforma en el TV.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://acostaoscarw-lab.github.io/kinora/";
    static final int BG = 0xff110c13;

    // Apps del TV por sitio web: { dominio, nombre, paquetes (el primero es el de Android TV) }
    static final String[][] APPS = {
        { "netflix.com", "Netflix", "com.netflix.ninja", "com.netflix.mediaclient" },
        { "disneyplus.com", "Disney+", "com.disney.disneyplus" },
        { "hbomax.com", "HBO Max", "com.wbd.stream", "com.hbo.hbonow" },
        { "max.com", "HBO Max", "com.wbd.stream", "com.hbo.hbonow" },
        { "primevideo.com", "Prime Video", "com.amazon.amazonvideo.livingroom", "com.amazon.avod.thirdpartyclient" },
        { "paramountplus.com", "Paramount+", "com.cbs.ott", "com.cbs.app" },
        { "youtube.com", "YouTube", "com.google.android.youtube.tv", "com.google.android.youtube" },
        { "youtu.be", "YouTube", "com.google.android.youtube.tv", "com.google.android.youtube" },
        { "tv.apple.com", "Apple TV", "com.apple.atve.androidtv.appletv" },
        { "spotify.com", "Spotify", "com.spotify.tv.android", "com.spotify.music" },
        { "pluto.tv", "Pluto TV", "tv.pluto.android" },
        { "tubitv.com", "Tubi", "com.tubitv" },
        { "vix.com", "ViX", "com.univision.prendetv" },
        { "crunchyroll.com", "Crunchyroll", "com.crunchyroll.crunchyroid" },
        { "plex.tv", "Plex", "com.plexapp.android" }
    };

    FrameLayout root;
    WebView web;
    View splash, errorView, custom;
    WebChromeClient.CustomViewCallback customCb;
    final Handler handler = new Handler();
    boolean loaded = false, awake = false;
    long backAt = 0, pausedAt = 0, leftAt = 0;
    int pendingWelcome = 0;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        root = new FrameLayout(this);
        root.setBackgroundColor(BG);

        web = new WebView(this);
        web.setBackgroundColor(BG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // la intro con sonido y los canales arrancan solos
        s.setTextZoom(100);
        // Siempre la versión más reciente de Kinora: el TV no reutiliza archivos guardados de visitas anteriores
        // (sin conexión sigue abriendo gracias a la copia que guarda la propia app web).
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.clearCache(true);
        s.setUserAgentString(s.getUserAgentString() + " KinoraTV/1.4");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true); // videos de YouTube dentro de Kinora

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith(HOME) || url.startsWith("blob:") || url.startsWith("data:") || url.startsWith("about:")) return false;
                openOutside(url);
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!loaded && url.startsWith(HOME)) {
                    loaded = true;
                    splash.setVisibility(View.GONE);
                    web.requestFocus();
                }
                if (pendingWelcome > 0) { welcome(pendingWelcome, 1500); pendingWelcome = 0; }
            }

            @Override
            public void onReceivedError(WebView view, int code, String description, String failingUrl) {
                if (failingUrl != null && failingUrl.startsWith(HOME)) showError();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) { // video a pantalla completa
                if (custom != null) { cb.onCustomViewHidden(); return; }
                custom = view; customCb = cb;
                root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
                view.requestFocus();
            }

            @Override
            public void onHideCustomView() { hideCustom(); }

            @Override
            public Bitmap getDefaultVideoPoster() { // sin el ícono gris de «play» antes de que cargue el video
                return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.banner);
        logo.setBackgroundColor(BG);
        logo.setScaleType(ImageView.ScaleType.CENTER);
        splash = logo;
        root.addView(splash, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        web.loadUrl(HOME + "#inicio");
        handler.postDelayed(keepAwake, 15000);
    }

    /** Abre un enlace fuera de Kinora: en la app oficial del TV si está instalada. */
    void openOutside(String url) {
        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        try {
            if (scheme.equals("intent")) { startActivity(Intent.parseUri(url, Intent.URI_INTENT_SCHEME)); return; }
        } catch (Exception e) { /* sigue abajo */ }
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        PackageManager pm = getPackageManager();
        for (String[] app : APPS) {
            if (!(host.equals(app[0]) || host.endsWith("." + app[0]))) continue;
            for (int i = 2; i < app.length; i++) {
                String pkg = app[i];
                if (!installed(pkg)) continue;
                if (deepLink(host, uri.getPath())) { // abre el título o el video exacto
                    Intent v = new Intent(Intent.ACTION_VIEW, uri).setPackage(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    if (v.resolveActivity(pm) != null) { try { startActivity(v); leftAt = System.currentTimeMillis(); return; } catch (Exception e) { /* abre la app */ } }
                }
                Intent l = pm.getLeanbackLaunchIntentForPackage(pkg);
                if (l == null) l = pm.getLaunchIntentForPackage(pkg);
                if (l != null) {
                    try { startActivity(l.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); leftAt = System.currentTimeMillis(); toast("Abriendo " + app[1]); return; } catch (Exception e) { /* siguiente */ }
                }
            }
            toast(app[1] + " no está instalada en este TV. Te llevamos a Google Play.");
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + app[2])).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
            catch (ActivityNotFoundException e) { /* sin Play Store */ }
            return;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            toast("No hay una app en este TV para abrir ese enlace.");
        }
    }

    /** Solo se manda el enlace exacto a la app cuando apunta a un título o video concreto. */
    static boolean deepLink(String host, String path) {
        if (path == null) path = "";
        if (host.contains("youtube.com") || host.equals("youtu.be")) return path.length() > 1;
        if (host.contains("netflix.com")) return path.startsWith("/title/") || path.startsWith("/watch/");
        if (host.contains("disneyplus.com")) return path.contains("/browse/") || path.contains("/video/") || path.contains("/series/") || path.contains("/movies/") || path.startsWith("/search") || path.contains("/play/");
        return false;
    }

    boolean installed(String pkg) {
        try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    void showError() {
        if (errorView == null) {
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER);
            box.setBackgroundColor(BG);
            TextView t = new TextView(this);
            t.setText("No hay conexión a internet.\nRevisa el wifi del TV e inténtalo de nuevo.");
            t.setTextColor(Color.WHITE);
            t.setTextSize(22);
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, 0, 0, 40);
            Button b = new Button(this);
            b.setText("Reintentar");
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    errorView.setVisibility(View.GONE);
                    web.reload();
                    web.requestFocus();
                }
            });
            box.addView(t);
            box.addView(b);
            errorView = box;
            root.addView(errorView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }
        splash.setVisibility(View.GONE);
        errorView.setVisibility(View.VISIBLE);
        errorView.bringToFront();
        ((ViewGroup) errorView).getChildAt(1).requestFocus();
    }

    void hideCustom() {
        if (custom == null) return;
        root.removeView(custom);
        custom = null;
        web.setVisibility(View.VISIBLE);
        if (customCb != null) customCb.onCustomViewHidden();
        customCb = null;
        web.requestFocus();
    }

    /** Al volver de Netflix, Disney+…: Kinora pregunta «¿Seguimos?». */
    void welcome(final int mins, long delay) {
        handler.postDelayed(new Runnable() { @Override public void run() {
            web.evaluateJavascript("window.KinoraWelcomeBack&&window.KinoraWelcomeBack(" + mins + ")", null);
        } }, delay);
    }

    /** Mientras haya un video en reproducción (o el protector de Kinora), el TV no entra en su protector de pantalla. */
    final Runnable keepAwake = new Runnable() {
        @Override public void run() {
            web.evaluateJavascript("(function(){var v=document.querySelectorAll('video');for(var i=0;i<v.length;i++)if(!v[i].paused&&!v[i].ended)return 1;return document.querySelector('.ytlive')||document.body.classList.contains('protector-on')?1:0})()",
                new ValueCallback<String>() {
                    @Override public void onReceiveValue(String r) {
                        boolean on = "1".equals(r) || custom != null;
                        if (on != awake) {
                            awake = on;
                            if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                            else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                        }
                    }
                });
            handler.postDelayed(this, 15000);
        }
    };

    @Override
    public void onBackPressed() {
        if (custom != null) { hideCustom(); return; }
        if (errorView != null && errorView.getVisibility() == View.VISIBLE) { finish(); return; }
        // Kinora decide primero (cerrar una ficha, el reproductor, volver a la sección anterior)
        web.evaluateJavascript("(function(){try{if(window.KinoraBack&&window.KinoraBack())return 1}catch(e){}var h=location.hash;if(h&&h!=='#inicio'){history.back();return 1}return 0})()",
            new ValueCallback<String>() {
                @Override public void onReceiveValue(String r) {
                    if ("1".equals(r)) return;
                    long now = System.currentTimeMillis();
                    if (now - backAt < 2500) { finish(); return; }
                    backAt = now;
                    toast("Presiona Atrás otra vez para salir de Kinora");
                }
            });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        // El botón central del control funciona como «Enter» dentro de Kinora
        if (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_CENTER && custom == null && web.getVisibility() == View.VISIBLE) {
            KeyEvent enter = new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(), KeyEvent.KEYCODE_ENTER, e.getRepeatCount(), e.getMetaState());
            return web.dispatchKeyEvent(enter);
        }
        return super.dispatchKeyEvent(e);
    }

    @Override protected void onPause() { super.onPause(); pausedAt = System.currentTimeMillis(); web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() {
        super.onResume(); web.onResume();
        long awayMs = leftAt > 0 ? System.currentTimeMillis() - leftAt : 0;
        int away = (int) (awayMs / 60000);
        leftAt = 0;
        // Si Kinora quedó en segundo plano un buen rato (por ejemplo, viendo Netflix), se recarga para traer lo nuevo
        if (pausedAt > 0 && System.currentTimeMillis() - pausedAt > 20 * 60 * 1000 && custom == null) { pendingWelcome = Math.max(1, away); web.reload(); }
        else if (awayMs >= 10000) welcome(away, 600); // desde 10 segundos fuera (antes pedía 1 minuto)
    }
    @Override protected void onDestroy() { handler.removeCallbacks(keepAwake); web.destroy(); super.onDestroy(); }
}
