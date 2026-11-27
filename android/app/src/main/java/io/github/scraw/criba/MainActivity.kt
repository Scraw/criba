package io.github.scraw.criba

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(CribaPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
