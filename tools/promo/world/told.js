/* The storm, told by the app's own storm (web/js/storm.js), so that what strikes in the film's world and what strikes on
   the phone are one storm: one goes by the film until the phone comes, the other from there on. at is the film's second
   when the ground is struck: both fall on notes of the song (31.42 and its second stroke on 31.84; 37.92). */
const TOLD = [
  { seed: 5144, at: 31.42, till: 35.5, from: [-1500, -4300] },
  { seed: 5300, at: 37.92, till: 1e9, from: [300, -4800] }
].map((o) => {
  const m = window.A.wx.storm.make(o.seed, 1, true).till(10),
    g = m.strikes.find((s) => s.ground);
  return { ...o, m, g, t0: o.at - g.at };
});
const told = (t) => {
  const o = TOLD.find((q) => t < q.till),
    out = {},
    s = t - o.t0;
  o.m.light(s, out);
  const near = o.m.gust(s, 0);
  if (!out.s) return { gust: near, flash: 0, at: [0, 1500, -5000], bolt: null };
  const x = out.s.ground ? o.from[0] : o.from[0] + (out.s.x + out.dx - o.g.x) * 900,
    z = out.s.ground ? o.from[1] : -3000 - out.s.off * 420;
  return {
    gust: near,
    flash: out.sky,
    at: [x, out.s.ground ? 1150 : 1500 + 220 * out.dy, z],
    bolt: out.s.ground && (out.line > 0.002 || (out.lead > 0 && out.lead < 1)) ? { s: out.s, at: [x, z], line: out.line, lead: out.lead, first: out.first } : null
  };
};
