package io.github.scraw.criba.data

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import io.github.scraw.criba.Matcher

data class FilterRow(val id: Long, val digits: String, val action: Matcher.Action, val enabled: Boolean, val note: String, val created: Long)
data class AllowRow(val id: Long, val number: String, val note: String, val created: Long)
data class HistoryRow(
    val id: Long,
    val time: Long,
    val number: String,
    val rawNumber: String,
    val reason: String,
    val filter: String,
    val action: Matcher.Action,
)
data class Settings(val hiddenAction: Matcher.HiddenAction, val language: String, val theme: String, val onboardingDone: Boolean)
data class Counter(val total: Long, val since: Long)

/** Acceso a datos. Lo usan el plugin (interfaz) y el servicio de filtrado (app cerrada). */
class CribaStore(context: Context) {
    private val db: SQLiteDatabase = CribaDb.get(context).writableDatabase

    // ---------- Filtros ----------

    fun listFilters(): List<FilterRow> =
        db.query("filters", null, null, null, null, null, "digits").use { c -> c.map(::filterRow) }

    fun getFilter(id: Long): FilterRow? =
        db.query("filters", null, "id = ?", arrayOf(id.toString()), null, null, null).use { c ->
            if (c.moveToFirst()) filterRow(c) else null
        }

    fun addFilter(digits: String, action: Matcher.Action, note: String): FilterRow {
        require(Matcher.isValidFilterDigits(digits)) { "INVALID_DIGITS" }
        val values = ContentValues().apply {
            put("digits", digits)
            put("action", action.name)
            put("enabled", 1)
            put("note", note)
            put("created", System.currentTimeMillis())
        }
        val id = db.insert("filters", null, values)
        require(id != -1L) { "DUPLICATE" }
        return getFilter(id)!!
    }

    fun updateFilter(id: Long, action: Matcher.Action?, enabled: Boolean?, note: String?): FilterRow {
        val values = ContentValues().apply {
            action?.let { put("action", it.name) }
            enabled?.let { put("enabled", if (it) 1 else 0) }
            note?.let { put("note", it) }
        }
        if (values.size() > 0) db.update("filters", values, "id = ?", arrayOf(id.toString()))
        return getFilter(id) ?: throw IllegalArgumentException("NOT_FOUND")
    }

    fun deleteFilter(id: Long) {
        db.delete("filters", "id = ?", arrayOf(id.toString()))
    }

    fun rules(): List<Matcher.Rule> = listFilters().map { Matcher.Rule(it.digits, it.action, it.enabled) }

    // ---------- Lista blanca ----------

    fun listAllowlist(): List<AllowRow> =
        db.query("allowlist", null, null, null, null, null, "number").use { c ->
            c.map { AllowRow(it.long("id"), it.str("number"), it.str("note"), it.long("created")) }
        }

    fun addAllow(number: String, note: String): AllowRow {
        val normalized = Matcher.normalize(number) ?: throw IllegalArgumentException("NOT_FULL_NUMBER")
        val created = System.currentTimeMillis()
        val id = db.insert(
            "allowlist",
            null,
            ContentValues().apply {
                put("number", normalized)
                put("note", note)
                put("created", created)
            },
        )
        require(id != -1L) { "DUPLICATE" }
        return AllowRow(id, normalized, note, created)
    }

    fun deleteAllow(id: Long) {
        db.delete("allowlist", "id = ?", arrayOf(id.toString()))
    }

    fun allowedNumbers(): Set<String> = listAllowlist().mapTo(HashSet()) { it.number }

    // ---------- Historial y contador ----------

    fun listHistory(limit: Int, beforeId: Long?): List<HistoryRow> {
        val (where, args) = if (beforeId != null) "id < ?" to arrayOf(beforeId.toString()) else null to null
        return db.query("history", null, where, args, null, null, "id DESC", limit.toString()).use { c ->
            c.map {
                HistoryRow(
                    it.long("id"),
                    it.long("time"),
                    it.str("number"),
                    it.str("raw_number"),
                    it.str("reason"),
                    it.str("filter"),
                    Matcher.Action.valueOf(it.str("action")),
                )
            }
        }
    }

