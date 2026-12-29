package cm.reliance.live

import android.content.Context
import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.FirebaseMessagingDelegate
import org.json.JSONException
import org.json.JSONObject

/** Reçoit les messages de Firebase, application fermée comprise. */
class LiveTrackingMessagingService : ExpoFirebaseMessagingService() {
  override val firebaseMessagingDelegate by lazy { AlertDelegate(this) }

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    val live = remoteMessage.data["live"] ?: return super.onMessageReceived(remoteMessage)
    try {
      LiveTracking.update(this, JSONObject(live))
    } catch (_: JSONException) {
      // Message illisible : rien à afficher.
    }
  }
}

/** expo-notifications n'affiche pas les messages « data » application ouverte : ils le sont toujours ici. */
class AlertDelegate(context: Context) : FirebaseMessagingDelegate(context) {
  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    if (remoteMessage.data["title"].isNullOrEmpty()) return super.onMessageReceived(remoteMessage)
    NotificationsService.present(context, createNotification(remoteMessage))
  }
}
