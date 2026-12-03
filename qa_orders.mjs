export default async function run(page, ui) {
  await page.goto("http://localhost:3000/pedidos");
  await page.waitForTimeout(2500);
  const tree = await ui.snapshot({ full: true });
  return { pedidos: tree.slice(0, 3000) };
}
