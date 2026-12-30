/* The storm on the phone in the film (tools/promo/film.js): the app itself, told the same storm as the film's own sky
   (world/told.js), its second held to the film's.
     CLIP_LIST=tools/promo/film-clips.js CLIPS=stormy CDP_ORIGIN=http://localhost:PORT/build/ci-bundle/index.html \
       node tools/cdp.js tools/promo/clips.js build/film7/clips <port> */
const FROM = 35.8 /* the film's second of the first picture */,
  STRUCK = 37.92 /* when the ground is struck */,
  AT = 15.812077; /* and that stroke's own second in the storm told from seed 5300 */
module.exports = {
  stormy: {
    at: '2026-12-24T15:26:10+03:00',
    tz: 'Europe/Istanbul',
    loc: {
      lat: 41.01,
      lng: 28.98,
      name: 'Istanbul',
      city: 'Istanbul',
      country: 'Türkiye',
      cc: 'TR',
      src: 'city',
      tz: 'Europe/Istanbul'
    },
    dpr: 4,
    theme: 'dark',
    ms: 5000,
    go: async (p) => {
      await p.eval(`(function(){var S=A.S,W=A.wx;S.loc={lat:41.01,lng:28.98,name:'Istanbul',city:'Istanbul',country:'Türkiye',cc:'TR',src:'city',tz:'Europe/Istanbul'};
        S.prefs.weather=true;S.prefs.wxSky='real';S.hints.wx=1;W.storm.seed=5300;W.storm.strength=function(w){return w&&w.thunder?1:0};W.storm.hold=0;
        window.AndroidBridge={weather:function(){}};W.refresh(true);delete window.AndroidBridge;
        var n=Math.floor(Date.now()/1000),h=[4,3,5,4,6,5];
        __native.onWeather(JSON.stringify({current:{time:n,weather_code:95,cloud_cover:100,temperature_2m:11,wind_speed_10m:48,wind_direction_10m:84,precipitation:4},hourly:{time:h.map(function(_,i){return n-(6-i)*3600}),precipitation:h}}));
        location.hash='#/';return (A.land&&A.land.ready?A.land.ready():Promise.resolve()).then(function(){if(A.sceneSwap)A.sceneSwap();A.rerender();return 1})})()`);
      await p.wait(300);
      await p.adv(6000);
      await p.eval('scrollTo(0,0);1');
      await p.adv(1500);
    },
    frame: `A.wx.storm.hold=${FROM - STRUCK + AT}+T/1000;document.documentElement.classList.remove('rest');if(T>2700)window.scrollTo(0,220*__ease(T,2700,4500));`
  },
  /* the longer film (field/whole.py) stays with the phone while its rain card is read, and is back at the sky before the way in */
  raining: {
    ms: 9400,
    frame: `A.wx.storm.hold=${FROM - STRUCK + AT}+T/1000;document.documentElement.classList.remove('rest');window.scrollTo(0,220*(__ease(T,2300,3700)-__ease(T,7700,8700)));`
  }
};
module.exports.raining = { ...module.exports.stormy, ...module.exports.raining };
