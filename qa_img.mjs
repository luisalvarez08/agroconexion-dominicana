export default async function run(page, ui) {
  await page.goto("http://localhost:3000/mercado");
  await page.waitForTimeout(3000);
  const imgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll("img")).map((img) => ({
      src: img.getAttribute("src"),
      complete: img.complete,
      nw: img.naturalWidth,
    })),
  );
  return imgs;
}
