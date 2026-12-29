package cm.reliance.live

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/**
 * Suivi touché application fermée : Android peut remettre le lien avant que JavaScript n'écoute. Il est
 * gardé ici, le temps que l'application ait rouvert la session.
 */
object LaunchLink {
  private const val VALID_FOR_MS = 60_000L
  private var requestId: String? = null
  private var at = ""
  private var fresh = false
  private var receivedAt = 0L

  @Synchronized
  fun keep(intent: Intent?, fresh: Boolean) {
    val link = intent?.data?.takeIf { it.path == "/client/suivi" } ?: return
    requestId = link.getQueryParameter("requestId") ?: return
    at = link.getQueryParameter("at") ?: ""
    this.fresh = fresh
    receivedAt = SystemClock.elapsedRealtime()
  }

  /**
   * Rend le lien une seule fois. `fresh` est faux à la création de l'écran : Android y redonne parfois
   * un lien déjà suivi, que `at` permet de reconnaître.
   */
  @Synchronized
  fun take(): Map<String, Any>? {
    val id = requestId?.takeIf { SystemClock.elapsedRealtime() - receivedAt < VALID_FOR_MS }
    requestId = null
    return id?.let { mapOf("requestId" to it, "at" to at, "fresh" to fresh) }
  }
}

class LiveTrackingPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context) =
    listOf(object : ReactActivityLifecycleListener {
      override fun onCreate(activity: Activity, savedInstanceState: Bundle?) = LaunchLink.keep(activity.intent, false)

      override fun onNewIntent(intent: Intent): Boolean {
        LaunchLink.keep(intent, true)
        return false
      }
    })
}
