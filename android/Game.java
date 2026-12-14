package com.pinevalley.fort;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import java.io.IOException;

public class Game extends Activity {
    private WebView game;
    private static final String HOME = "https://game.local/";
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        immersive();
        game = new WebView(this);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        game.setWebChromeClient(new WebChromeClient(){
            @Override public void onReceivedTitle(WebView view, String title) {
                if ("PineFort:Landscape".equals(title)) setRequestedOrientation(6);
                if ("PineFort:Portrait".equals(title)) setRequestedOrientation(1);
            }
        });
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().split("#")[0].equals(HOME+"index.html");
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (!url.startsWith(HOME) || url.contains("..")) return null;
                String path = r.getUrl().getPath().substring(1);
                String mime = path.endsWith(".js") ? "application/javascript" :
                    path.endsWith(".css") ? "text/css" : "text/html";
                try {
                    return new WebResourceResponse(mime, "UTF-8", getAssets().open(path));
                } catch (IOException e) { return null; }
            }
        });
        setContentView(game);
        game.loadUrl(HOME+"index.html");
    }
    @Override public void onBackPressed() {
        game.evaluateJavascript("window.gameBack?.()", null);
    }
    @Override protected void onPause() {
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        immersive();
    }
    @Override protected void onDestroy() {
        game.destroy();
        super.onDestroy();
    }
}
