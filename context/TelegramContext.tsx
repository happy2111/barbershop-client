'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface TelegramContextType {
  webApp?: TelegramWebApp;
  user?: TelegramUser;
  initData: string;
  isFullscreen: boolean;
  topInset: number;
}


const TelegramContext = createContext<TelegramContextType>({
  isFullscreen: false,
  topInset: 0,
  initData: '' });

export const TelegramProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<TelegramContextType>({
    initData: '',
    isFullscreen: false,
    topInset: 0,
  });

  useEffect(() => {
    const tg = window?.Telegram?.WebApp;
    if (!tg) return;

    const isTelegram =
      Boolean(tg.initData) ||
      (Boolean(tg.platform) && tg.platform !== 'unknown');

    if (isTelegram) {
      tg.ready();
      tg.expand();

      if (
        !tg.isFullscreen &&
        typeof tg.requestFullscreen === 'function' &&
        (!tg.isVersionAtLeast || tg.isVersionAtLeast('8.0'))
      ) {
        try {
          tg.requestFullscreen();
        } catch (error) {
          console.warn('Telegram requestFullscreen failed:', error);
        }
      }
    }

    const updateLayout = () => {
      const isFullscreen = isTelegram && Boolean(tg.isFullscreen);
      const topInset = isFullscreen
        ? (tg.contentSafeAreaInset?.top ?? tg.safeAreaInset?.top ?? 0)
        : 0;

      setData({
        webApp: tg,
        user: tg.initDataUnsafe?.user,
        initData: tg.initData,
        isFullscreen,
        topInset,
      });

      const rootStyle = document.documentElement.style;
      rootStyle.setProperty('--tg-safe-top', `${topInset}px`);
      rootStyle.setProperty('--tg-extra-top', isFullscreen ? '25px' : '0px');
      rootStyle.setProperty('--tg-sidebar-extra-top', isFullscreen ? '35px' : '0px');
      rootStyle.setProperty('--tg-navbar-top', isFullscreen ? '50px' : '8px');
    };

    updateLayout();

    const events = [
      'viewportChanged',
      'fullscreenChanged',
      'safeAreaChanged',
      'contentSafeAreaChanged',
    ];
    events.forEach((event) => tg.onEvent?.(event, updateLayout));

    return () => {
      events.forEach((event) => tg.offEvent?.(event, updateLayout));
    };
  }, []);

  return (
    <TelegramContext.Provider value={data}>
      {children}
    </TelegramContext.Provider>
  );
};

export const useTelegram = () => useContext(TelegramContext);