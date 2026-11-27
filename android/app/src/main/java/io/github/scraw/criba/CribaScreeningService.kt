package io.github.scraw.criba

import android.telecom.Call
import android.telecom.CallScreeningService
import android.telecom.TelecomManager
import android.util.Log
import io.github.scraw.criba.data.CribaStore
import java.util.concurrent.Executors

/**
 * Android llama a este servicio en cada llamada entrante de un número que no está en la agenda,
 * siempre que Criba tenga el rol de filtrado de llamadas. Funciona con la app cerrada.
 */
class CribaScreeningService : CallScreeningService() {

    override fun onScreenCall(callDetails: Call.Details) {
        if (callDetails.callDirection != Call.Details.DIRECTION_INCOMING) {
            respondToCall(callDetails, CallResponse.Builder().build())
            return
        }
        // La base de datos se lee fuera del hilo principal; Android da unos segundos para responder.
        executor.execute {
            val response = try {
                screen(callDetails)
            } catch (e: Exception) {
                Log.e(TAG, "Error al filtrar; se deja pasar la llamada", e)
                CallResponse.Builder().build()
            }
            respondToCall(callDetails, response)
        }
    }

    private fun screen(details: Call.Details): CallResponse {
        val store = CribaStore(this)
        val raw = rawNumber(details)
        val decision = Matcher.decide(raw, store.rules(), store.allowedNumbers(), store.settings().hiddenAction)
        val response = when (decision.verdict) {
            Matcher.Verdict.ALLOW -> CallResponse.Builder().build()
            Matcher.Verdict.REJECT -> CallResponse.Builder()
                .setDisallowCall(true)
                .setRejectCall(true)
                .setSkipCallLog(true)
                .setSkipNotification(true)
                .build()
            Matcher.Verdict.SILENCE -> CallResponse.Builder()
                .setSilenceCall(true)
                .build()
        }
        if (decision.verdict != Matcher.Verdict.ALLOW) store.recordScreenedCall(decision, raw ?: "")
        return response
    }

    /** Número tal como llega, o null si la llamada es de número oculto, privado o desconocido. */
    private fun rawNumber(details: Call.Details): String? {
        if (details.handlePresentation != TelecomManager.PRESENTATION_ALLOWED) return null
        return details.handle?.schemeSpecificPart?.takeIf { it.isNotBlank() }
    }

    private companion object {
        const val TAG = "CribaScreening"
        val executor = Executors.newSingleThreadExecutor()
    }
}
