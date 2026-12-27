import { useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { playerDocument } from './model.mjs';
import { useTheme } from '../../theme';

const referrer = 'https://seventhreehub.github.io/seventhree-hub/featured.html';

export default function Player({ post }) {
  const { styles } = useTheme();
  const [failed, setFailed] = useState(false);
  if (failed) return <Text accessibilityRole="alert" style={styles.cardSub}>The player could not start. Open the original below.</Text>;
  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{ html: playerDocument(post), baseUrl: referrer }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={request => request.url === 'about:blank' || request.url === referrer
          || (request.isTopFrame === false && /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}(?:\?|$)/.test(request.url))}
        onError={() => setFailed(true)}
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
        sharedCookiesEnabled={false}
        thirdPartyCookiesEnabled={false}
        incognito
        setSupportMultipleWindows={false}
        domStorageEnabled
        allowFileAccess={false}
        javaScriptCanOpenWindowsAutomatically={false}
        accessibilityLabel={post.format === 'youtube' ? 'YouTube video player' : 'Instagram player'}
      />
    </View>
  );
}
