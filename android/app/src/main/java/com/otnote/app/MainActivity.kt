package com.otnote.app

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import androidx.core.content.FileProvider
import java.io.File
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewFeature
import android.graphics.Color
import org.json.JSONObject

/**
 * 화면은 ot-note.html(웹과 같은 코드)을 WebView로 띄우고,
 * 웹이 못 하는 일(클립보드, 공유, 생체 인증 등)만 OTNative로 열어준다.
 */
class MainActivity : AppCompatActivity() {
    private lateinit var web: WebView
    private var pendingSave: String? = null // 저장 위치를 고르는 동안 들고 있는 백업 내용

    // 백업 파일: 사용자가 고른 곳(내 파일, Google Drive 등)에 저장하고, 고른 파일을 읽어 화면에 넘긴다
    private val createDoc = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        val text = pendingSave; pendingSave = null
        val ok = uri != null && text != null &&
            runCatching { contentResolver.openOutputStream(uri)!!.use { it.write(text.toByteArray()) } }.isSuccess
        js("window.otOnFileSaved && otOnFileSaved($ok)")
    }
    private val openDoc = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        val text = uri?.let { u -> runCatching { contentResolver.openInputStream(u)!!.use { it.readBytes().toString(Charsets.UTF_8) } }.getOrNull() }
            ?: return@registerForActivityResult
        js("window.otOnFileOpened && otOnFileOpened(${JSONObject.quote(text)})")
    }

    // 차트 사진 고르기: 화면의 <input type=file>이 열리면 갤러리·카메라를 보여 주고, 고른 사진을 화면에 넘긴다. 사진은 화면(JS) 메모리에만 있다.
    private var fileCb: ValueCallback<Array<Uri>>? = null
    private var cameraUri: Uri? = null
    private val chooseFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val cb = fileCb; fileCb = null
        val picked = if (r.resultCode == RESULT_OK) (r.data?.data ?: cameraUri) else null
        cb?.onReceiveValue(picked?.let { arrayOf(it) })
        if (picked != cameraUri) cameraFile()?.delete() // 갤러리에서 골랐으면 카메라용 임시 파일은 바로 지운다
    }
    private fun cameraFile(): File? = cameraUri?.lastPathSegment?.let { File(File(cacheDir, "charts"), it) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        // 병원판: 화면 캡처·최근 앱 미리보기에 환자 기록이 남지 않게 막는다 (개인판은 사용자 본인 메모라 두지 않는다)
        if (BuildConfig.FLAVOR == "hospital") window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
        web = WebView(this)
        setContentView(web)
        // 휴대폰이 다크 모드여도 앱은 늘 흰 배경: 상태표시줄 아이콘을 어둡게, 웹 화면 자동 어둡게 하기를 끈다
        web.setBackgroundColor(Color.parseColor("#F7F9F9"))
        WindowCompat.getInsetsController(window, web).isAppearanceLightStatusBars = true
        if (WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(web.settings, false)
        }
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, cb: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCb?.onReceiveValue(null); fileCb = cb
                val pick = Intent(Intent.ACTION_GET_CONTENT).apply { addCategory(Intent.CATEGORY_OPENABLE); type = "image/*" }
                val extras = mutableListOf<Intent>()
                runCatching { // 카메라로 바로 찍기 (병원판: FileProvider가 있을 때만)
                    val dir = File(cacheDir, "charts").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
                    val f = File(dir, "chart_${System.currentTimeMillis()}.jpg")
                    cameraUri = FileProvider.getUriForFile(this@MainActivity, "$packageName.charts", f)
                    extras += Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, cameraUri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }.onFailure { cameraUri = null }
                val chooser = Intent.createChooser(pick, "차트 사진").putExtra(Intent.EXTRA_INITIAL_INTENTS, extras.toTypedArray())
                return runCatching { chooseFile.launch(chooser); true }.getOrElse { fileCb = null; cb.onReceiveValue(null); false }
            }
        }
        web.addJavascriptInterface(Bridge(), "OTNative")
        // https 주소로 띄워야 localStorage·모듈이 정상 동작한다
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html")

        // 뒤로가기는 화면이 한 단계씩 처리한다(열린 창 닫기 → 세션 닫기 → 오늘 탭). 화면이 "exit"라고 할 때만 앱을 닫는다.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.otBack ? otBack() : 'exit'") { result ->
                    if (result?.trim('"') == "exit") {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                        isEnabled = true
                    }
                }
            }
        })
    }

    override fun onResume() {
        super.onResume()
        js("window.otOnResume && otOnResume()") // 오래 나갔다 오면 화면이 앱 잠금을 띄운다
    }

    override fun onPause() {
        js("window.otOnPause && otOnPause()")
        super.onPause()
    }

    private fun js(code: String) = web.evaluateJavascript(code, null)

    inner class Bridge {
        @JavascriptInterface
        fun copy(text: String) {
            runOnUiThread {
                getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("재활 일지", text))
            }
        }

        /** 논문 원문 같은 외부 링크를 폰 브라우저로 연다. WebView는 target=_blank를 조용히 무시한다. */
        @JavascriptInterface
        fun openUrl(url: String) = runOnUiThread {
            if (url.startsWith("http://") || url.startsWith("https://"))
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
        }

        /** 오늘 일지 글을 공유 창으로 넘긴다. 카카오톡 "나와의 채팅"이나 메모 앱을 고르면 된다. */
        @JavascriptInterface
        fun shareText(title: String, text: String) {
            val send = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, title)
                putExtra(Intent.EXTRA_TEXT, text)
            }
            runOnUiThread { startActivity(Intent.createChooser(send, "오늘 일지 보내기")) }
        }

        /** 환자·보호자용 보고서 그림(PNG base64 배열)을 사진첩에 저장하거나(share=false) 공유 창으로 넘긴다. 앱이 직접 보내지 않는다.
         *  공유는 FileProvider가 있는 병원판만 된다(개인판은 실패로 알린다). 사진첩 저장은 Android 10 이상. 결과는 otOnExport(성공, 공유). */
        @JavascriptInterface
        fun exportImages(title: String, pngsJson: String, share: Boolean) = runOnUiThread {
            val ok = runCatching {
                val arr = org.json.JSONArray(pngsJson)
                val uris = ArrayList<Uri>()
                val dir = File(cacheDir, "charts").apply { mkdirs(); listFiles()?.forEach { if (it.name.startsWith("report-")) it.delete() } }
                for (i in 0 until arr.length()) {
                    val bytes = Base64.decode(arr.getString(i), Base64.DEFAULT)
                    if (share) {
                        val f = File(dir, "report-${i + 1}.png"); f.writeBytes(bytes)
                        uris += FileProvider.getUriForFile(this@MainActivity, "$packageName.charts", f)
                    } else {
                        val v = android.content.ContentValues().apply {
                            put(MediaStore.Images.Media.DISPLAY_NAME, "$title-${i + 1}.png")
                            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                            if (Build.VERSION.SDK_INT >= 29) put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Rehab")
                        }
                        val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v)!!
                        contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
                    }
                }
                if (share) {
                    val send = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
                        type = "image/png"
                        putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
                        clipData = ClipData.newRawUri(title, uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(send, title))
                }
            }.isSuccess
            js("window.otOnExport && otOnExport($ok, $share)")
        }

        /** 지금 화면을 인쇄 창으로 넘긴다(웹 쪽 인쇄용 CSS가 보고서 쪽만 남긴다). WebView에서는 window.print()가 동작하지 않는다. */
        @JavascriptInterface
        fun printPage(title: String) = runOnUiThread {
            runCatching {
                (getSystemService(PRINT_SERVICE) as android.print.PrintManager)
                    .print(title, web.createPrintDocumentAdapter(title), null)
            }
        }

        /** 암호로 잠근 백업 파일을 사용자가 고른 곳에 저장한다. 결과는 otOnFileSaved로 알린다. */
        @JavascriptInterface
        fun saveFile(name: String, text: String) = runOnUiThread {
            pendingSave = text
            createDoc.launch(name)
        }

        /** 백업 파일을 골라 읽는다. 내용은 otOnFileOpened로 넘긴다. */
        @JavascriptInterface
        fun openFile() = runOnUiThread { openDoc.launch(arrayOf("application/json", "application/octet-stream", "text/plain")) }

        /** 지문·얼굴·화면 잠금으로 앱 잠금을 풀 수 있는 폰인지 */
        @JavascriptInterface
        fun canBiometric(): Boolean =
            BiometricManager.from(this@MainActivity).canAuthenticate(UNLOCK_WITH) == BiometricManager.BIOMETRIC_SUCCESS

        @JavascriptInterface
        fun biometric() = runOnUiThread {
            val prompt = BiometricPrompt(this@MainActivity, ContextCompat.getMainExecutor(this@MainActivity),
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        js("window.otOnBiometric && otOnBiometric(true)")
                    }
                })
            prompt.authenticate(
                BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Rehab노트 잠금 해제")
                    .setSubtitle("지문이나 화면 잠금으로 열어요")
                    .setAllowedAuthenticators(UNLOCK_WITH)
                    .build(),
            )
        }

        /** 저장할 기록을 키스토어 키로 잠근다/연다 (동기 호출). 못 열면 null. */
        @JavascriptInterface
        fun seal(text: String): String? = Vault.seal(text)

        @JavascriptInterface
        fun open(blob: String): String? = Vault.open(blob)

        /** 차트 사진(JPEG base64)을 폰 안에서 글로 바꾼다. 결과는 otOnOcr(글, 오류). 사진은 메모리에만 두고 임시 파일은 지운다. */
        @JavascriptInterface
        fun ocr(jpegBase64: String) {
            val bmp = runCatching { val b = Base64.decode(jpegBase64, Base64.DEFAULT); BitmapFactory.decodeByteArray(b, 0, b.size) }.getOrNull()
            cameraFile()?.delete(); cameraUri = null
            if (bmp == null) { js("window.otOnOcr && otOnOcr(null, 'error')"); return }
            Ocr.run(bmp) { text, err ->
                bmp.recycle()
                runOnUiThread { js("window.otOnOcr && otOnOcr(${if (text == null) "null" else JSONObject.quote(text)}, ${if (err == null) "null" else JSONObject.quote(err)})") }
            }
        }

    }

    companion object {
        private const val UNLOCK_WITH = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
    }
}
