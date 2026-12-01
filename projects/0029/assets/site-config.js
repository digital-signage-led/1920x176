/**
 * 現場設定（愛知県名古屋市 / 0029 TOKAI IMPRO CONSTRUCTION）
 * 気象観測＋警報。天気帯の末尾にロゴ。
 * 主地点は名古屋（51106）。欠測時は最寄り大府（51216）で気温・湿度・風・雨などを補完。
 * 予報の天気は愛知県西部（230010）。週間の最高気温は名古屋（51106）。
 * WBGT は環境省の名古屋（51106）。警報は名古屋市（2310000）。
 * 0010三菱重工・0028鴻池組（名古屋市）とは別案件。
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "TOKAI IMPRO CONSTRUCTION",
      rental: '',
      label: "名古屋市",
      address: "愛知県名古屋市",
      locationLabel: "名古屋市"
    },
    moe: {
      gasUrl:
        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',
      point: "51106",
      fallbackPoint: "",
      pointName: "名古屋",
      alertArea: "愛知県",
      region: "05",
      prefecture: "51"
    },
    jma: {
      amedasPoint: "51106",
      amedasSupplementPoint: "51216",
      forecastArea: "230000",
      forecastWeatherArea: "230010",
      forecastTempPoint: "51106",
      forecastLabel: "名古屋市",
      warnArea: "230000",
      warnCity: "2310000",
      warnCityLabel: "名古屋市"
    },
    geo: { lat: 35.181, lon: 136.906 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "./assets/logo.jpg?v=20261201",
    logoAlt: "TOKAI IMPRO CONSTRUCTION",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "./assets/logo.jpg?v=20261201",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
