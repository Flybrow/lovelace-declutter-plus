"use strict";
// Le même template modifié ailleurs (autre onglet ou autre administrateur) pendant qu'on l'édite
const { DP, grid } = require("../../simulated/fixtures");

module.exports = {
  setup: () => ({ templates: { T: grid("un", "deux") }, cards: [DP("T")] }),
  async run(x, check) {
    const { p, server } = x;
    const elsewhere = async (...texts) => {
      await server.handle({ type: "frontend/set_system_data", key: "declutter_plus", value: { version: 1, templates: { T: grid(...texts) } } }, { id: "u2", is_admin: true });
      await x.wait(500);
    };
    const edit = async () => {
      await x.on(0, "T");
      await x.edit(0);
      await x.editor(`c.type === "markdown"`);
    };
    await x.ready();
    await check.step("cartes-differentes", async () => {
      await edit();
      await elsewhere("un", "deux (ailleurs)", "trois (ailleurs)");
      await x.write("un (ici)");
      await x.save();
      await x.dp();
      check("cartes-differentes", "Deux onglets modifient des cartes différentes : tout est gardé, sans question", x.contents("T") === "un (ici)+deux (ailleurs)+trois (ailleurs)" && !p.dialogs.length, { template: x.contents("T"), questions: p.dialogs });
    });
    await check.step("meme-carte", async () => {
      p.dialogs.length = 0;
      await edit();
      await elsewhere("un (ailleurs)", "deux (ailleurs)");
      await x.write("un (encore ici)");
      p.answer = () => false;
      await x.save();
      await x.wait(900);
      const refused = { template: x.contents("T"), etat: await x.state(), messages: await x.toasts() };
      p.answer = () => true;
      await x.save();
      await x.dp();
      check("meme-carte-refus", "Même carte des deux côtés, « Annuler » : rien n'est écrit, l'éditeur reste ouvert et un message le dit",
        refused.template === "un (ailleurs)+deux (ailleurs)" && refused.etat.type === "markdown" && /Rien n'a été enregistré/.test(refused.messages.join()), refused);
      const kept = server.trash().some((i) => JSON.stringify(i.raw).includes("un (ailleurs)"));
      check("meme-carte-accord", "... puis « OK » : la version d'ici est écrite, l'autre va dans la corbeille", x.contents("T").startsWith("un (encore ici)") && kept && p.dialogs.length === 2, { template: x.contents("T"), corbeille: kept, questions: p.dialogs.length });
    });
  }
};
