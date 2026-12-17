/**
 * 現場設定（愛知県東海市 / 0036 塩浜工業）
 * 気象観測＋警報。1920×176。0008東海市・0018 GLP名和とは別案件。
 * 市内にアメダスはない。雨・気温・湿度・風は大府（51216）。気圧の補完は名古屋（51106）。
 * 予報は愛知県西部（230010）。警報は東海市（2322200）。
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "塩浜工業",
      rental: '',
      label: "東海市",
      address: "愛知県東海市",
      locationLabel: "東海市"
    },
    moe: {
      gasUrl:
        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',
      point: "51216",
      fallbackPoint: "51106",
      pointName: "大府",
      alertArea: "愛知県",
      region: "05",
      prefecture: "51"
    },
    jma: {
      amedasPoint: "51216",
      amedasSupplementPoint: "51106",
      forecastArea: "230000",
      forecastWeatherArea: "230010",
      forecastTempPoint: "51106",
      forecastLabel: "東海市",
      warnArea: "230000",
      warnCity: "2322200",
      warnCityLabel: "東海市"
    },
    geo: { lat: 34.995, lon: 136.9433 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "./assets/logo.jpg?v=20261217",
    logoAlt: "塩浜工業",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "./assets/logo.jpg?v=20261217",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
