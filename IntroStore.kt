package de.aniskip.app

import android.content.Context
import android.webkit.JavascriptInterface

/**
 * Speichert die Intro-Markierungen (Start/Ende/An-Aus) pro Serie+Staffel.
 * Wird als "AWStore" in die Frames der WebView eingebunden.
 */
class IntroStore(context: Context) {
    private val prefs = context.getSharedPreferences("intro", Context.MODE_PRIVATE)

    @JavascriptInterface
    fun get(key: String?): String {
        if (!valid(key)) return ""
        return prefs.getString("i:$key", "") ?: ""
    }

    @JavascriptInterface
    fun set(key: String?, value: String?) {
        if (!valid(key) || value == null || value.length > 200) return
        prefs.edit().putString("i:$key", value).apply()
    }

    private fun valid(key: String?): Boolean =
        key != null && key.length in 1..150 &&
            key.all { it.isLetterOrDigit() || it == '-' || it == '_' || it == '/' }
}
