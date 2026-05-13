package com.anonymous.VaultX

import android.app.assist.AssistStructure
import android.app.assist.AssistStructure.ViewNode
import android.content.Context
import android.os.Build
import android.os.CancellationSignal
import android.service.autofill.Dataset
import android.service.autofill.FillCallback
import android.service.autofill.FillContext
import android.service.autofill.FillRequest
import android.service.autofill.FillResponse
import android.service.autofill.SaveCallback
import android.service.autofill.SaveInfo
import android.service.autofill.SaveRequest
import android.service.autofill.UserData
import android.view.autofill.AutofillId
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import java.net.URI

@RequiresApi(Build.VERSION_CODES.O)
class VaultxAutofillService : android.service.autofill.AutofillService() {

    override fun onFillRequest(
        request: FillRequest,
        cancellationSignal: CancellationSignal,
        callback: FillCallback
    ) {
        val context: Context = this
        val fillContexts = request.fillContexts
        val structure = fillContexts.lastOrNull()?.structure ?: run {
            callback.onSuccess(null)
            return
        }

        val focusedId = structure.windowNodeAt(0)?.let { node ->
            findFocusedId(node)
        }

        val packageName = structure.activityComponent?.packageName ?: ""
        val webDomains = extractWebDomains(structure)

        val credentials = mutableListOf<AutofillCredential>()
        if (webDomains.isNotEmpty()) {
            for (domain in webDomains) {
                credentials.addAll(CredentialStore.findByWebDomain(context, domain))
            }
        }
        if (credentials.isEmpty()) {
            credentials.addAll(CredentialStore.findByPackageName(context, packageName))
        }
        if (credentials.isEmpty()) {
            credentials.addAll(CredentialStore.loadAll(context))
        }

        if (credentials.isEmpty() || focusedId == null) {
            callback.onSuccess(null)
            return
        }

        val usernameIds = mutableListOf<AutofillId>()
        val passwordIds = mutableListOf<AutofillId>()

        extractFillableFields(structure, usernameIds, passwordIds)

        if (passwordIds.isEmpty()) {
            callback.onSuccess(null)
            return
        }

        val datasets = mutableListOf<Dataset>()
        for (cred in credentials) {
            val usernameId = usernameIds.firstOrNull()
            val passwordId = passwordIds.firstOrNull()
            if (passwordId == null) continue

            val dataset = newDatasetBuilder(context, cred.title)
            if (usernameId != null && cred.username.isNotEmpty()) {
                dataset.setValue(
                    usernameId,
                    AutofillValue.forText(cred.username),
                    RemoteViews(packageName, android.R.layout.simple_list_item_1)
                )
            }
            dataset.setValue(
                passwordId,
                AutofillValue.forText(cred.password),
                RemoteViews(packageName, android.R.layout.simple_list_item_1)
            )
            datasets.add(dataset.build())
        }

        val saveFields = mutableMapOf<AutofillId, Int>()
        for (id in usernameIds) saveFields[id] = SaveInfo.SAVE_DATA_TYPE_USERNAME
        for (id in passwordIds) saveFields[id] = SaveInfo.SAVE_DATA_TYPE_PASSWORD

        val saveInfo = SaveInfo.Builder(
            SaveInfo.SAVE_DATA_TYPE_USERNAME or SaveInfo.SAVE_DATA_TYPE_PASSWORD,
            (usernameIds + passwordIds).toTypedArray()
        ).build()

        val response = FillResponse.Builder()
            .setSaveInfo(saveInfo)
            .apply {
                for (ds in datasets) addDataset(ds)
            }
            .build()

        callback.onSuccess(response)
    }

