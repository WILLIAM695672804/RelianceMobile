package cm.reliance.live

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

class LiveTrackingModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RelianceLiveTracking")

    AsyncFunction("update") { state: String -> LiveTracking.update(context, JSONObject(state)) }

    AsyncFunction("clearAll") { LiveTracking.clearAll(context) }

    Function("takeLaunchLink") { LaunchLink.take() }

    Function("canPromote") { LiveTracking.canPromote(context) }
  }
}
