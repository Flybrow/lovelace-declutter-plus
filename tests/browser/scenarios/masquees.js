"use strict";
// Dashboard en mode édition : une carte masquée par ses conditions laisse une mention « +1 »
const { DP, md, grid } = require("../../simulated/fixtures");

const HIDDEN = { type: "tile", entity: "sensor.temp", visibility: [{ condition: "state", entity: "light.salon", state: "off" }] };

module.exports = {
  setup: () => ({
    templates: { Seule: { card: HIDDEN }, Grille: grid(md("fixe"), HIDDEN), Normale: { card: { type: "tile", entity: "light.cuisine" } } },
    cards: [DP("Seule"), DP("Grille"), DP("Normale")]
  }),
  async run(x, check) {
    await x.ready();
    await x.p.until(`__q("declutter-plus-card").length === 3 && __q("hui-tile-card").length >= 1`, 20000);
    await x.wait(1500);
    const read = () => x.shown(`(c) => { const n = __one(".dp-hidden", c); return { mention: !!n && __visible(n) && /^\\+1 /.test(__text(n)), tuiles: __q("hui-tile-card", c).filter(__visible).length }; }`);
    const state = async (value) => {
      x.ha.setState("light.salon", value);
      await x.wait(1500);
      return read();
    };
    const is = (r, expected) => JSON.stringify(r.map((c) => [c.mention, c.tuiles])) === JSON.stringify(expected);
    const [hidden, shown, again] = [await read(), await state("off"), await state("on")];
    const masked = [[true, 0], [true, 0], [false, 1]];
    check("masquees", "Mode édition : « +1 » à la place d'une carte masquée, qui suit ses conditions en direct", is(hidden, masked) && is(shown, [[false, 1], [false, 1], [false, 1]]) && is(again, masked), { masquee: hidden, affichee: shown, de_nouveau: again });
  }
};
