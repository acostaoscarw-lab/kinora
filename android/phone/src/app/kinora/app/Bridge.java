package app.kinora.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONObject;

/** window.KinoraAndroid: la app web le pasa a Android la agenda, el widget y el partido a seguir. */
public class Bridge {
    final Context ctx;
    Bridge(Context c) { ctx = c.getApplicationContext(); }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("kinora", Context.MODE_PRIVATE); }

    @JavascriptInterface
    public String version() { return "1.0"; }

    /** Lo de hoy para el widget: [{t, b}] (máximo 3). */
    @JavascriptInterface
    public void widget(String json) {
        prefs(ctx).edit().putString("widget", json).putLong("widgetAt", System.currentTimeMillis()).apply();
        Widget.refresh(ctx);
    }

    /** Avisos programados: [{id, at (ms), t, b, hash, live, match}] — partidos de tus equipos y capítulos de tus series. */
    @JavascriptInterface
    public void agenda(String json) {
        try {
            JSONArray l = new JSONArray(json);
            SharedPreferences p = prefs(ctx);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            JSONArray old = new JSONArray(p.getString("agendaIds", "[]"));
            for (int i = 0; i < old.length(); i++) am.cancel(pending(ctx, old.getInt(i), null));
            JSONArray ids = new JSONArray();
            long now = System.currentTimeMillis();
            for (int i = 0; i < l.length() && i < 40; i++) {
                JSONObject o = l.getJSONObject(i);
                long at = o.getLong("at");
                if (at < now - 60000) continue;
                int id = o.optString("id", o.getString("t")).hashCode();
                Intent it = new Intent(ctx, Alarm.class).putExtra("t", o.getString("t")).putExtra("b", o.optString("b", ""))
                        .putExtra("hash", o.optString("hash", "")).putExtra("match", o.optString("match", "")).putExtra("label", o.optString("label", ""));
                PendingIntent pi = pending(ctx, id, it);
                if (MainActivity.atLeast(23)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(at, now + 1000), pi);
                else am.setExact(AlarmManager.RTC_WAKEUP, Math.max(at, now + 1000), pi);
                ids.put(id);
            }
            p.edit().putString("agendaIds", ids.toString()).apply();
        } catch (Exception e) { /* agenda no válida */ }
    }

    static PendingIntent pending(Context c, int id, Intent it) {
        if (it == null) it = new Intent(c, Alarm.class);
        return PendingIntent.getBroadcast(c, id, it, PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000 /* FLAG_IMMUTABLE */);
    }

    /** Marcador en vivo fijo en las notificaciones hasta que termine el partido. */
    @JavascriptInterface
    public void live(String matchId, String label) { Live.start(ctx, matchId, label); }

    @JavascriptInterface
    public void stopLive() { ctx.stopService(new Intent(ctx, Live.class)); }

    @JavascriptInterface
    public boolean notifOn() { return Notif.allowed(ctx); }

    @JavascriptInterface
    public void notifSettings() { Notif.openSettings(ctx); }
}
