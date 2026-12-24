# Android WebView client

This is a client for an existing LearnHarness server, not a standalone or
offline application. It does not host the server or provide authentication.
The server must be reachable over HTTPS and protected by an independent access
gate. See `docs/development.md` for the server's browser-mode security model;
in particular, its host and same-origin checks are not user authentication.
Configure `LH_ALLOWED_HOSTS` as needed on the server.

Enter an HTTPS server URL and select **Save and connect**. The app stores the
URL on the device; edit it and select the button to switch servers. Do not put
credentials in the URL. The server origin stays in the app; off-origin HTTPS
links and capturable HTTPS new-window links open in another Android app.
Off-origin HTTP and mail links do not open. The browser and WebView do not
share cookies, so an external sign-in may not authenticate the WebView.
New-window requests without a capturable target are discarded after five
seconds. Capturable HTTPS popup targets are opened externally regardless of
whether the request was associated with a user gesture. The external launch
opens a URL, not a replay of a popup form's POST body; a popup POST can reach
its destination and then open that URL externally as a GET.

Both WebViews explicitly disable file and content URL access. The navigation
callback blocks off-origin subframe navigations it receives and leaves
same-origin frames in the WebView. Android does not call that callback for
POST requests, so it cannot guarantee blocking every off-origin subframe
navigation. `onPageStarted` is only called for main-frame loads and cannot
detect subframe POSTs. These rules do not block all third-party subresources.

Android's navigation callback is not invoked for POST requests. If a
cross-origin main-frame navigation is detected after it starts, the app stops
and discards the WebView; the request may already have reached its destination.
Similarly, the temporary, JavaScript-disabled WebView used to capture a
new-window target can begin a request before the target is detected. These
controls are not a network firewall. Access-gate redirects, browser-based
sign-in, file selection, downloads, dictation and other device integrations
have not been validated; some require separate Android integration.

## Build

Install JDK 17, Android SDK Platform 35 and Android build tools, and Gradle 8.9.
Set `ANDROID_HOME` to the SDK directory (or use Android Studio's SDK setup).
From the repository root:

```sh
cd android
gradle testDebugUnitTest
gradle assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
This project does not include a Gradle wrapper or release-signing setup.
An Android device or emulator and a reachable HTTPS server are needed to
exercise WebView behavior; unit tests do not establish device compatibility.
