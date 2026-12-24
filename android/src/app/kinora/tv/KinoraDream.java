package app.kinora.tv;

import android.service.dreams.DreamService;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Protector de pantalla del sistema (Android TV): muestra el protector vivo de Kinora
 * (arte de tus series, la hora, el clima y los marcadores en vivo).
 */
public class KinoraDream extends DreamService {
    WebView web;

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(false);
        setFullscreen(true);
        setScreenBright(true);
        web = new WebView(this);
        web.setBackgroundColor(0xff07050a);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " KinoraTV/1.4");
        web.setWebViewClient(new WebViewClient());
        setContentView(web);
        web.loadUrl(MainActivity.HOME + "#protector");
    }

    @Override
    public void onDetachedFromWindow() {
        if (web != null) { web.destroy(); web = null; }
        super.onDetachedFromWindow();
    }
}
