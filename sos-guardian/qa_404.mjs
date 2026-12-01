export default async function run(page, ui) {
  // Catch 404 URL
  const notFounds = [];
  page.on('response', r => {
    if (r.status() === 404) notFounds.push(r.url());
  });
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  return { notFounds };
}
