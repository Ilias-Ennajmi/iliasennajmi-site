package space.ennajmi.stride;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** The two things the web side cannot do itself: Do Not Disturb and the home-screen widget. */
@CapacitorPlugin(name = "Stride")
public class StridePlugin extends Plugin {
    // The filter in force before a session, so ending one does not switch off a Do Not Disturb the user had set.
    private static int before = NotificationManager.INTERRUPTION_FILTER_ALL;

    @PluginMethod
    public void dnd(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        JSObject result = new JSObject();
        if (!nm.isNotificationPolicyAccessGranted()) {
            if (Boolean.TRUE.equals(call.getBoolean("ask", false))) {
                getContext().startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
            result.put("granted", false);
            call.resolve(result);
            return;
        }
        if (on) {
            before = nm.getCurrentInterruptionFilter();
            nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        } else if (!Boolean.TRUE.equals(call.getBoolean("ask", false))) {
            nm.setInterruptionFilter(before);
        }
        result.put("granted", true);
        call.resolve(result);
    }

    @PluginMethod
    public void widget(PluginCall call) {
        getContext().getSharedPreferences(StrideWidget.PREFS, Context.MODE_PRIVATE).edit()
            .putString("title", call.getString("title", ""))
            .putString("text", call.getString("text", ""))
            .apply();
        StrideWidget.refresh(getContext());
        call.resolve();
    }
}
