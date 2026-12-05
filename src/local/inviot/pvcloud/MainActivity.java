package local.inviot.pvcloud;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.RandomAccessFile;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Hosts the original APICloud web pages without the APICloud engine.
 *
 * The engine's model is a stack of full-screen "windows", each a web page that
 * may place further pages ("frames") on top of itself. Every page here is its
 * own WebView and talks to this class through the "__uz" bridge, which
 * shim/uzshim.js turns into the "api" object the pages expect.
 */
public class MainActivity extends Activity {

    private static final String BASE = "file:///android_asset/widget/";
    private static final String ROOT_URL = BASE + "index.html";
    private static final String ROOT_NAME = "root";
    private static final int FILL = ViewGroup.LayoutParams.MATCH_PARENT;

    private final ArrayList<Win> wins = new ArrayList<>();
    private FrameLayout stage;
    private View statusStrip;
    private FrameLayout progress;
    private TextView progressTitle;
    private TextView progressText;
    private SharedPreferences store;
    private float density;
    private boolean started;
    private boolean destroyed;

    // Stage size in CSS pixels; read from the bridge thread.
    private volatile int stageW;
    private volatile int stageH;

    private static final String ACTION_DIAG = "local.inviot.pvcloud.DIAG";
    private static final String ACTION_LOG = "local.inviot.pvcloud.LOG";
    private static final String CLOUD_TEST = "http://ms1.inverteriot.com:4567/datetime.php";
    private static final String LOCAL_TEST = "http://192.168.4.1/readdata";

    private final ExecutorService io = Executors.newCachedThreadPool();
    /** The inverter's small web server falls over when asked several things at once. */
    private final ExecutorService inverterIo = Executors.newSingleThreadExecutor();
    private ConnectivityManager cm;
    private ConnectivityManager.NetworkCallback wifiWatch;
    private volatile Network wifiNet;
    private String userAgent;
    private OnBackInvokedCallback backCallback;

    private static final class Win {
        String name;
        String url;
        FrameLayout box;
        Page page;
        final LinkedHashMap<String, Page> frames = new LinkedHashMap<>();
    }

