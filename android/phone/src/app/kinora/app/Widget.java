package app.kinora.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget «Kinora hoy»: lo próximo de tu agenda (partidos de tus equipos, capítulos nuevos, lo que dan en vivo). */
public class Widget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c, m, ids); }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        draw(c, m, m.getAppWidgetIds(new ComponentName(c, Widget.class)));
    }

    static void draw(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        int[] rows = { R.id.w_2, R.id.w_3 };
        try {
            JSONArray l = new JSONArray(Bridge.prefs(c).getString("widget", "[]"));
            if (l.length() > 0) {
                JSONObject a = l.getJSONObject(0);
                v.setTextViewText(R.id.w_1, a.optString("t"));
                v.setTextViewText(R.id.w_1b, a.optString("b"));
            }
            for (int i = 0; i < rows.length; i++) {
                if (l.length() > i + 1) { JSONObject o = l.getJSONObject(i + 1); v.setTextViewText(rows[i], o.optString("t") + (o.optString("b").length() > 0 ? "  ·  " + o.optString("b") : "")); }
                else v.setTextViewText(rows[i], "");
            }
        } catch (Exception e) { /* sin datos todavía */ }
        v.setOnClickPendingIntent(R.id.w_root, Notif.openApp(c, "#inicio", 99));
        for (int id : ids) m.updateAppWidget(id, v);
    }
}
