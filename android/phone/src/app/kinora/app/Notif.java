package app.kinora.app;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.lang.reflect.Constructor;
import java.lang.reflect.Method;

/** Avisos. Los canales (Android 8+) y el permiso (Android 13+) se usan por reflexión: la app se compila con el SDK 23. */
public class Notif {
    static final String CH_ALERT = "avisos", CH_LIVE = "envivo";

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            Class<?> cc = Class.forName("android.app.NotificationChannel");
            Constructor<?> k = cc.getConstructor(String.class, CharSequence.class, int.class);
            Method create = NotificationManager.class.getMethod("createNotificationChannel", cc);
            create.invoke(nm, k.newInstance(CH_ALERT, "Avisos (partidos y capítulos)", 4 /* IMPORTANCE_HIGH */));
            Object live = k.newInstance(CH_LIVE, "Marcador en vivo", 2 /* IMPORTANCE_LOW: sin sonido */);
            create.invoke(nm, live);
        } catch (Exception e) { /* sin canales */ }
    }

    static void askPermission(Activity a) {
        if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            a.requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 7);
    }

    static boolean allowed(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm); } catch (Exception e) { return true; }
    }

    static void openSettings(Context c) {
        Intent i = Build.VERSION.SDK_INT >= 26 ? new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", c.getPackageName())
                : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName()));
        c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    static PendingIntent openApp(Context c, String hash, int req) {
        Intent i = new Intent(c, MainActivity.class).putExtra("hash", hash == null ? "" : hash).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000);
    }

    static Notification.Builder builder(Context c, String ch) {
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            try { b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, ch); }
            catch (Exception e) { b = new Notification.Builder(c); }
        } else b = new Notification.Builder(c);
        return b.setSmallIcon(R.drawable.ic_stat).setColor(0xffff5a5f);
    }

    static void show(Context c, int id, String title, String body, String hash, boolean loud) {
        Notification.Builder b = builder(c, CH_ALERT).setContentTitle(title).setContentText(body == null ? "" : body).setAutoCancel(true)
                .setContentIntent(openApp(c, hash, id)).setStyle(new Notification.BigTextStyle().bigText(body == null ? "" : body));
        if (loud) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, b.build());
    }
}
