/**
 * 現場設定（愛知県名古屋市 / 0028 鴻池組）
 * 気象観測＋警報。天気帯の末尾に鴻池組ロゴ。
 * 雨・気温・湿度・風・気圧は名古屋（51106）。
 * 予報の天気は愛知県西部（230010）。週間の最高気温は名古屋（51106）。
 * WBGT は環境省の名古屋（51106）。警報は名古屋市（2310000）。
 * 0010三菱重工（名古屋市）とは別案件。0009東海市・0017宮津市の鴻池組とも別。
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: '株式会社鴻池組',
      rental: '',
      label: '名古屋市',
      address: '愛知県名古屋市',
      locationLabel: '名古屋市'
    },
    moe: {
      gasUrl:
        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',
      point: '51106',
      fallbackPoint: '',
      pointName: '名古屋',
      alertArea: '愛知県',
      region: '05',
      prefecture: '51'
    },
    jma: {
      amedasPoint: '51106',
      /* 名古屋欠測時は最寄り大府で気温・湿度・風・雨などを補完 */
      amedasSupplementPoint: '51216',
      forecastArea: '230000',
      forecastWeatherArea: '230010',
      forecastTempPoint: '51106',
      forecastLabel: '名古屋市',
      warnArea: '230000',
      warnCity: '2310000',
      warnCityLabel: '名古屋市'
    },
    /* 名古屋市役所付近（北緯35度10.9分・東経136度54.4分） */
    geo: { lat: 35.181, lon: 136.906 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: './assets/konoike_logo.png?v=20261130',
    logoAlt: '株式会社鴻池組',
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: './assets/konoike_logo.png?v=20261130',
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