    private static final class Page {
        Win win;
        String frameName;
        String pageParam;
        WebView web;
        boolean alive = true;
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        density = getResources().getDisplayMetrics().density;
        store = getSharedPreferences("uzstore", MODE_PRIVATE);
        cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        logFile = new File(getFilesDir(), "log.txt");
        Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, error) -> {
            log("CRASH " + android.util.Log.getStackTraceString(error));
            if (previous != null) {
                previous.uncaughtException(thread, error);
            }
        });
        log("start, Android " + Build.VERSION.RELEASE + ", " + Build.MANUFACTURER + " " + Build.MODEL);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);

        // Same blue as the pages' header bar, drawn behind the status bar.
        statusStrip = new View(this);
        statusStrip.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[] {0xFF1EB9FA, 0xFF3B8DFE}));
        root.addView(statusStrip, new FrameLayout.LayoutParams(FILL, 0, Gravity.TOP));

        stage = new FrameLayout(this);
        root.addView(stage, new FrameLayout.LayoutParams(FILL, FILL));

        root.addView(buildProgress(), new FrameLayout.LayoutParams(FILL, FILL));
        setContentView(root);
        drawBehindSystemBars();

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            applyInsets(insets);
            return insets;
        });
        stage.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
            stageW = Math.round((r - l) / density);
            stageH = Math.round((b - t) / density);
            if (!started && r > l && b > t) {
                started = true;
                // One more turn of the loop so the insets have settled.
                stage.post(() -> openWin(ROOT_NAME, ROOT_URL, "{}"));
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }
        watchWifi();
        handleShortcut(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleShortcut(intent);
    }

    // ---------------------------------------------------------------- layout

    @SuppressWarnings("deprecation")
    private void drawBehindSystemBars() {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                        WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        } else {
            int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (Build.VERSION.SDK_INT >= 26) {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            w.getDecorView().setSystemUiVisibility(flags);
        }
    }

    /** Keeps the pages clear of the status bar, cut-outs, navigation bar and keyboard. */
    @SuppressWarnings("deprecation")
    private void applyInsets(WindowInsets insets) {
        int l, t, r, b;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            l = i.left;
            t = i.top;
            r = i.right;
            b = i.bottom;
        } else {
            l = insets.getSystemWindowInsetLeft();
            t = insets.getSystemWindowInsetTop();
            r = insets.getSystemWindowInsetRight();
            b = insets.getSystemWindowInsetBottom();
        }
        FrameLayout.LayoutParams strip = (FrameLayout.LayoutParams) statusStrip.getLayoutParams();
        if (strip.height != t) {
            strip.height = t;
            statusStrip.setLayoutParams(strip);
        }
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) stage.getLayoutParams();
        if (lp.leftMargin != l || lp.topMargin != t || lp.rightMargin != r || lp.bottomMargin != b) {
            lp.setMargins(l, t, r, b);
            stage.setLayoutParams(lp);
        }
    }

    private int px(double cssPx) {
        return (int) Math.round(cssPx * density);
    }

    private View buildProgress() {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        int pad = px(20);
        card.setPadding(pad, pad, pad, pad);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xCC000000);
        bg.setCornerRadius(px(10));
        card.setBackground(bg);
        card.setMinimumWidth(px(130));

        card.addView(new ProgressBar(this));
        progressTitle = new TextView(this);
        progressTitle.setTextColor(Color.WHITE);
        progressTitle.setTextSize(15);
        progressTitle.setGravity(Gravity.CENTER);
        progressTitle.setPadding(0, px(10), 0, 0);
        card.addView(progressTitle);
        progressText = new TextView(this);
        progressText.setTextColor(0xFFDDDDDD);
        progressText.setTextSize(13);
        progressText.setGravity(Gravity.CENTER);
        card.addView(progressText);

        progress = new FrameLayout(this);
        progress.addView(card, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        progress.setVisibility(View.GONE);
        return progress;
    }

    private void showProgress(String title, String text, boolean modal) {
        progressTitle.setText(title);
        progressTitle.setVisibility(title.isEmpty() ? View.GONE : View.VISIBLE);
        progressText.setText(text);
        progressText.setVisibility(text.isEmpty() ? View.GONE : View.VISIBLE);
        progress.setClickable(modal);
        progress.setVisibility(View.VISIBLE);
        progress.bringToFront();
    }

    private void hideProgress() {
        progress.setVisibility(View.GONE);
    }

    // ----------------------------------------------------- windows and frames

    private Win findWin(String name) {
        for (Win w : wins) {
            if (w.name.equals(name)) {
                return w;
            }
        }
        return null;
    }

    private void openWin(String name, String url, String pageParam) {
        if (destroyed || name.isEmpty() || !url.startsWith(BASE)) {
            return;
        }
        Win w = findWin(name);
        if (w != null) {
            // An open window comes to the front, and reloads only for a new address.
            wins.remove(w);
            wins.add(w);
            w.box.bringToFront();
            if (!url.equals(w.url)) {
                for (Page f : new ArrayList<>(w.frames.values())) {
                    closeFrame(f);
                }
                w.url = url;
                w.page.pageParam = pageParam;
                w.page.web.loadUrl(url);
            }
            return;
        }
        log("open window " + name + " " + url.substring(BASE.length()));
        w = new Win();
        w.name = name;
        w.url = url;
        w.box = new FrameLayout(this);
        w.box.setBackgroundColor(Color.WHITE);
        w.box.setClickable(true); // touches must not reach the window underneath
        stage.addView(w.box, new FrameLayout.LayoutParams(FILL, FILL));
        w.page = newPage(w, null, url, pageParam);
        w.box.addView(w.page.web, new FrameLayout.LayoutParams(FILL, FILL));
        wins.add(w);
    }

    private void closeWin(Win w, boolean evenRoot) {
        if (w == null || !wins.contains(w)) {
            return;
        }
        if (!evenRoot && w == wins.get(0)) {
            return; // the first window stays for the life of the app
        }
        for (Page f : new ArrayList<>(w.frames.values())) {
            closeFrame(f);
        }
        log("close window " + w.name);
        destroy(w.page);
        stage.removeView(w.box);
        wins.remove(w);
    }

    /** Sizes are CSS pixels; a width or height below zero means "the rest of the window". */
    private void openFrame(Win w, String name, String url, double x, double y, double fw, double fh,
            String pageParam) {
        if (destroyed || name.isEmpty() || !url.startsWith(BASE) || !wins.contains(w)) {
            return;
        }
        log("open frame " + name + " in " + w.name + " " + url.substring(BASE.length()));
        Page old = w.frames.get(name);
        if (old != null) {
            closeFrame(old);
        }
        // A frame that reaches the edge follows it, so it shrinks with the keyboard.
        boolean toRight = fw < 0 || x + fw >= stageW - 1;
        boolean toBottom = fh < 0 || y + fh >= stageH - 1;
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                toRight ? FILL : px(fw), toBottom ? FILL : px(fh));
        lp.leftMargin = px(x);
        lp.topMargin = px(y);
        Page p = newPage(w, name, url, pageParam);
        w.frames.put(name, p);
        w.box.addView(p.web, lp);
    }

    private void closeFrame(Page p) {
        if (p == null || p.frameName == null) {
            return;
        }
        p.win.frames.remove(p.frameName);
        destroy(p);
    }

    private void destroy(Page p) {
        if (!p.alive) {
            return;
        }
        p.alive = false;
        ViewGroup parent = (ViewGroup) p.web.getParent();
        if (parent != null) {
            parent.removeView(p.web);
        }
        p.web.stopLoading();
        p.web.destroy();
    }

    private void reboot() {
        hideProgress();
        while (!wins.isEmpty()) {
            closeWin(wins.get(wins.size() - 1), true);
        }
        openWin(ROOT_NAME, ROOT_URL, "{}");
    }

    @SuppressLint("SetJavaScriptEnabled")
    @SuppressWarnings("deprecation")
    private Page newPage(Win win, String frameName, String url, String pageParam) {
        Page p = new Page();
        p.win = win;
        p.frameName = frameName;
        p.pageParam = pageParam;

        WebView web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        // The pages are bundled files that call the cloud server and the
        // inverter's own hotspot over plain HTTP, as the original engine allowed.
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    String src = m.sourceId() == null ? "" : m.sourceId();
                    log("page error " + src.substring(src.lastIndexOf('/') + 1) + ":" + m.lineNumber()
                            + " " + m.message());
                }
                return false;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                log("load failed " + shortUrl(request.getUrl().toString()) + " " + error.getDescription());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String target = request.getUrl().toString();
                if (target.startsWith(BASE)) {
                    return false;
                }
                // Only bundled pages may run inside the app; the rest goes to the browser.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                } catch (RuntimeException ignored) {
                    // nothing installed can open it
                }
                return true;
            }
        });
        if (userAgent == null) {
            userAgent = s.getUserAgentString();
        }
        web.addJavascriptInterface(new Bridge(p), "__uz");
        p.web = web;
        web.loadUrl(url);
        return p;
    }

    // ------------------------------------------------------------- JS bridge

    /** Called by shim/uzshim.js on the WebView's bridge thread. */
    private final class Bridge {
        private final Page page;

        Bridge(Page page) {
            this.page = page;
        }

        private void ui(Runnable r) {
            runOnUiThread(() -> {
                if (!destroyed && page.alive) {
                    r.run();
                }
            });
        }

        @JavascriptInterface
        public String env() {
            JSONObject o = new JSONObject();
            try {
                o.put("winName", page.win.name);
                o.put("frameName", page.frameName == null ? "" : page.frameName);
                o.put("pageParam", new JSONObject(page.pageParam == null ? "{}" : page.pageParam));
                o.put("systemVersion", Build.VERSION.RELEASE);
                o.put("deviceModel", Build.MODEL);
                o.put("deviceName", Build.MANUFACTURER + " " + Build.MODEL);
                o.put("deviceId", installId());
                o.put("appVersion", getPackageManager().getPackageInfo(getPackageName(), 0).versionName);
            } catch (Exception ignored) {
                // the page copes with missing fields
            }
            return o.toString();
        }

        @JavascriptInterface
        public int winW() {
            return stageW;
        }

        @JavascriptInterface
        public int winH() {
            return stageH;
        }

        @JavascriptInterface
        public String connType() {
            Network n = cm.getActiveNetwork();
            NetworkCapabilities c = n == null ? null : cm.getNetworkCapabilities(n);
            if (c == null) {
                return "none";
            }
            if (c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                return "wifi";
            }
            if (c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                return "ethernet";
            }
            return c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "4g" : "unknown";
        }

        @JavascriptInterface
        public String lsGet(String key) {
            return store.getString(key, null);
        }

        @JavascriptInterface
        public void lsSet(String key, String value) {
            store.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public void lsRemove(String key) {
            store.edit().remove(key).apply();
        }

        @JavascriptInterface
        public void lsClear() {
            String id = store.getString(KEY_INSTALL_ID, null);
            SharedPreferences.Editor e = store.edit().clear();
            if (id != null) {
                e.putString(KEY_INSTALL_ID, id);
            }
            e.apply();
        }

        @JavascriptInterface
        public void openWin(String name, String url, String pageParam) {
            ui(() -> MainActivity.this.openWin(name, url, pageParam));
        }

        @JavascriptInterface
        public void closeWin(String name) {
            ui(() -> MainActivity.this.closeWin(name.isEmpty() ? page.win : findWin(name), false));
        }

        @JavascriptInterface
        public void openFrame(String name, String url, double x, double y, double w, double h,
                String pageParam) {
            ui(() -> MainActivity.this.openFrame(page.win, name, url, x, y, w, h, pageParam));
        }

        @JavascriptInterface
        public void closeFrame(String name) {
            ui(() -> MainActivity.this.closeFrame(name.isEmpty() ? page : page.win.frames.get(name)));
        }

        @JavascriptInterface
        public void showProgress(String title, String text, boolean modal) {
            ui(() -> MainActivity.this.showProgress(title, text, modal));
        }

        @JavascriptInterface
        public void hideProgress() {
            ui(MainActivity.this::hideProgress);
        }

        @JavascriptInterface
        public void rebootApp() {
            ui(MainActivity.this::reboot);
        }

        /** Runs one of the page's HTTP requests natively; the answer goes to __uzHttpDone. */
        @JavascriptInterface
        public void http(int id, String method, String url, String headersJson, String body,
                int timeoutMs) {
            boolean inverter = false;
            try {
                inverter = isPrivateAddress(new URL(url).getHost());
            } catch (Exception ignored) {
                // request() reports the bad address
            }
            (inverter ? inverterIo : io).execute(() -> {
                String result = request(method, url, headersJson, body, timeoutMs);
                ui(() -> page.web.evaluateJavascript(
                        "window.__uzHttpDone&&__uzHttpDone(" + id + "," + result + ")", null));
            });
        }

        @JavascriptInterface
        public String httpSync(String method, String url, String headersJson, String body,
                int timeoutMs) {
            return request(method, url, headersJson, body, timeoutMs);
        }

        @JavascriptInterface
        public void log(String msg) {
            String where = page.frameName == null ? page.win.name : page.frameName;
            MainActivity.this.log("[" + where + "] " + (msg.length() > 300 ? msg.substring(0, 300) : msg));
        }

        @JavascriptInterface
        public void toast(String msg) {
            ui(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
        }
    }

    private static final String KEY_INSTALL_ID = "__install_id";

    private synchronized String installId() {
        String id = store.getString(KEY_INSTALL_ID, null);
        if (id == null) {
            id = java.util.UUID.randomUUID().toString();
            store.edit().putString(KEY_INSTALL_ID, id).apply();
        }
        return id;
    }

    // ------------------------------------------------------------------ back

    private void handleBack() {
        if (progress.getVisibility() == View.VISIBLE) {
            hideProgress();
        } else if (wins.size() > 1) {
            closeWin(wins.get(wins.size() - 1), false);
        } else {
            finish();
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack(); // Android 12 and older; newer versions use backCallback
    }

    // --------------------------------------------------------------- network

    /**
     * "Local" mode talks to the inverter's own Wi-Fi hotspot at 192.168.4.1.
     * That hotspot has no internet, so current Android keeps the phone's
     * traffic on mobile data. Remember the Wi-Fi network so requests to
     * private addresses can be sent over it directly.
     */
    private void watchWifi() {
        NetworkRequest wifi = new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build();
        wifiWatch = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(Network network) {
                wifiNet = network;
                log("wifi connected");
            }

            @Override
            public void onLost(Network network) {
                if (network.equals(wifiNet)) {
                    wifiNet = null;
                    log("wifi lost");
                }
            }
        };
        try {
            cm.registerNetworkCallback(wifi, wifiWatch);
        } catch (RuntimeException e) {
            wifiWatch = null;
        }
    }

    private static boolean isPrivateAddress(String host) {
        return host != null && host.matches(
                "(10\\.|192\\.168\\.|169\\.254\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)[0-9.]+");
    }

    /**
     * Performs an HTTP request for a page and returns a JSON object with
     * status, statusText, headers and body, or with error when nothing came back.
     * Doing this here instead of in the WebView keeps it clear of the browser's
     * cross-origin and local-network rules and lets it choose the Wi-Fi network.
     */
    private String request(String method, String url, String headersJson, String body, int timeoutMs) {
        JSONObject out = new JSONObject();
        HttpURLConnection c = null;
        long began = System.currentTimeMillis();
        String via = "default";
        try {
            URL u = new URL(url);
            String scheme = u.getProtocol();
            if (!"http".equals(scheme) && !"https".equals(scheme)) {
                throw new IllegalArgumentException("unsupported address");
            }
            boolean local = isPrivateAddress(u.getHost());
            Network wifi = wifiNet;
            via = local ? (wifi != null ? "wifi" : "default, no wifi") : "default";
            c = (HttpURLConnection) (local && wifi != null ? wifi.openConnection(u) : u.openConnection());
            c.setRequestMethod(method == null || method.isEmpty() ? "GET" : method.toUpperCase());
            c.setConnectTimeout(timeoutMs > 0 ? timeoutMs : 15000);
            c.setReadTimeout(timeoutMs > 0 ? timeoutMs : 30000);
            c.setUseCaches(false);
            if (userAgent != null) {
                c.setRequestProperty("User-Agent", userAgent);
            }
            if (local) {
                c.setRequestProperty("Connection", "close"); // small embedded servers handle reuse badly
            }
            JSONObject headers = new JSONObject(headersJson == null || headersJson.isEmpty() ? "{}" : headersJson);
            for (Iterator<String> it = headers.keys(); it.hasNext();) {
                String name = it.next();
                c.setRequestProperty(name, headers.getString(name));
            }
            String cookie = CookieManager.getInstance().getCookie(url);
            if (cookie != null && !cookie.isEmpty()) {
                c.setRequestProperty("Cookie", cookie);
            }
            String verb = c.getRequestMethod();
            if (body != null && !"GET".equals(verb) && !"HEAD".equals(verb)) {
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream os = c.getOutputStream()) {
                    os.write(bytes);
                }
            }

            int status = c.getResponseCode();
            StringBuilder raw = new StringBuilder();
            for (Map.Entry<String, List<String>> h : c.getHeaderFields().entrySet()) {
                if (h.getKey() == null) {
                    continue;
                }
                for (String v : h.getValue()) {
                    raw.append(h.getKey().toLowerCase()).append(": ").append(v).append("\r\n");
                    if ("set-cookie".equalsIgnoreCase(h.getKey())) {
                        CookieManager.getInstance().setCookie(url, v);
                    }
                }
            }
            InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            if (in != null) {
                byte[] chunk = new byte[8192];
                for (int n; (n = in.read(chunk)) > 0;) {
                    buf.write(chunk, 0, n);
                }
                in.close();
            }
            out.put("status", status);
            out.put("statusText", c.getResponseMessage() == null ? "" : c.getResponseMessage());
            out.put("headers", raw.toString());
            out.put("body", new String(buf.toByteArray(), charsetOf(c.getContentType())));
            String text = out.getString("body");
            log(method + " " + shortUrl(url) + " -> " + status + ", " + buf.size() + " bytes, "
                    + (System.currentTimeMillis() - began) + " ms, " + via
                    // What the inverter answered helps with faults; cloud answers hold account data.
                    + (local ? ": " + (text.length() > 200 ? text.substring(0, 200) + "..." : text) : ""));
        } catch (Exception e) {
            try {
                out.put("status", 0);
                out.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
                log(method + " " + shortUrl(url) + " FAILED after " + (System.currentTimeMillis() - began)
                        + " ms, " + via + ": " + e.getClass().getSimpleName() + ": " + e.getMessage());
            } catch (Exception ignored) {
                // cannot happen with string values
            }
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
        return out.toString();
    }

    private static Charset charsetOf(String contentType) {
        if (contentType != null) {
            int i = contentType.toLowerCase().indexOf("charset=");
            if (i >= 0) {
                String name = contentType.substring(i + 8).split(";")[0].trim().replace("\"", "");
                try {
                    return Charset.forName(name);
                } catch (RuntimeException ignored) {
                    // fall through to UTF-8
                }
            }
        }
        return StandardCharsets.UTF_8;
    }

    // ------------------------------------------------------------------- log

    private static final long LOG_LIMIT = 256 * 1024;
    private File logFile;

    /**
     * Appends a line to a small log in the app's private storage. At 256 KB the
     * file becomes log.old.txt and a new one starts, so the log never takes more
     * than about half a megabyte. Addresses are logged without their query part,
     * and request bodies not at all, so no passwords end up in it.
     */
    private synchronized void log(String line) {
        if (logFile == null) {
            return;
        }
        try {
            if (logFile.length() > LOG_LIMIT) {
                File old = new File(logFile.getParentFile(), "log.old.txt");
                old.delete();
                logFile.renameTo(old);
            }
            String stamp = new SimpleDateFormat("MM-dd HH:mm:ss.SSS", Locale.US).format(new Date());
            try (FileOutputStream os = new FileOutputStream(logFile, true)) {
                os.write((stamp + " " + line + "\n").getBytes(StandardCharsets.UTF_8));
            }
        } catch (Exception ignored) {
            // logging must never break the app
        }
    }

    private static String shortUrl(String url) {
        int q = url.indexOf('?');
        return q < 0 ? url : url.substring(0, q) + "?\u2026";
    }

    /** The last part of the log, for sharing. */
    private synchronized String logTail(int maxBytes) {
        StringBuilder sb = new StringBuilder();
        File[] parts = {new File(logFile.getParentFile(), "log.old.txt"), logFile};
        for (File part : parts) {
            try (RandomAccessFile raf = new RandomAccessFile(part, "r")) {
                long from = Math.max(0, raf.length() - maxBytes);
                raf.seek(from);
                byte[] data = new byte[(int) (raf.length() - from)];
                raf.readFully(data);
                sb.append(new String(data, StandardCharsets.UTF_8));
            } catch (Exception ignored) {
                // that part does not exist yet
            }
        }
        int cut = sb.length() - maxBytes;
        if (cut > 0) {
            int nl = sb.indexOf("\n", cut);
            sb.delete(0, nl < 0 ? cut : nl + 1);
        }
        return sb.toString();
    }

    private void handleShortcut(Intent intent) {
        if (ACTION_DIAG.equals(intent.getAction())) {
            runDiagnostics();
        } else if (ACTION_LOG.equals(intent.getAction())) {
            shareText("InvIoT log\n" + logTail(60 * 1024));
        }
    }

    private void shareText(String text) {
        startActivity(Intent.createChooser(
                new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share"));
    }

    // ----------------------------------------------------------- diagnostics

    /** "Connection test" from the app icon's long-press menu. */
    private void runDiagnostics() {
        Toast.makeText(this, "Testing connection\u2026", Toast.LENGTH_SHORT).show();
        io.execute(() -> {
            StringBuilder r = new StringBuilder();
            try {
                r.append("InvIoT ").append(getPackageManager().getPackageInfo(getPackageName(), 0).versionName);
            } catch (Exception ignored) {
                r.append("InvIoT");
            }
            r.append("\nAndroid ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT)
                    .append("), ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL);
            try {
                android.content.pm.PackageInfo wv = WebView.getCurrentWebViewPackage();
                r.append("\nWebView ").append(wv == null ? "?" : wv.versionName);
            } catch (RuntimeException ignored) {
                // not essential
            }
            r.append("\n\nDefault network: ").append(describe(cm.getActiveNetwork()));
            r.append("\nWi-Fi network: ").append(describe(wifiNet));
            r.append("\n\nCloud server\n").append(probe(CLOUD_TEST));
            r.append("\n\nInverter hotspot (192.168.4.1)\n").append(probe(LOCAL_TEST));
            String report = r.toString();
            runOnUiThread(() -> {
                if (destroyed || isFinishing()) {
                    return;
                }
                new AlertDialog.Builder(this)
                        .setTitle("Connection test")
                        .setMessage(report)
                        .setPositiveButton("Share", (d, w) -> startActivity(Intent.createChooser(
                                new Intent(Intent.ACTION_SEND).setType("text/plain")
                                        .putExtra(Intent.EXTRA_TEXT, report + "\n\n--- recent log ---\n"
                                                + logTail(40 * 1024)), "Share")))
                        .setNegativeButton("Close", null)
                        .show();
            });
        });
    }

    private String describe(Network n) {
        NetworkCapabilities c = n == null ? null : cm.getNetworkCapabilities(n);
        if (c == null) {
            return "none";
        }
        String kind = c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "Wi-Fi"
                : c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "mobile data" : "other";
        return kind + (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                ? ", internet works" : ", no internet");
    }

    private String probe(String url) {
        long t0 = System.currentTimeMillis();
        String json = request("GET", url, "{}", null, 6000);
        long ms = System.currentTimeMillis() - t0;
        try {
            JSONObject o = new JSONObject(json);
            if (o.has("error")) {
                return "FAILED after " + ms + " ms: " + o.getString("error");
            }
            String body = o.optString("body").trim();
            return "OK, HTTP " + o.getInt("status") + " in " + ms + " ms: "
                    + (body.length() > 160 ? body.substring(0, 160) + "\u2026" : body);
        } catch (Exception e) {
            return "FAILED: " + e.getMessage();
        }
    }

    // ------------------------------------------------------------- lifecycle

    @Override
    protected void onResume() {
        super.onResume();
        log("app to foreground");
        for (Win w : wins) {
            w.page.web.onResume();
            for (Page f : w.frames.values()) {
                f.web.onResume();
            }
        }
        if (!wins.isEmpty()) {
            wins.get(0).page.web.resumeTimers();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        log("app to background");
        for (Win w : wins) {
            w.page.web.onPause();
            for (Page f : w.frames.values()) {
                f.web.onPause();
            }
        }
        if (!wins.isEmpty()) {
            wins.get(0).page.web.pauseTimers(); // stops polling in every page while in the background
        }
    }

    @Override
    protected void onDestroy() {
        destroyed = true;
        if (wifiWatch != null) {
            try {
                cm.unregisterNetworkCallback(wifiWatch);
            } catch (RuntimeException ignored) {
                // already gone
            }
        }
        io.shutdownNow();
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        while (!wins.isEmpty()) {
            closeWin(wins.get(wins.size() - 1), true);
        }
        super.onDestroy();
    }
}
