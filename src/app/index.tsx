import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState, type ComponentType, type Ref } from 'react';
import { BackHandler, Share, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { GAME_HTML } from '@/game/gameHtml';

// Les types de react-native-webview 14 ne se combinent pas avec ceux de React Native 0.88
// (toutes les props deviennent « never ») : on garde le composant tel quel avec un type simple.
type WebViewHandle = { injectJavaScript: (js: string) => void };
const GameWebView = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<WebViewHandle> }>;

SplashScreen.preventAutoHideAsync().catch(() => {});

// Clés localStorage : 'analyse-echecs-reglages', 'analyse-echecs-historique', 'analyse-echecs-pseudo-*'.
const PREFIX = 'analyse-echecs';
// La connexion anonyme Firebase (mode en ligne) est aussi gardée, pour revenir dans une partie après une coupure.
const keep = (k?: string) => !!k && (k.startsWith(PREFIX) || k.startsWith('firebase:'));

// Remplace le localStorage du WebView par une copie en mémoire, sauvegardée côté appli
// (AsyncStorage) : les prénoms et le réglage du son survivent à la fermeture de l'appli.
function storageShim(saved: Record<string, string>) {
  return `(function(){
  var d=${JSON.stringify(saved)};
  var post=function(m){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(m));};
  var s={
    getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null;},
    setItem:function(k,v){v=String(v);d[k]=v;post({type:'set',key:String(k),value:v});},
    removeItem:function(k){delete d[k];post({type:'remove',key:String(k)});},
    clear:function(){d={};post({type:'clear'});},
    key:function(i){return Object.keys(d)[i]||null;},
    get length(){return Object.keys(d).length;}
  };
  try{Object.defineProperty(window,'localStorage',{value:s,configurable:true});}catch(e){}
})();true;`;
}

export default function Game() {
  // Une analyse prend du temps : l'écran ne doit pas se mettre en veille pendant le calcul.
  useKeepAwake();
  const bg = '#1E1A16';
  const web = useRef<WebViewHandle>(null);
  const [saved, setSaved] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const keys = (await AsyncStorage.getAllKeys()).filter((k) => keep(k));
        const pairs = await AsyncStorage.multiGet(keys);
        const data: Record<string, string> = {};
        for (const [k, v] of pairs) if (v != null) data[k] = v;
        setSaved(data);
      } catch {
        setSaved({});
      }
    })();
  }, []);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript('window.__back&&window.__back();true;');
      return true;
    });
    return () => back.remove();
  }, []);

  const onMessage = (e: WebViewMessageEvent) => {
    let msg: { type?: string; key?: string; value?: string; text?: string };
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'set' && keep(msg.key) && typeof msg.value === 'string') {
      AsyncStorage.setItem(msg.key as string, msg.value).catch(() => {});
    } else if (msg.type === 'remove' && keep(msg.key)) {
      AsyncStorage.removeItem(msg.key as string).catch(() => {});
    } else if (msg.type === 'clear') {
      AsyncStorage.getAllKeys()
        .then((keys) => AsyncStorage.multiRemove(keys.filter((k) => keep(k))))
        .catch(() => {});
    } else if (msg.type === 'share' && typeof msg.text === 'string') {
      Share.share({ message: msg.text }).catch(() => {});
    } else if (msg.type === 'exit') {
      BackHandler.exitApp();
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: bg }]} edges={['top', 'bottom', 'left', 'right']}>
      {saved && (
        <GameWebView
          ref={web}
          style={[styles.web, { backgroundColor: bg }]}
          originWhitelist={['*']}
          source={{ html: GAME_HTML, baseUrl: '' }}
          injectedJavaScriptBeforeContentLoaded={storageShim(saved)}
          onMessage={onMessage}
          onLoadEnd={() => SplashScreen.hideAsync().catch(() => {})}
          javaScriptEnabled
          domStorageEnabled
          mediaPlaybackRequiresUserAction={false}
          textZoom={100}
          overScrollMode="never"
          bounces={false}
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures={false}
          webviewDebuggingEnabled={__DEV__}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  web: { flex: 1 },
});
