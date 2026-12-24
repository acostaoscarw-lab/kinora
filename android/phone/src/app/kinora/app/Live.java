package app.kinora.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** Marcador en vivo fijo en las notificaciones: revisa ESPN cada minuto, avisa los goles y se va al terminar. */
public class Live extends Service {
    static final int ID = 4242;
    final Handler h = new Handler(Looper.getMainLooper());
    String match = "", label = "";
    int lastH = -1, lastA = -1, misses = 0;
    long started = 0;

    static void start(Context c, String match, String label) {
        Intent i = new Intent(c, Live.class).putExtra("match", match).putExtra("label", label == null ? "" : label);
        try {
            if (MainActivity.atLeast(26)) Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
            else c.startService(i);
        } catch (Exception e) { c.startService(i); }
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        String m = i != null ? i.getStringExtra("match") : null;
        if (m != null && !m.equals(match)) { match = m; label = i.getStringExtra("label"); lastH = lastA = -1; started = System.currentTimeMillis(); }
        startForeground(ID, card(label != null && label.length() > 0 ? label : "Partido en vivo", "Cargando el marcador…"));
        h.removeCallbacksAndMessages(null);
        h.post(tick);
        return START_STICKY;
    }

    Notification card(String title, String body) {
        return Notif.builder(this, Notif.CH_LIVE).setContentTitle(title).setContentText(body).setOngoing(true).setOnlyAlertOnce(true)
                .setShowWhen(false).setContentIntent(Notif.openApp(this, "#futbol", ID)).build();
    }

    final Runnable tick = new Runnable() {
        @Override
        public void run() {
            new Thread(new Runnable() { @Override public void run() { poll(); } }).start();
            h.postDelayed(this, 60000);
        }
    };

    void poll() {
        try {
            JSONObject d = get("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event=" + match + "&lang=es&region=co");
            JSONObject comp = d.getJSONObject("header").getJSONArray("competitions").getJSONObject(0);
            JSONArray t = comp.getJSONArray("competitors");
            JSONObject home = t.getJSONObject(0), away = t.getJSONObject(1);
            if (!"home".equals(home.optString("homeAway"))) { JSONObject x = home; home = away; away = x; }
            String hn = home.getJSONObject("team").optString("shortDisplayName", home.getJSONObject("team").optString("displayName"));
            String an = away.getJSONObject("team").optString("shortDisplayName", away.getJSONObject("team").optString("displayName"));
            int hg = home.optInt("score", 0), ag = away.optInt("score", 0);
            JSONObject st = comp.getJSONObject("status");
            String state = st.getJSONObject("type").optString("state"), clock = st.optString("displayClock", "");
            final String title = hn + " " + hg + " – " + ag + " " + an;
            final String body = "pre".equals(state) ? "Empieza pronto · Disney+ Premium (ESPN)" : "post".equals(state) ? "Final" : "En vivo · " + clock;
            if (lastH >= 0 && (hg > lastH || ag > lastA)) Notif.show(this, ID + 1, "⚽ ¡Gol de " + (hg > lastH ? hn : an) + "!", title + (clock.length() > 0 ? " (" + clock + ")" : ""), "#futbol", true);
            lastH = hg; lastA = ag; misses = 0;
            h.post(new Runnable() { @Override public void run() {
                ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID, card(title, body));
            } });
            if ("post".equals(state)) h.postDelayed(new Runnable() { @Override public void run() { finish(title); } }, 2000);
        } catch (Exception e) {
            if (++misses > 20 || System.currentTimeMillis() - started > 4 * 3600000L) h.post(new Runnable() { @Override public void run() { stopSelf(); } });
        }
    }

    void finish(String title) {
        stopForeground(true);
        Notif.show(this, ID + 2, "Final: " + title, "Mira el resumen y las estadísticas en Kinora", "#futbol", false);
        stopSelf();
    }

    static JSONObject get(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(15000);
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder(); String line;
        while ((line = r.readLine()) != null) sb.append(line);
        r.close();
        return new JSONObject(sb.toString());
    }

    @Override
    public void onDestroy() { h.removeCallbacksAndMessages(null); super.onDestroy(); }

    @Override
    public IBinder onBind(Intent i) { return null; }
}
