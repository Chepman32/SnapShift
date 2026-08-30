package com.snapshift

import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {
  private var lastSystemNightMode = Configuration.UI_MODE_NIGHT_UNDEFINED

  override fun attachBaseContext(newBase: Context) {
    val preference = AppearancePreferenceStore.read(newBase)
    super.attachBaseContext(
      AppearancePreferenceStore.themedContext(newBase, preference),
    )
  }

  override fun onResume() {
    super.onResume()
    lastSystemNightMode =
      resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    val nextNightMode = newConfig.uiMode and Configuration.UI_MODE_NIGHT_MASK
    val systemThemeChanged =
      lastSystemNightMode != Configuration.UI_MODE_NIGHT_UNDEFINED &&
        lastSystemNightMode != nextNightMode
    lastSystemNightMode = nextNightMode
    super.onConfigurationChanged(newConfig)

    if (
      systemThemeChanged &&
        AppearancePreferenceStore.read(this) == "system"
    ) {
      restartForAppearance()
    }
  }

  fun restartForAppearance() {
    val restartIntent = Intent(intent).apply {
      addFlags(Intent.FLAG_ACTIVITY_NO_ANIMATION)
    }
    finish()
    startActivity(restartIntent)
    overridePendingTransition(0, 0)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "SnapShift"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
