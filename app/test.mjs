import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  ...(process.env.CHROME
    ? { executablePath: process.env.CHROME }
    : { channel: "chrome" }),
  args: ["--no-sandbox"],
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 960 },
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.setDefaultTimeout(5000);
const click = (s) =>
  p.getByText(s, { exact: true }).filter({ visible: true }).first().click();
const escape = () => p.keyboard.press("Escape");
const find = (s) => p.locator(s).first();
const shot = async (n) => {
  await p.waitForTimeout(300);
  await p.screenshot({
    path: "/tmp/" + n + ".png",
    fullPage: n === "desktop" || n === "phone",
  });
};
const url = process.argv[2]
  ? pathToFileURL(process.argv[2]).href
  : pathToFileURL("dist/Thermos.html").href;
await p.goto(url);
await p.waitForSelector(".work", { timeout: 45000 });
if (!process.env.PHONE_ONLY) {
  await shot("desktop");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("calme-phone");
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.getByTitle("Réduire le menu").click();
  await p.getByTitle("Déployer le menu").click();
  const action = (i) => p.locator(".tabs button").nth(i).click();
  await action(2);
  await find("[role=switch]").click();
  await action(1);
  await click("Relire et valider");
  const draft = await find("textarea").inputValue();
  assert.match(draft, /facture/);
  await click("Enregistrer localement");
  await click("Valider sans envoyer");
  await p.reload();
  await p.getByTitle("Dossiers examinés").click();
  await find("summary").click();
  assert.equal(await find("details p").textContent(), draft);
  await click("Annuler la validation");
  await escape();
  await action(2);
  assert.equal(
    await find("[role=switch]").getAttribute("aria-checked"),
    "true",
  );
  await find("[role=switch]").click();
  await action(0);
  await click("Consulter Octave");
  await click("Quels clients relancer en premier ?");
  await find("article .link").click();
  const id = draft.match(/facture (\S+)/)[1];
  await click("Marquer comme examiné");
  await escape();
  await p.keyboard.press("Control+k");
  await p.keyboard.type(id);
  await find("article .link").click();
  await click("Annuler la revue");
  await escape();
  await click("Tableau de bord");
  const balances = async () =>
    (await find(".balances").textContent()).replace(/\s/g, "");
  assert.match(await balances(), /3440530.*1935922/);
  assert.match(
    (await find(".aging").textContent()).replace(/\s/g, ""),
    /1504609.*714823.*692factures/,
  );
  await find(".debtors .link").click();
  await find("article .link").click();
  await click("Fiche client");
  await escape();
  await click("Paris");
  assert.match(await balances(), /2754877.*1515222/);
  await click("Lyon");
  assert.match(await balances(), /685654.*420700/);
  await click("Anomalies");
  await find(".item").click();
  await shot("detail");
  assert.ok(await find("dialog").evaluate((el) => el.scrollTop === 0));
  await click("Facture d’origine");
  await click("Fiche client");
  await p.getByTitle("Retour").click();
  await escape();
  await click("Consolidé");
  for (const section of [
    "Clients",
    "Interventions",
    "Équipes",
    "Messages",
    "Finance",
  ]) {
    await p.locator("nav").getByText(section, { exact: true }).click();
    for (const b of await p.locator(".tabs .dataTab").all()) {
      await b.click();
      if ((await b.textContent()) === "Carte") {
        assert.equal(await p.locator(".pane").count(), 2);
        await find(".crew .job").click();
      } else await find(".item").click();
      await escape();
    }
  }
  await click("Tableau de bord");
  for (const n of [1, 3, 12, 6]) {
    await p.getByLabel("Période").selectOption(String(n));
    await p.locator(".point").first().click();
    await escape();
  }
  await p.getByLabel("Filtrer par statut").selectOption("En retard");
  await find(".item").click();
  await escape();
  await find(".tools input").fill("zzzzz");
  await p.waitForSelector(".empty");
  await find(".tools input").fill("");
  await p.getByLabel("Filtrer par statut").selectOption("Tous les statuts");
}
for (const width of process.env.PHONE_ONLY
  ? [390, 360, 320]
  : [1280, 1151, 1100, 1031, 1024, 970, 901, 820, 768, 390, 360, 320]) {
  await p.setViewportSize({ width, height: 890 });
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(380);
  const res = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    cut:
      document.querySelector(".tabs").scrollWidth -
      document.querySelector(".tabs").clientWidth,
  }));
  console.log(width, res);
  assert.equal(res.overflow, 0);
  if (width === 390) await shot("phone");
  if (width === 1024) await shot("tablet");
}
if (process.env.PHONE_ONLY)
  await p.getByLabel("Vue", { exact: true }).selectOption("overview");
await find(".point").tap();
await escape();
await find(".mobile").tap();
await p.locator("dialog").getByText("Interventions", { exact: true }).tap();
await p.getByLabel("Vue", { exact: true }).selectOption("planning");
await find(".item").tap();
await click("Voir le technicien");
await escape();
await find(".mobile").tap();
await p.locator("dialog .link", { hasText: "Devis ouverts" }).tap();
await find(".item").tap();
await click("Fiche client");
await p.locator("dialog .link", { hasText: "Devis ouverts (" }).tap();
await find("article .link").tap();
await escape();
assert.deepEqual(errors, []);
console.log("PASS");
await browser.close();
