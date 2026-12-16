import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {useEffect, useState} from 'react';
import {Provider} from 'react-redux';
import {store} from 'store';
import {onLocaleChange} from 'utils/localize';
import HiveApp from './HiveApp';
import {Chain, ChainContext} from './context/multichain.context';
import {OrientationProvider} from './context/orientation.context';
import {TabProvider} from './context/tab.context';
import {Theme, ThemeContext} from './context/theme.context';
import {KeychainStorageKeyEnum} from './enums/keychainStorageKey.enum';

export default () => {
  const [chain, setChain] = useState<Chain>();
  const [theme, setTheme] = useState<Theme>();
  const [ready, setReady] = useState(false);
  const [localeKey, setLocaleKey] = useState(0);
  useEffect(() => {
    init();
  }, []);

  useEffect(() => {
    const unsubscribe = onLocaleChange(() => {
      // bump key to rerender everything
      setLocaleKey((prev) => prev + 1);
    });

    return unsubscribe;
  }, []);

  const init = async () => {
    const [activeTheme, activeChain] = await Promise.all([
      AsyncStorage.getItem(KeychainStorageKeyEnum.ACTIVE_THEME),
      AsyncStorage.getItem(KeychainStorageKeyEnum.ACTIVE_CHAIN),
    ]);

    setTheme(activeTheme === Theme.LIGHT ? Theme.LIGHT : Theme.DARK);
    setChain(__DEV__ && activeChain === Chain.EVM ? Chain.EVM : Chain.HIVE);
    setReady(true);
  };

  useEffect(() => {
    if (chain) AsyncStorage.setItem(KeychainStorageKeyEnum.ACTIVE_CHAIN, chain);
  }, [chain]);

  useEffect(() => {
    if (theme) AsyncStorage.setItem(KeychainStorageKeyEnum.ACTIVE_THEME, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((oldTheme) => {
      return oldTheme === Theme.DARK ? Theme.LIGHT : Theme.DARK;
    });
  };

  if (ready && chain && theme)
    return (
      <ThemeContext.Provider
        value={{theme, setTheme, toggleTheme}}
        key={localeKey}>
        <ChainContext.Provider value={{chain, setChain}}>
          <OrientationProvider>
            <TabProvider>
              <Provider store={store}>
                <HiveApp />
              </Provider>
            </TabProvider>
          </OrientationProvider>
        </ChainContext.Provider>
      </ThemeContext.Provider>
    );
  else return null;
};
