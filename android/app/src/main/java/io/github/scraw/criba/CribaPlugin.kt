package io.github.scraw.criba

import android.app.role.RoleManager
import android.content.Context
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import io.github.scraw.criba.data.AllowRow
import io.github.scraw.criba.data.CribaStore
import io.github.scraw.criba.data.FilterRow
import io.github.scraw.criba.data.HistoryRow
import io.github.scraw.criba.data.Settings
import java.util.concurrent.Executors

/** Puente entre la interfaz web y los datos nativos. Ver web/src/lib/plugin/definitions.ts. */
@CapacitorPlugin(name = "Criba")
class CribaPlugin : Plugin() {

    private val store by lazy { CribaStore(context) }
    private val io = Executors.newSingleThreadExecutor()

    private val roleManager: RoleManager?
        get() = context.getSystemService(Context.ROLE_SERVICE) as RoleManager?

    /** Ejecuta en segundo plano y responde con el resultado o con el error. */
    private fun async(call: PluginCall, block: () -> JSObject?) {
        io.execute {
            try {
                val result = block()
                if (result == null) call.resolve() else call.resolve(result)
            } catch (e: Exception) {
                call.reject(e.message ?: e.javaClass.simpleName, e)
            }
        }
    }

    // ---------- Rol de filtrado ----------

    private fun screeningState(): JSObject {
        val rm = roleManager
        val available = rm?.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING) == true
        return JSObject().apply {
            put("roleAvailable", available)
            put("roleHeld", available && rm!!.isRoleHeld(RoleManager.ROLE_CALL_SCREENING))
        }
    }

    @PluginMethod
    fun getScreeningState(call: PluginCall) = call.resolve(screeningState())

    @PluginMethod
    fun requestScreeningRole(call: PluginCall) {
        val rm = roleManager
        if (rm == null || !rm.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING) || rm.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)) {
            call.resolve(screeningState())
            return
        }
        startActivityForResult(call, rm.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING), "onRoleResult")
    }

    @ActivityCallback
    private fun onRoleResult(call: PluginCall?, @Suppress("UNUSED_PARAMETER") result: ActivityResult) {
        call?.resolve(screeningState())
    }

    // ---------- Filtros ----------

    @PluginMethod
    fun listFilters(call: PluginCall) = async(call) {
        JSObject().put("filters", JSArray(store.listFilters().map { it.toJs() }))
    }

    @PluginMethod
    fun addFilter(call: PluginCall) = async(call) {
        val digits = call.getString("digits") ?: throw IllegalArgumentException("digits")
        val action = Matcher.Action.valueOf(call.getString("action") ?: "REJECT")
        store.addFilter(digits, action, call.getString("note") ?: "").toJs()
    }

    @PluginMethod
    fun updateFilter(call: PluginCall) = async(call) {
        val id = call.num("id") ?: throw IllegalArgumentException("id")
        store.updateFilter(
            id,
            call.getString("action")?.let { Matcher.Action.valueOf(it) },
            call.getBoolean("enabled"),
            call.getString("note"),
        ).toJs()
    }

    @PluginMethod
    fun deleteFilter(call: PluginCall) = async(call) {
        store.deleteFilter(call.num("id") ?: throw IllegalArgumentException("id"))
        null
    }

    // ---------- Lista blanca ----------

    @PluginMethod
    fun listAllowlist(call: PluginCall) = async(call) {
        JSObject().put("entries", JSArray(store.listAllowlist().map { it.toJs() }))
    }

    @PluginMethod
    fun addAllowEntry(call: PluginCall) = async(call) {
        store.addAllow(call.getString("number") ?: throw IllegalArgumentException("number"), call.getString("note") ?: "").toJs()
    }

    @PluginMethod
    fun deleteAllowEntry(call: PluginCall) = async(call) {
        store.deleteAllow(call.num("id") ?: throw IllegalArgumentException("id"))
        null
    }

    // ---------- Historial ----------

    @PluginMethod
    fun listHistory(call: PluginCall) = async(call) {
        val limit = (call.getInt("limit") ?: 50).coerceIn(1, 500)
        JSObject().put("entries", JSArray(store.listHistory(limit, call.num("beforeId")).map { it.toJs() }))
    }

    @PluginMethod
    fun deleteHistoryEntries(call: PluginCall) = async(call) {
        val array = call.getArray("ids") ?: JSArray()
        val ids = (0 until array.length()).map { array.getLong(it) }
        JSObject().put("deleted", store.deleteHistory(ids))
    }

    @PluginMethod
    fun deleteHistoryBetween(call: PluginCall) = async(call) {
        val from = call.num("from") ?: throw IllegalArgumentException("from")
        val to = call.num("to") ?: throw IllegalArgumentException("to")
        JSObject().put("deleted", store.deleteHistoryBetween(from, to))
    }

    @PluginMethod
    fun clearHistory(call: PluginCall) = async(call) {
        store.clearHistory(call.getBoolean("resetCounter") ?: false)
        null
    }

    @PluginMethod
    fun getCounter(call: PluginCall) = async(call) {
        val c = store.counter()
        JSObject().put("total", c.total).put("since", c.since)
    }

    // ---------- Ajustes ----------

    @PluginMethod
    fun getSettings(call: PluginCall) = async(call) { store.settings().toJs() }

    @PluginMethod
    fun updateSettings(call: PluginCall) = async(call) {
        store.updateSettings(
            call.getString("hiddenAction")?.let { Matcher.HiddenAction.valueOf(it) },
            call.getString("language"),
            call.getString("theme"),
            call.getBoolean("onboardingDone"),
        ).toJs()
    }

    @PluginMethod
    fun simulateIncomingCall(call: PluginCall) {
        call.unavailable("Solo disponible en la demo web")
    }

    // ---------- Conversión a JSON ----------

    /**
     * PluginCall.getLong devuelve null si el número cabe en un Integer (p. ej. un id pequeño),
     * así que se lee cualquier número y se convierte a Long.
     */
    private fun PluginCall.num(name: String): Long? = (data.opt(name) as? Number)?.toLong()

    private fun FilterRow.toJs() = JSObject()
        .put("id", id).put("digits", digits).put("action", action.name)
        .put("enabled", enabled).put("note", note).put("created", created)

    private fun AllowRow.toJs() = JSObject().put("id", id).put("number", number).put("note", note).put("created", created)

    private fun HistoryRow.toJs() = JSObject()
        .put("id", id).put("time", time).put("number", number).put("rawNumber", rawNumber)
        .put("reason", reason).put("filter", filter).put("action", action.name)

    private fun Settings.toJs() = JSObject()
        .put("hiddenAction", hiddenAction.name).put("language", language)
        .put("theme", theme).put("onboardingDone", onboardingDone)
}
