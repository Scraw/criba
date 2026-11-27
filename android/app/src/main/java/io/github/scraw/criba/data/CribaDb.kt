package io.github.scraw.criba.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/** Base de datos local de Criba. Sin red: todo se queda en el teléfono. */
class CribaDb private constructor(context: Context) :
    SQLiteOpenHelper(context.applicationContext, NAME, null, VERSION) {

    override fun onConfigure(db: SQLiteDatabase) {
        db.enableWriteAheadLogging()
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """CREATE TABLE filters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                digits TEXT NOT NULL UNIQUE,
                action TEXT NOT NULL,
                enabled INTEGER NOT NULL DEFAULT 1,
                note TEXT NOT NULL DEFAULT '',
                created INTEGER NOT NULL)""",
        )
        db.execSQL(
            """CREATE TABLE allowlist (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                number TEXT NOT NULL UNIQUE,
                note TEXT NOT NULL DEFAULT '',
                created INTEGER NOT NULL)""",
        )
        db.execSQL(
            """CREATE TABLE history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                time INTEGER NOT NULL,
                number TEXT NOT NULL,
                raw_number TEXT NOT NULL,
                reason TEXT NOT NULL,
                filter TEXT NOT NULL,
                action TEXT NOT NULL)""",
        )
        db.execSQL("CREATE INDEX history_time ON history(time)")
        db.execSQL("CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // Versión 1: sin migraciones todavía.
    }

    companion object {
        private const val NAME = "criba.db"
        private const val VERSION = 1

        @Volatile private var instance: CribaDb? = null

        fun get(context: Context): CribaDb =
            instance ?: synchronized(this) { instance ?: CribaDb(context).also { instance = it } }
    }
}
