/**
 * 現場設定（愛知県西尾市クリーンセンター / 0035 日本国土開発株式会社）
 * 気象観測＋警報。1920×176。
 * 一色（51271）は西尾市内の雨だけの地点。雨は一色、気温・湿度・風・気圧は名古屋（51106）。
 * 予報の天気は愛知県西部（230010）。週間の最高気温は名古屋（51106）。
 * WBGT は環境省の名古屋（51106）。警報は西尾市（2321300）。
 * 0010三菱重工・0028鴻池組・0029・0030とは別案件。
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "日本国土開発株式会社",
      rental: '',
      label: "西尾市",
      address: "愛知県西尾市クリーンセンター",
      locationLabel: "西尾市"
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
      amedasPoint: "51271",
      amedasSupplementPoint: "51106",
      forecastArea: "230000",
      forecastWeatherArea: "230010",
      forecastTempPoint: "51106",
      forecastLabel: "西尾市",
      warnArea: "230000",
      warnCity: "2321300",
      warnCityLabel: "西尾市"
    },
    /* 西尾市一色（雨雲ナウキャスト用）。雨は一色、その他の観測は名古屋 */
    geo: { lat: 34.812, lon: 137.028 },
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
