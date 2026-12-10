/**
 * 現場設定（大阪府大阪市大正区 / 0033）
 * 気象観測＋警報。管理画面から生成。
 * AMeDAS 62078
 * 予報 270000 / 警報 2710000
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "",
      rental: '',
      label: "大正区",
      address: "大阪府大阪市大正区",
      locationLabel: "大正区"
    },
    moe: {
      gasUrl:
        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',
      point: "62078",
      fallbackPoint: "",
      pointName: "大阪",
      alertArea: "大阪府",
      region: "06",
      prefecture: "62"
    },
    jma: {
      amedasPoint: "62078",
      amedasSupplementPoint: "",
      forecastArea: "270000",
      forecastWeatherArea: "270000",
      forecastTempPoint: "62078",
      forecastLabel: "大正区",
      warnArea: "270000",
      warnCity: "2710000",
      warnCityLabel: "大正区"
    },
    geo: { lat: 34.6503, lon: 135.4728 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "./assets/logo.jpg?v=20261210",
    logoAlt: "大正区",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "./assets/logo.jpg?v=20261210",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
