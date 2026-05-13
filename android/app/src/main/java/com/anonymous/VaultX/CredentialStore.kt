package com.anonymous.VaultX

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

data class AutofillCredential(
    val id: String,
    val title: String,
    val username: String,
    val password: String,
    val url: String,
    val packageName: String,
    val webDomain: String
)

object CredentialStore {
    private const val FILE_NAME = "autofill_credentials.json"

    fun getFile(context: Context): File {
        return File(context.filesDir, FILE_NAME)
    }

    fun loadAll(context: Context): List<AutofillCredential> {
        val file = getFile(context)
        if (!file.exists()) return emptyList()
        val json = file.readText()
        val arr = JSONArray(json)
        val list = mutableListOf<AutofillCredential>()
        for (i in 0 until arr.length()) {
            val obj = arr.getJSONObject(i)
            list.add(
                AutofillCredential(
                    id = obj.getString("id"),
                    title = obj.getString("title"),
                    username = obj.getString("username"),
                    password = obj.getString("password"),
                    url = obj.optString("url", ""),
                    packageName = obj.optString("packageName", ""),
                    webDomain = obj.optString("webDomain", "")
                )
            )
        }
        return list
    }

    fun saveAll(context: Context, credentials: List<AutofillCredential>) {
        val arr = JSONArray()
        for (c in credentials) {
            val obj = JSONObject()
            obj.put("id", c.id)
            obj.put("title", c.title)
            obj.put("username", c.username)
            obj.put("password", c.password)
            obj.put("url", c.url)
            obj.put("packageName", c.packageName)
            obj.put("webDomain", c.webDomain)
            arr.put(obj)
        }
        getFile(context).writeText(arr.toString())
    }

    fun findByPackageName(context: Context, pkg: String): List<AutofillCredential> {
        return loadAll(context).filter { it.packageName == pkg || pkg.contains(it.packageName) }
    }

    fun findByWebDomain(context: Context, domain: String): List<AutofillCredential> {
        return loadAll(context).filter { it.webDomain.isNotEmpty() && domain.contains(it.webDomain) }
    }

    fun addOrUpdate(context: Context, credential: AutofillCredential) {
        val list = loadAll(context).toMutableList()
        val idx = list.indexOfFirst { it.id == credential.id }
        if (idx >= 0) {
            list[idx] = credential
        } else {
            list.add(credential)
        }
        saveAll(context, list)
    }

    fun delete(context: Context, id: String) {
        val list = loadAll(context).filter { it.id != id }
        saveAll(context, list)
    }
}
