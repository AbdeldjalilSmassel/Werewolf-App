import { registerRootComponent } from 'expo';
import { enableFreeze } from 'react-native-screens';
import App from './App';

// Prevent off-screen routes in the native stack from re-rendering in JS
// whenever shared context state updates (big win on setup & gameplay taps).
enableFreeze(true);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App)
// and also ensures the environment is set up appropriately whether the
// app is running in Expo Go or a native build.
registerRootComponent(App);
