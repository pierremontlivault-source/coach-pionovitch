import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Une seule ambiance (sombre, « vieux club d'échecs »), quel que soit le thème du téléphone.
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#1E1A16' } }} />
    </SafeAreaProvider>
  );
}
