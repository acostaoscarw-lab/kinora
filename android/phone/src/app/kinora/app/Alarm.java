package app.kinora.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Suena a la hora de un aviso: lo muestra y, si es un partido de tu equipo, empieza el marcador en vivo. */
public class Alarm extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String t = i.getStringExtra("t");
        if (t == null) return;
        Notif.show(c, (t + i.getStringExtra("hash")).hashCode(), t, i.getStringExtra("b"), i.getStringExtra("hash"), true);
        String m = i.getStringExtra("match");
        if (m != null && m.length() > 0) Live.start(c, m, i.getStringExtra("label"));
    }
}
