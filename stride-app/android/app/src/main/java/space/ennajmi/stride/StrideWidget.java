package space.ennajmi.stride;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Shows the two lines the app last wrote: today's progress, and the next session or the running timer. */
public class StrideWidget extends AppWidgetProvider {
    static final String PREFS = "stride_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    static void refresh(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.stride_widget);
        views.setTextViewText(R.id.widget_title, prefs.getString("title", "Stride"));
        views.setTextViewText(R.id.widget_text, prefs.getString("text", "Open Stride to plan your day"));
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, 0,
            new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        AppWidgetManager.getInstance(context).updateAppWidget(new ComponentName(context, StrideWidget.class), views);
    }
}
