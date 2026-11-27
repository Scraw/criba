package io.github.scraw.criba

/**
 * Lógica de filtros de Criba. Debe comportarse igual que web/src/lib/core/matcher.ts:
 * ambas se prueban contra shared/test-vectors.json.
 */
object Matcher {
    const val MIN_DIGITS = 3
    const val NUMBER_LENGTH = 9

    enum class Action { REJECT, SILENCE }
    enum class HiddenAction { OFF, REJECT, SILENCE }
    enum class Verdict { ALLOW, REJECT, SILENCE }
    enum class Reason { FILTER, HIDDEN, HIDDEN_OFF, ALLOWLIST, NO_MATCH, NOT_NATIONAL }

    data class Rule(val digits: String, val action: Action, val enabled: Boolean)

    data class Decision(
        val verdict: Verdict,
        val reason: Reason,
        /** Cifras del filtro que coincidió, si lo hubo. */
        val filter: String?,
        /** Número nacional de 9 cifras, o null si era oculto o no nacional. */
        val number: String?,
    )

    private val SEPARATORS = Regex("[\\s\\-.()/]")
    private val NINE_DIGITS = Regex("^\\d{9}$")

    fun isHidden(raw: String?): Boolean = raw == null || raw.isBlank()

    /** Convierte el número entrante a su forma nacional de 9 cifras, o null si no es español. */
    fun normalize(raw: String?): String? {
        if (raw == null) return null
        var s = raw.trim()
        if (s.startsWith("tel:", ignoreCase = true)) s = s.substring(4)
        s = s.replace(SEPARATORS, "")
        s = when {
            s.startsWith("+34") -> s.substring(3)
            s.startsWith("0034") -> s.substring(4)
            s.length == 11 && s.startsWith("34") -> s.substring(2)
            else -> s
        }
        return if (NINE_DIGITS.matches(s)) s else null
    }

    fun decide(raw: String?, rules: List<Rule>, allowlist: Collection<String>, hiddenAction: HiddenAction): Decision {
        if (isHidden(raw)) {
            return when (hiddenAction) {
                HiddenAction.OFF -> Decision(Verdict.ALLOW, Reason.HIDDEN_OFF, null, null)
                HiddenAction.REJECT -> Decision(Verdict.REJECT, Reason.HIDDEN, null, null)
                HiddenAction.SILENCE -> Decision(Verdict.SILENCE, Reason.HIDDEN, null, null)
            }
        }
        val number = normalize(raw) ?: return Decision(Verdict.ALLOW, Reason.NOT_NATIONAL, null, null)
        if (number in allowlist) return Decision(Verdict.ALLOW, Reason.ALLOWLIST, null, number)
        val best = rules
            .filter { it.enabled && number.startsWith(it.digits) }
            .maxByOrNull { it.digits.length }
            ?: return Decision(Verdict.ALLOW, Reason.NO_MATCH, null, number)
        val verdict = if (best.action == Action.REJECT) Verdict.REJECT else Verdict.SILENCE
        return Decision(verdict, Reason.FILTER, best.digits, number)
    }

    fun isValidFilterDigits(digits: String): Boolean =
        digits.length in MIN_DIGITS..NUMBER_LENGTH && digits.all { it in '0'..'9' }
}
