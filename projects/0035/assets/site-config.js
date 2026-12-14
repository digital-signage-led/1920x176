/**
 * 現場設定（大阪府門真市 / 0035 日本国土開発株式会社）
 * 気象観測＋警報。1920×176。門真市の大鉄工業（0034 / 0016）とは別案件。
 * 門真市内にアメダスはない。雨・気温・湿度・風・気圧は大阪（62078）。
 * 予報は大阪府（270000）。警報は門真市（2722300）。
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "日本国土開発株式会社",
      rental: '',
      label: "門真市",
      address: "大阪府門真市",
      locationLabel: "門真市"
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
      forecastLabel: "門真市",
      warnArea: "270000",
      warnCity: "2722300",
      warnCityLabel: "門真市"
    },
    geo: { lat: 34.739548, lon: 135.586884 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "./assets/logo.png?v=20261214",
    logoAlt: "日本国土開発株式会社",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "./assets/logo.png?v=20261214",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
