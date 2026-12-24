package ai.learnharness.android;

import static org.junit.Assert.*;
import org.junit.Test;

public class UrlPolicyTest {
    @Test public void acceptsOnlyHttpsWithHostAndNoCredentials() {
        assertNotNull(UrlPolicy.https("https://example.com:8443/path"));
        assertNull(UrlPolicy.https("http://example.com"));
        assertNull(UrlPolicy.https("mailto:a@example.com"));
        assertNull(UrlPolicy.https("https://user:pass@example.com"));
        assertNull(UrlPolicy.https("https://example.com:99999"));
        assertNull(UrlPolicy.https("https:///path"));
    }

    @Test public void originUsesExactHostAndEffectivePort() {
        java.net.URI base = UrlPolicy.https("https://Example.com/path");
        assertTrue(UrlPolicy.sameOrigin(base, UrlPolicy.https("https://example.com:443/other")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("https://example.com:8443")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("https://example.com.evil.test")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("http://example.com")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("content://example.com/item")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("file:///data/example")));
        assertFalse(UrlPolicy.sameOrigin(base, UrlPolicy.https("mailto:user@example.com")));
        assertTrue(UrlPolicy.sameOrigin(base, UrlPolicy.https("https://example.com/frame")));
    }
}
