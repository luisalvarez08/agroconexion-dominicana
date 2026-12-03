export default async function run(page, ui) {
  const results = {};
  // 1. Ir a registro
  await page.getByRole("tab", { name: "Crear Cuenta" }).click();
  await page.waitForTimeout(400);

  // 2. Llenar el formulario (incluir documento)
  const fields = await page.locator("input:visible").all();
  results.inputs = fields.length;
  const docInput = page
    .locator('input[placeholder*="C\u00e9dula"], input[placeholder*="RNC"]')
    .first();
  await docInput.fill("001-1234567-8");
  const email = `qa.foto.${Date.now()}@example.com`;
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill("ClaveSegura123");
  const nameInput = page.locator('input[placeholder*="Juan"]').first();
  await nameInput.fill("QA Foto Test");
  // Enviar
  const snap = await ui.snapshot();
  const regRef = snap.match(/@(e\d+) button "Registrarme e Ingresar"/)?.[1];
  await ui.click(regRef);
  await page.waitForTimeout(2500);
  results.urlAfterRegister = page.url();

  // 3. Ir al perfil SIN recargar la página (los tokens viven en memoria)
  const snapPerfil = await ui.snapshot();
  const perfilRef = snapPerfil.match(/@(e\d+) button "Perfil"/)?.[1];
  await ui.click(perfilRef);
  await page.waitForTimeout(1500);
  const hasCamera = await page
    .locator('button[aria-label="Cambiar foto de perfil"]')
    .count();
  results.hasCameraButton = hasCamera;
  // Subir un PNG generado en el navegador (canvas)
  const fileDataUrl = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1B3A6B";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#EA580C";
    ctx.fillRect(8, 8, 48, 48);
    return c.toDataURL("image/png");
  });
  const uploadInput = page.locator('input[type="file"]');
  await uploadInput.setInputFiles({
    name: "perfil.png",
    mimeType: "image/png",
    buffer: Buffer.from(fileDataUrl.split(",")[1], "base64"),
  });
  await page.waitForTimeout(2500);
  const img = await page.locator('img[alt*="Foto de perfil"]').count();
  results.profileImageShown = img;
  results.imgSrc = img
    ? await page
        .locator('img[alt*="Foto de perfil"]')
        .first()
        .getAttribute("src")
    : null;
  results.finalText = (await page.evaluate(() => document.body.innerText))
    .replace(/\n+/g, " | ")
    .slice(0, 200);
  return results;
}
