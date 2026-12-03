export default async function run(page, ui) {
  const results = {};
  const inputs = await page.locator("input").all();
  await inputs[0].fill("carlos.jimenez@demanoenmano.do");
  await inputs[1].fill("DeMano2026!");
  const snap = await ui.snapshot();
  const ref = snap.match(/@(e\d+) button "Entrar a De Mano en Mano"/)?.[1];
  await ui.click(ref);
  await page.waitForTimeout(2000);
  for (const path of ["/pedidos", "/mensajes", "/perfil", "/admin"]) {
    await page.goto("http://localhost:4173" + path);
    await page.waitForTimeout(1200);
    const body = await page.evaluate(() =>
      document.body.innerText.slice(0, 300),
    );
    results[path] = body.replace(/\n+/g, " | ").slice(0, 250);
  }
  return results;
}
