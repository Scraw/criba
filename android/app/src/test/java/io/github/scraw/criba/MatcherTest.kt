package io.github.scraw.criba

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

/** Mismos casos que web/src/lib/core/matcher.test.ts, leídos de shared/test-vectors.json. */
class MatcherTest {
    private val vectors: JSONObject = JSONObject(
        javaClass.classLoader!!.getResourceAsStream("test-vectors.json")!!.bufferedReader().readText(),
    )

    private fun JSONObject.optStringOrNull(key: String): String? = if (isNull(key)) null else getString(key)

    private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

    private fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }

    @Test
    fun normalize() {
        for (c in vectors.getJSONArray("normalize").objects()) {
            assertEquals(c.toString(), c.optStringOrNull("expected"), Matcher.normalize(c.getString("input")))
        }
    }

    @Test
    fun decide() {
        for (c in vectors.getJSONArray("decide").objects()) {
            val rules = c.getJSONArray("filters").objects().map {
                Matcher.Rule(it.getString("digits"), Matcher.Action.valueOf(it.getString("action")), it.getBoolean("enabled"))
            }
            val d = Matcher.decide(
                c.optStringOrNull("number"),
                rules,
                c.getJSONArray("allowlist").strings(),
                Matcher.HiddenAction.valueOf(c.getString("hiddenAction")),
            )
            val e = c.getJSONObject("expected")
            val expected = Matcher.Decision(
                Matcher.Verdict.valueOf(e.getString("verdict")),
                Matcher.Reason.valueOf(e.getString("reason")),
                e.optStringOrNull("filter"),
                e.optStringOrNull("number"),
            )
            assertEquals(c.getString("name"), expected, d)
        }
    }

    @Test
    fun validDigits() {
        for (c in vectors.getJSONArray("range").objects()) {
            assertEquals(c.getString("digits"), !c.isNull("from"), Matcher.isValidFilterDigits(c.getString("digits")))
        }
    }
}