    override fun onSaveRequest(request: SaveRequest, callback: SaveCallback) {
        val context: Context = this
        val structure = request.fillContexts.lastOrNull()?.structure ?: run {
            callback.onSuccess()
            return
        }

        val usernameFields = mutableListOf<String>()
        val passwordFields = mutableListOf<String>()
        var packageName = ""
        var webDomain = ""

        extractSavedValues(structure, usernameFields, passwordFields)

        packageName = structure.activityComponent?.packageName ?: ""

        val webDomains = extractWebDomains(structure)
        if (webDomains.isNotEmpty()) webDomain = webDomains.first()

        val username = usernameFields.firstOrNull() ?: ""
        val password = passwordFields.firstOrNull() ?: ""
        val title = webDomain.ifEmpty { packageName }

        if (username.isNotEmpty() && password.isNotEmpty()) {
            val cred = AutofillCredential(
                id = "${System.currentTimeMillis()}",
                title = title,
                username = username,
                password = password,
                url = "",
                packageName = packageName,
                webDomain = webDomain
            )
            CredentialStore.addOrUpdate(context, cred)
        }

        callback.onSuccess()
    }

    private fun findFocusedId(node: AssistStructure.WindowNode): AutofillId? {
        return findFocusedInNode(node.rootViewNode)
    }

    private fun findFocusedInNode(node: ViewNode): AutofillId? {
        if (node.isFocused && node.autofillId != null) return node.autofillId
        for (i in 0 until node.childCount) {
            val found = findFocusedInNode(node.getChildAt(i))
            if (found != null) return found
        }
        return null
    }

    private fun extractFillableFields(
        node: ViewNode,
        usernameIds: MutableList<AutofillId>,
        passwordIds: MutableList<AutofillId>
    ) {
        val hint = node.autofillHints?.joinToString(" ") { it.lowercase() } ?: ""
        val id = node.autofillId ?: return
        val isText = node.autofillType?.let { it == AutofillValue.TYPE_TEXT } ?: false

        if (!isText && node.inputType == 0) return

        val isPassword = node.isPassword ||
                hint.contains("password") ||
                hint.contains("pwd") ||
                (node.inputType and 128) != 0 // InputType.TYPE_TEXT_VARIATION_PASSWORD

        val isUsername = !isPassword && (
                hint.contains("username") ||
                hint.contains("email") ||
                hint.contains("login") ||
                hint.contains("user") ||
                hint.contains("mail")
                )

        if (isPassword) passwordIds.add(id)
        if (isUsername) usernameIds.add(id)

        for (i in 0 until node.childCount) {
            extractFillableFields(node.getChildAt(i), usernameIds, passwordIds)
        }
    }

    private fun extractSavedValues(
        node: ViewNode,
        usernames: MutableList<String>,
        passwords: MutableList<String>
    ) {
        val value = node.autofillValue?.textValue?.toString() ?: ""
        if (value.isEmpty()) {
            for (i in 0 until node.childCount) {
                extractSavedValues(node.getChildAt(i), usernames, passwords)
            }
            return
        }
        val hint = node.autofillHints?.joinToString(" ") { it.lowercase() } ?: ""
        if (node.isPassword || hint.contains("password") || hint.contains("pwd")) {
            passwords.add(value)
        } else if (hint.contains("username") || hint.contains("email") || hint.contains("login")) {
            usernames.add(value)
        }
        for (i in 0 until node.childCount) {
            extractSavedValues(node.getChildAt(i), usernames, passwords)
        }
    }

    private fun extractWebDomains(structure: AssistStructure): List<String> {
        val domains = mutableListOf<String>()
        val nodes = structure.windowNodeAt(0)?.rootViewNode ?: return domains
        extractDomains(nodes, domains)
        return domains.distinct()
    }

    private fun extractDomains(node: ViewNode, domains: MutableList<String>) {
        if (node.text != null && node.text.toString().contains("://")) {
            try {
                val uri = URI(node.text.toString())
                uri.host?.let { domains.add(it) }
            } catch (_: Exception) {}
        }
        for (i in 0 until node.childCount) {
            extractDomains(node.getChildAt(i), domains)
        }
    }

    private fun newDatasetBuilder(context: Context, label: String): Dataset.Builder {
        val title = RemoteViews(packageName, android.R.layout.simple_list_item_1)
        title.setTextViewText(android.R.id.text1, label)
        return Dataset.Builder(title)
    }
}
