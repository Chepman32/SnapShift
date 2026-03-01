/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import App from './App';
import { name as appName } from './app.json';

Feather.loadFont();

AppRegistry.registerComponent(appName, () => App);