    /** Registra una llamada filtrada y suma uno al contador, en una sola transacción. */
    fun recordScreenedCall(decision: Matcher.Decision, rawNumber: String) {
        val action = when (decision.verdict) {
            Matcher.Verdict.REJECT -> Matcher.Action.REJECT
            Matcher.Verdict.SILENCE -> Matcher.Action.SILENCE
            Matcher.Verdict.ALLOW -> return
        }
        db.beginTransaction()
        try {
            db.insert(
                "history",
                null,
                ContentValues().apply {
                    put("time", System.currentTimeMillis())
                    put("number", decision.number ?: "")
                    put("raw_number", rawNumber)
                    put("reason", if (decision.reason == Matcher.Reason.HIDDEN) "HIDDEN" else "FILTER")
                    put("filter", decision.filter ?: "")
                    put("action", action.name)
                },
            )
            val counter = counterLocked()
            putKv(KEY_COUNT, (counter.total + 1).toString())
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun deleteHistory(ids: List<Long>): Int {
        if (ids.isEmpty()) return 0
        val placeholders = ids.joinToString(",") { "?" }
        return db.delete("history", "id IN ($placeholders)", ids.map { it.toString() }.toTypedArray())
    }

    fun deleteHistoryBetween(from: Long, to: Long): Int =
        db.delete("history", "time >= ? AND time < ?", arrayOf(from.toString(), to.toString()))

    fun clearHistory(resetCounter: Boolean) {
        db.beginTransaction()
        try {
            db.delete("history", null, null)
            if (resetCounter) {
                putKv(KEY_COUNT, "0")
                putKv(KEY_SINCE, System.currentTimeMillis().toString())
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun counter(): Counter = counterLocked()

    private fun counterLocked(): Counter {
        val since = getKv(KEY_SINCE)?.toLongOrNull() ?: System.currentTimeMillis().also { putKv(KEY_SINCE, it.toString()) }
        return Counter(getKv(KEY_COUNT)?.toLongOrNull() ?: 0L, since)
    }

    // ---------- Ajustes ----------

    fun settings(): Settings = Settings(
        hiddenAction = getKv(KEY_HIDDEN)?.let { runCatching { Matcher.HiddenAction.valueOf(it) }.getOrNull() } ?: Matcher.HiddenAction.OFF,
        language = getKv(KEY_LANGUAGE) ?: "SYSTEM",
        theme = getKv(KEY_THEME) ?: "SYSTEM",
        onboardingDone = getKv(KEY_ONBOARDING) == "1",
    )

    fun updateSettings(hiddenAction: Matcher.HiddenAction?, language: String?, theme: String?, onboardingDone: Boolean?): Settings {
        hiddenAction?.let { putKv(KEY_HIDDEN, it.name) }
        language?.let { require(it in LANGUAGES) { "INVALID_LANGUAGE" }; putKv(KEY_LANGUAGE, it) }
        theme?.let { require(it in THEMES) { "INVALID_THEME" }; putKv(KEY_THEME, it) }
        onboardingDone?.let { putKv(KEY_ONBOARDING, if (it) "1" else "0") }
        return settings()
    }

    // ---------- Utilidades ----------

    private fun getKv(key: String): String? =
        db.query("kv", arrayOf("value"), "key = ?", arrayOf(key), null, null, null).use { c ->
            if (c.moveToFirst()) c.getString(0) else null
        }

    private fun putKv(key: String, value: String) {
        db.insertWithOnConflict(
            "kv",
            null,
            ContentValues().apply {
                put("key", key)
                put("value", value)
            },
            SQLiteDatabase.CONFLICT_REPLACE,
        )
    }

    private fun filterRow(c: Cursor) = FilterRow(
        c.long("id"),
        c.str("digits"),
        Matcher.Action.valueOf(c.str("action")),
        c.long("enabled") != 0L,
        c.str("note"),
        c.long("created"),
    )

    private companion object {
        const val KEY_COUNT = "counter.total"
        const val KEY_SINCE = "counter.since"
        const val KEY_HIDDEN = "settings.hiddenAction"
        const val KEY_LANGUAGE = "settings.language"
        const val KEY_THEME = "settings.theme"
        const val KEY_ONBOARDING = "settings.onboardingDone"
        val LANGUAGES = setOf("SYSTEM", "ES", "EN")
        val THEMES = setOf("SYSTEM", "LIGHT", "DARK")
    }
}

private fun Cursor.long(column: String): Long = getLong(getColumnIndexOrThrow(column))
private fun Cursor.str(column: String): String = getString(getColumnIndexOrThrow(column))
private inline fun <T> Cursor.map(transform: (Cursor) -> T): List<T> {
    val out = ArrayList<T>(count)
    while (moveToNext()) out.add(transform(this))
    return out
}
