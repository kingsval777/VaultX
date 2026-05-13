package com.anonymous.VaultX

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableNativeArray
import com.facebook.react.bridge.WritableNativeMap
import com.facebook.react.bridge.Promise

class AutofillModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AutofillModule"

    @ReactMethod
    fun saveCredential(data: ReadableMap, promise: Promise) {
        try {
            val context = reactApplicationContext
            val cred = AutofillCredential(
                id = data.getString("id") ?: "${System.currentTimeMillis()}",
                title = data.getString("title") ?: "",
                username = data.getString("username") ?: "",
                password = data.getString("password") ?: "",
                url = data.getString("url") ?: "",
                packageName = data.getString("packageName") ?: "",
                webDomain = data.getString("webDomain") ?: ""
            )
            CredentialStore.addOrUpdate(context, cred)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("AUTOFILL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun deleteCredential(id: String, promise: Promise) {
        try {
            CredentialStore.delete(reactApplicationContext, id)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("AUTOFILL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getAllCredentials(promise: Promise) {
        try {
            val list = CredentialStore.loadAll(reactApplicationContext)
            val arr = WritableNativeArray()
            for (cred in list) {
                val map = WritableNativeMap()
                map.putString("id", cred.id)
                map.putString("title", cred.title)
                map.putString("username", cred.username)
                map.putString("password", cred.password)
                map.putString("url", cred.url)
                map.putString("packageName", cred.packageName)
                map.putString("webDomain", cred.webDomain)
                arr.pushMap(map)
            }
            promise.resolve(arr)
        } catch (e: Exception) {
            promise.reject("AUTOFILL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun clearAll(promise: Promise) {
        try {
            CredentialStore.saveAll(reactApplicationContext, emptyList())
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("AUTOFILL_ERROR", e.message, e)
        }
    }
}
