package de.aniskip.app

import android.content.Context
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Domain-basierter Werbe-/Tracker-Blocker.
 *  - assets/blocklist.txt: eingebaute Liste (blockt auch alle Subdomains)
 *  - hosts-Datei von StevenBlack: wird beim Start geladen und alle 7 Tage aktualisiert
 */
object AdBlocker {
    private const val HOSTS_URL = "https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts"
    private const val MAX_AGE_MS = 7L * 24 * 60 * 60 * 1000

    /** Diese Domains (inkl. Subdomains) werden nie blockiert und dürfen als Hauptseite geladen werden. */
    val ALLOWED_TOP = listOf("aniworld.to", "s.to")

    private val WS = Regex("\\s+")

    @Volatile private var suffixSet: Set<String> = emptySet()
    @Volatile private var exactSet: Set<String> = emptySet()
    @Volatile private var started = false

    fun start(context: Context) {
        if (started) return
        started = true

        val bundled = HashSet<String>()
        context.assets.open("blocklist.txt").bufferedReader().useLines { parse(it, bundled) }
        suffixSet = bundled

        thread(name = "adblock-update") {
            val file = File(context.filesDir, "hosts.txt")
            try {
                if (!file.exists() || System.currentTimeMillis() - file.lastModified() > MAX_AGE_MS) {
                    download(file)
                }
            } catch (_: Exception) {
            }
            try {
                if (file.exists()) {
                    val set = HashSet<String>(100_000)
                    file.bufferedReader().useLines { parse(it, set) }
                    exactSet = set
                }
            } catch (_: Exception) {
            }
        }
    }

    fun isAllowedTop(host: String): Boolean {
        val h = host.lowercase()
        return ALLOWED_TOP.any { h == it || h.endsWith(".$it") }
    }

    fun isBlocked(host: String): Boolean {
        if (isAllowedTop(host)) return false
        var h = host.lowercase()
        if (h in exactSet) return true
        val suffixes = suffixSet
        while (true) {
            if (h in suffixes) return true
            val dot = h.indexOf('.')
            if (dot < 0) return false
            h = h.substring(dot + 1)
            if (!h.contains('.')) return false // nackte TLD nie prüfen
        }
    }

    fun emptyResponse(): WebResourceResponse =
        WebResourceResponse("text/plain", "UTF-8", ByteArrayInputStream(ByteArray(0)))

    private fun download(target: File) {
        val tmp = File(target.parentFile, "hosts.tmp")
        val conn = URL(HOSTS_URL).openConnection() as HttpURLConnection
        try {
            conn.connectTimeout = 10_000
            conn.readTimeout = 20_000
            conn.inputStream.use { input -> tmp.outputStream().use { input.copyTo(it) } }
        } finally {
            conn.disconnect()
        }
        if (tmp.length() > 10_000) {
            target.delete()
            tmp.renameTo(target)
        } else {
            tmp.delete()
        }
    }

    private fun parse(lines: Sequence<String>, out: MutableSet<String>) {
        for (raw in lines) {
            val line = raw.substringBefore('#').trim()
            if (line.isEmpty()) continue
            val parts = line.split(WS)
            val host = (if (parts.size >= 2) parts[1] else parts[0]).lowercase()
            if (host.contains('.') && host != "0.0.0.0") out.add(host)
        }
    }
}
