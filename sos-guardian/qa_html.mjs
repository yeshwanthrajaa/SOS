export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const html = await page.content();
  return {
    scriptsFound: (html.match(/<script/g) || []).length,
    htmlSnippet: html.substring(html.indexOf('<script'), html.indexOf('</body>')),
  };
}
