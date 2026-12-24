package ai.learnharness.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Toast;

import java.net.URI;
import java.util.HashSet;
import java.util.Set;

public final class MainActivity extends Activity {
    private LinearLayout layout;
    private EditText address;
    private WebView web;
    private URI origin;
    private final Set<WebView> popups = new HashSet<>();

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        address = new EditText(this);
        address.setSingleLine(true);
        address.setHint("https://your-server");
        address.setText(getPreferences(MODE_PRIVATE).getString("server", ""));
        layout.addView(address);
        Button connect = new Button(this);
        connect.setText("Save and connect");
        connect.setOnClickListener(v -> connect());
        layout.addView(connect);
        setContentView(layout);
        if (UrlPolicy.https(address.getText().toString()) != null) connect();
    }

    private void connect() {
        String value = address.getText().toString().trim();
        URI selected = UrlPolicy.https(value);
        if (selected == null) {
            Toast.makeText(this, "Enter a valid HTTPS server URL", Toast.LENGTH_LONG).show();
            return;
        }
        getPreferences(MODE_PRIVATE).edit().putString("server", value).apply();
        discardWeb();
        origin = selected;
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setSupportMultipleWindows(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                URI target = UrlPolicy.https(request.getUrl().toString());
                if (!request.isForMainFrame()) return !UrlPolicy.sameOrigin(origin, target);
                if (UrlPolicy.sameOrigin(origin, target)) return false;
                if (target != null) openExternal(target);
                return true;
            }

            @Override public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (!UrlPolicy.sameOrigin(origin, UrlPolicy.https(url))) {
                    view.stopLoading();
                    if (web == view) {
                        discardWeb();
                        Toast.makeText(MainActivity.this, "Navigation left the server; reconnect to continue.", Toast.LENGTH_LONG).show();
                    }
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean dialog, boolean userGesture, Message resultMsg) {
                WebView capture = new WebView(MainActivity.this);
                popups.add(capture);
                capture.getSettings().setJavaScriptEnabled(false);
                capture.getSettings().setAllowFileAccess(false);
                capture.getSettings().setAllowContentAccess(false);
                capture.setWebViewClient(new WebViewClient() {
                    private boolean finished;
                    private void captureTarget(WebView popup, String url) {
                        if (finished || !popups.contains(popup) || "about:blank".equals(url)) return;
                        finished = true;
                        popup.stopLoading();
                        URI target = UrlPolicy.https(url);
                        if (target != null) openExternal(target);
                        layout.post(() -> discardPopup(popup));
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView popup, WebResourceRequest request) {
                        if (request.isForMainFrame()) captureTarget(popup, request.getUrl().toString());
                        return true;
                    }
                    @Override public void onPageStarted(WebView popup, String url, Bitmap favicon) {
                        captureTarget(popup, url);
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(capture);
                resultMsg.sendToTarget();
                layout.postDelayed(() -> discardPopup(capture), 5000);
                return true;
            }
        });
        layout.addView(web, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        web.loadUrl(selected.toString());
    }

    private void openExternal(URI target) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(target.toString()))
                    .addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app can open this link", Toast.LENGTH_LONG).show();
        }
    }

    private void discardWeb() {
        if (web == null) return;
        WebView old = web;
        web = null;
        old.stopLoading();
        layout.removeView(old);
        old.destroy();
        for (WebView popup : new HashSet<>(popups)) discardPopup(popup);
    }

    private void discardPopup(WebView popup) {
        if (!popups.remove(popup)) return;
        popup.stopLoading();
        popup.destroy();
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        discardWeb();
        super.onDestroy();
    }
}
