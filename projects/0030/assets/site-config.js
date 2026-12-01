/**
 * 現場設定（愛知県一宮市 / 0030 株式会社安藤・間）
 * 気象観測＋警報。管理画面から生成。
 * AMeDAS 51011 / 補完 51106
 * 予報 230010 / 警報 2320300
 */
(function (global) {
  'use strict';

  var cfg = {
    site: {
      customer: "株式会社安藤・間",
      rental: '',
      label: "一宮市",
      address: "愛知県一宮市",
      locationLabel: "一宮市"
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
      amedasPoint: "51011",
      amedasSupplementPoint: "51106",
      forecastArea: "230000",
      forecastWeatherArea: "230010",
      forecastTempPoint: "51106",
      forecastLabel: "一宮市",
      warnArea: "230000",
      warnCity: "2320300",
      warnCityLabel: "一宮市"
    },
    geo: { lat: 35.304, lon: 136.803 },
    timeZone: 'Asia/Tokyo',
    refreshMs: 60000,
    footSource: '出典：気象庁・環境省データ'
  };

  global.SignageConfig = cfg;

  global.SIGNAGE_CONFIG = {
    logoSrc: "",
    logoAlt: "株式会社安藤・間",
    logoPanelBg: '#ffffff',
    logoCorpSrc: '',
    logoCorpAlt: '',
    footLogoSrc: "",
    footBannerSrc: ''
  };
})(typeof window !== 'undefined' ? window : global);
