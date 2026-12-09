/**
 * 現場設定（大阪府枚方市 / 0032 西松建設株式会社）
 * 気象観測＋警報。管理画面から生成。
 * AMeDAS 62046 / 補完 62078
 * 予報 270000 / 警報 2721000
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "西松建設株式会社",
      rental: '',
      label: "枚方市",
      address: "大阪府枚方市",
      locationLabel: "枚方市"
    },
    moe: {
      gasUrl:
        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',
      point: "62046",
      fallbackPoint: "62078",
      pointName: "枚方",
      alertArea: "大阪府",
      region: "06",
      prefecture: "62"
    },
    jma: {
      amedasPoint: "62046",
      amedasSupplementPoint: "62078",
      forecastArea: "270000",
      forecastLabel: "枚方市",
      warnArea: "270000",
      warnCity: "2721000",
      warnCityLabel: "枚方市"
    },
    geo: { lat: 34.8083, lon: 135.6717 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "./assets/logo.png?v=20261209",
    logoAlt: "西松建設株式会社",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "./assets/logo.png?v=20261209",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
