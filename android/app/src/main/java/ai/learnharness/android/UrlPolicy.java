package ai.learnharness.android;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

final class UrlPolicy {
    private UrlPolicy() {}

    static URI https(String value) {
        try {
            URI uri = new URI(value.trim());
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                    || uri.getUserInfo() != null || uri.getPort() > 65535
                    || uri.getPort() == 0) return null;
            return uri;
        } catch (IllegalArgumentException | URISyntaxException e) {
            return null;
        }
    }

    static boolean sameOrigin(URI a, URI b) {
        if (a == null || b == null) return false;
        return a.getHost().toLowerCase(Locale.ROOT).equals(b.getHost().toLowerCase(Locale.ROOT))
                && port(a) == port(b);
    }

    private static int port(URI uri) {
        return uri.getPort() == -1 ? 443 : uri.getPort();
    }
}
