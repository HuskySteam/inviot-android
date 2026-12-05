package local.inviot.pvcloud;

import android.annotation.SuppressLint;
import android.app.Activity;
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
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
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

import java.util.ArrayList;
import java.util.LinkedHashMap;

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

    private ConnectivityManager cm;
    private ConnectivityManager.NetworkCallback wifiWatch;
    private Network boundWifi;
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
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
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
     * That hotspot has no internet, so current Android keeps sending the app's
     * traffic over mobile data and the inverter is never reached. While the
     * connected Wi-Fi has no working internet, tie the app to it.
     */
    private void watchWifi() {
        NetworkRequest wifi = new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build();
        wifiWatch = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onCapabilitiesChanged(Network network, NetworkCapabilities caps) {
                boolean online = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
                if (!online) {
                    boundWifi = network;
                    cm.bindProcessToNetwork(network);
                } else if (network.equals(boundWifi)) {
                    boundWifi = null;
                    cm.bindProcessToNetwork(null);
                }
            }

            @Override
            public void onLost(Network network) {
                if (network.equals(boundWifi)) {
                    boundWifi = null;
                    cm.bindProcessToNetwork(null);
                }
            }
        };
        try {
            cm.registerNetworkCallback(wifi, wifiWatch);
        } catch (RuntimeException e) {
            wifiWatch = null;
        }
    }

    // ------------------------------------------------------------- lifecycle

    @Override
    protected void onResume() {
        super.onResume();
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
            cm.bindProcessToNetwork(null);
        }
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        while (!wins.isEmpty()) {
            closeWin(wins.get(wins.size() - 1), true);
        }
        super.onDestroy();
    }
}
