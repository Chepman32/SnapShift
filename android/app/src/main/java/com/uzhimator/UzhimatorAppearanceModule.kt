package com.uzhimator

import android.content.Context
import android.content.res.Configuration
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

internal object AppearancePreferenceStore {
  private const val PREFERENCES = "uzhimator_appearance"
  private const val THEME_KEY = "theme"

  fun read(context: Context): String =
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
      .getString(THEME_KEY, "system") ?: "system"

  fun write(context: Context, preference: String) {
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
      .edit()
      .putString(THEME_KEY, preference)
      .apply()
  }

  fun themedContext(context: Context, preference: String): Context {
    if (preference == "system") {
      return context
    }

    val configuration = Configuration(context.resources.configuration)
    val nightMode = if (preference == "dark") {
      Configuration.UI_MODE_NIGHT_YES
    } else {
      Configuration.UI_MODE_NIGHT_NO
    }
    configuration.uiMode =
      (configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or nightMode
    return context.createConfigurationContext(configuration)
  }
}

class UzhimatorAppearanceModule(
  private val appContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(appContext) {
  override fun getName(): String = NAME

  @ReactMethod
  fun setColorScheme(preference: String) {
    if (AppearancePreferenceStore.read(appContext) == preference) {
      return
    }

    AppearancePreferenceStore.write(appContext, preference)
    appContext.currentActivity?.runOnUiThread {
      val activity = appContext.currentActivity
      if (activity is MainActivity) {
        activity.restartForAppearance()
      } else {
        activity?.recreate()
      }
    }
  }

  companion object {
    const val NAME = "UzhimatorAppearance"
  }
}

class UzhimatorAppearancePackage : ReactPackage {
  @Suppress("OVERRIDE_DEPRECATION")
  override fun createNativeModules(
    reactContext: ReactApplicationContext,
  ): List<NativeModule> = listOf(UzhimatorAppearanceModule(reactContext))

  @Suppress("OVERRIDE_DEPRECATION")
  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
