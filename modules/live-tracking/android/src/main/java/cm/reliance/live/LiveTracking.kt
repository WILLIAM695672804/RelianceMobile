package cm.reliance.live

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.text.format.DateFormat
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONObject
import java.util.Date

/**
 * Suivi du technicien en notification permanente. Depuis Android 16, elle est promue en « Live
 * Update » : pastille de la barre d'état, écran verrouillé, Now Bar des Samsung. Auparavant, c'est
 * une notification ordinaire avec barre de progression.
 */
object LiveTracking {
  private const val CHANNEL = "suivi-direct"
  private const val ORANGE = "#C2410C"
  private const val STALE_AFTER_MS = 45 * 60_000L

  /** `state` : requestId, status (en_route, arrived, ended), technician, arrivalAt (ms), progress (0 à 100). */
  fun update(context: Context, state: JSONObject): Boolean {
    val requestId = state.optString("requestId").ifEmpty { return false }
    val manager = NotificationManagerCompat.from(context)
    val status = state.optString("status")
    if (status != "en_route" && status != "arrived") {
      manager.cancel(CHANNEL, requestId.hashCode())
      return true
    }
    if (!manager.areNotificationsEnabled()) return false

    ensureChannel(context)
    val notification = build(context, requestId, status, state)
    return try {
      manager.notify(CHANNEL, requestId.hashCode(), notification)
      true
    } catch (_: SecurityException) {
      false
    }
  }

  fun clearAll(context: Context) {
    val manager = context.getSystemService(NotificationManager::class.java)
    manager.activeNotifications.filter { it.tag == CHANNEL }.forEach { manager.cancel(CHANNEL, it.id) }
  }

  /** `null` avant Android 16, où la promotion n'existe pas. */
  fun canPromote(context: Context): Boolean? =
    if (Build.VERSION.SDK_INT >= 36) NotificationManagerCompat.from(context).canPostPromotedNotifications() else null

  private fun build(context: Context, requestId: String, status: String, state: JSONObject) = run {
    val now = System.currentTimeMillis()
    val arrived = status == "arrived"
    val arrivalAt = state.optLong("arrivalAt", 0L).takeIf { it > now && !arrived }
    val name = state.optString("technician").ifEmpty { context.getString(R.string.live_technician) }
    val icon = smallIcon(context)

    val style = NotificationCompat.ProgressStyle()
      .addProgressSegment(NotificationCompat.ProgressStyle.Segment(100).setColor(Color.parseColor(ORANGE)))
      .setProgressTrackerIcon(IconCompat.createWithResource(context, R.drawable.live_van))
    when {
      arrived -> style.setProgress(100)
      // Un itinéraire recalculé ne fait pas reculer la barre.
      state.has("progress") ->
        style.setProgress(maxOf(state.optInt("progress").coerceIn(0, 100), shownProgress(context, requestId)))
      else -> style.setProgressIndeterminate(true)
    }

    val text = when {
      arrived -> context.getString(R.string.live_arrived_text)
      arrivalAt != null ->
        context.getString(R.string.live_arrival, DateFormat.getTimeFormat(context).format(Date(arrivalAt)))
      else -> context.getString(R.string.live_computing)
    }

    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(icon)
      .setColor(Color.parseColor(ORANGE))
      .setContentTitle(context.getString(if (arrived) R.string.live_arrived else R.string.live_en_route, name))
      .setContentText(text)
      .setStyle(style)
      .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setRequestPromotedOngoing(true)
      // Un suivi que plus rien n'actualise disparaît de lui-même.
      .setTimeoutAfter(STALE_AFTER_MS + (arrivalAt?.minus(now) ?: 0L))
      .setContentIntent(open(context, requestId))

    if (arrivalAt != null) {
      // Le système décompte lui-même les minutes à partir de cette heure.
      builder.setShowWhen(true).setWhen(arrivalAt)
    } else {
      builder.setShowWhen(false)
      if (arrived) builder.setShortCriticalText(context.getString(R.string.live_arrived_short))
    }
    builder.build()
  }

  private fun shownProgress(context: Context, requestId: String): Int =
    context.getSystemService(NotificationManager::class.java).activeNotifications
      .firstOrNull { it.tag == CHANNEL && it.id == requestId.hashCode() }
      ?.notification?.extras?.getInt(NotificationCompat.EXTRA_PROGRESS)
      ?.takeIf { it < 100 } ?: 0

  private fun ensureChannel(context: Context) {
    // Sans effet avant Android 8, où les canaux n'existent pas.
    val channel = NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
      .setName(context.getString(R.string.live_channel))
      .setSound(null, null)
      .setVibrationEnabled(false)
      .build()
    NotificationManagerCompat.from(context).createNotificationChannel(channel)
  }

  private fun open(context: Context, requestId: String): PendingIntent {
    // Schémas déclarés dans app.config.ts.
    val scheme = if (context.packageName.endsWith(".preprod")) "reliance-preprod" else "reliance"
    // `at` distingue ce lien d'un précédent, qu'Android redonne en recréant l'application.
    val link = "$scheme:///client/suivi?requestId=${Uri.encode(requestId)}&at=${System.currentTimeMillis()}"
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(link))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(
      context,
      requestId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  /** Icône des alertes, déclarée par le greffon expo-notifications. */
  private fun smallIcon(context: Context): Int {
    val meta = context.packageManager
      .getApplicationInfo(context.packageName, PackageManager.GET_META_DATA).metaData
    return meta?.getInt("expo.modules.notifications.default_notification_icon")?.takeIf { it != 0 }
      ?: R.drawable.live_van
  }
}
