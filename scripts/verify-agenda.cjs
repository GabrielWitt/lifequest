const { chromium } = require('playwright-core');
const check = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(process.argv[2] ?? 'dist');
const origin = 'http://localhost:8117';

async function seedPreferences(page) {
  await page.goto(origin + '/seed');
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('lifequest', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('preferences');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('preferences', 'readwrite');
          tx.objectStore('preferences').put(
            JSON.stringify({ language: 'es', theme: 'fantasy', mode: 'dark' }),
            'current',
          );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
}

async function exercise(page) {
  const button = (name) =>
    page.getByRole('button', { name, exact: true }).first().click();
  const field = (name, value) =>
    page.getByRole('textbox', { name, exact: true }).fill(value);
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  await seedPreferences(page);
  await page.goto(origin);
  await page.setViewportSize({ width: 390, height: 850 });
  await button('Añadir misión');
  await field('Título', '   ');
  await button('Guardar');
  await page.getByText(/Revisa los campos/).waitFor();
  await field('Título', 'Synthetic A');
  const date = page
    .getByRole('button', { name: 'Fecha inicial', exact: true })
    .first();
  const previous = await date.innerText();
  await button('Fecha inicial');
  await button('Año siguiente');
  await button('Mes siguiente');
  await page.getByRole('button', { name: /^\d{4}-\d{2}-15$/ }).click();
  await page
    .getByRole('button', { name: 'Cancelar', exact: true })
    .last()
    .click();
  check.equal(await date.innerText(), previous);
  await button('Diaria');
  await button('Guardar');
  await see('Synthetic A');
  await see('Tarea creada.');
  await button('OK');
  await page
    .getByText('Tarea creada.', { exact: true })
    .waitFor({ state: 'hidden' });
  await button('Completar');
  await see('Cumplimiento · 100%');
  await button('Mañana');
  await see('Cumplimiento · 0%');
  check.equal(
    await page.getByRole('button', { name: 'Completar', exact: true }).count(),
    0,
  );
  await button('Hoy');
  await button('Deshacer');
  await see('Cumplimiento · 0%');
  await button('Detalles');
  await button('Editar misión');
  await button('Solo esta ocurrencia');
  await field('Título', 'Exception');
  await button('Confirmar cambios');
  await see('Exception');
  await button('Mañana');
  await see('Synthetic A');
  await button('Detalles');
  await button('Editar misión');
  await button('Esta y futuras ocurrencias');
  await field('Título', 'Series B');
  await button('Confirmar cambios');
  await see('Series B');
  await button('Hoy');
  await see('Exception');
  await button('Añadir misión');
  await field('Título', 'Single');
  await button('Guardar');
  await see('Single');
  await page.reload();
  await see('Single');
  await see('Exception');
  console.log(
    'CRUD, edit scopes, rollover preview, progress and IndexedDB reload OK',
  );
  await field('Buscar', 'Single');
  await button('Detalles');
  await button('Editar misión');
  await button('Editar');
  await field('Título', 'Single B');
  await button('Rango');
  await button('Inicio');
  await button('Hora 8');
  await button('Confirmar');
  await button('Fin');
  await button('Hora 9');
  await button('Confirmar');
  await button('Confirmar cambios');
  await see('Single B');
  await button('Detalles');
  await button('Editar misión');
  await button('Reprogramar');
  await button('Fecha inicial');
  await button('Quitar fecha');
  await button('Confirmar cambios');
  await page.locator('a[href="/quests"]').first().click();
  await see('Single B');
  await field('Buscar', 'Single B');
  await button('Detalles');
  await button('Editar misión');
  await button('Archivar');
  await page.getByText(/¿Archivar/).waitFor();
  await button('Confirmar');
  await see('Sin resultados');
  await page.reload();
  await see('Exception');
  check.equal(await page.getByText('Single B').count(), 0);
  console.log('Single edit, range, unschedule, search and archive OK');
  await verifyDecisions(page, button, field, see);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of [
      '/quests',
      '/calendar',
      '/companion',
      '/profile',
      '/settings',
      '/',
    ]) {
      await page
        .locator('a[href="' + path + '"]')
        .first()
        .click();
      await page.waitForURL('**' + path);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error('overflow ' + width + path);
    }
    await button('Añadir misión');
    await button('Fecha inicial');
    await button('Mes siguiente');
    await page.getByRole('button', { name: /^\d{4}-\d{2}-15$/ }).press('Enter');
    await button('Confirmar');
    await button('Hora exacta');
    await button('Inicio');
    await button('Hora 12');
    await button('Minutos 59');
    await button('PM');
    check.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await page
      .getByRole('button', { name: 'Cancelar', exact: true })
      .last()
      .click();
    await see('Seleccionar');
    await button('Cancelar');
    await see('Exception');
    console.log(width, 'OK');
  }
  await page.locator('a[href="/settings"]').first().click();
  await page.getByText('Oscuro', { exact: true }).waitFor();
  check.equal(
    await page
      .locator('[aria-checked=true]')
      .filter({ hasText: 'Oscuro' })
      .count(),
    1,
  );
  for (const option of ['Modern Life', 'Claro', 'English'])
    await page.getByText(option, { exact: true }).click();
  await page.reload();
  await see('Light');
  check.deepEqual(await page.locator('[aria-checked=true]').allTextContents(), [
    'Modern Life',
    'Light',
    'English',
  ]);
  await page.locator('a[href="/"]').first().click();
  await see('Exception');
  await button('Tomorrow');
  await see('Series B');
  console.log(
    'S00 preferences migration and agenda after theme/language change OK',
  );
}
async function verifyDecisions(page, button, field, see) {
  await page.locator('a[href="/"]').first().click();
  await page.setViewportSize({ width: 320, height: 760 });
  const date = await page.evaluate(() =>
    new Intl.DateTimeFormat('sv-SE').format(new Date()),
  );
  const after = (n) =>
    new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
  const chooseDate = async (n) => {
    await button('Fecha inicial');
    if (date.slice(0, 7) !== after(n).slice(0, 7))
      await button('Mes siguiente');
    await button(after(n));
    await button('Confirmar');
  };
  await button('Añadir misión');
  await field('Título', 'Weekly');
  await button('Semanal');
  await button('Hora exacta');
  await button('Inicio');
  await button('Hora 1');
  await button('Minutos 30');
  await button('PM');
  await button('Confirmar');
  await button('Guardar');
  await see('Weekly');
  await field('Buscar', 'Weekly');
  await button('Detalles');
  await button('Editar misión');
  await button('Solo esta ocurrencia');
  await chooseDate(7);
  await button('Confirmar cambios');
  await page.getByText(/Ya hay otra ocurrencia/).waitFor();
  await chooseDate(1);
  await button('Confirmar cambios');
  await see('Tarea reprogramada.');
  await button('OK');
  await button('Mañana');
  await see('Weekly');
  await page.locator('a[href="/calendar"]').first().click();
  await button('Mañana');
  await see('Weekly');
  await field('Buscar', 'Weekly');
  await button('Detalles');
  await button('Omitir misión');
  await button('Aplazar para más tarde');
  await button('Quitar horario fijo');
  await see('Tarea aplazada.');
  await button('OK');
  await page.reload();
  await button('Mañana');
  await field('Buscar', 'Weekly');
  await see('Weekly');
  await button('Detalles');
  await button('Omitir misión');
  await button('Otro');
  await page
    .getByRole('button', { name: 'Omitir misión', exact: true })
    .last()
    .click();
  await see('Completa este campo.');
  await field('Comentario', 'Synthetic explanation');
  await page
    .getByRole('button', { name: 'Omitir misión', exact: true })
    .last()
    .click();
  await see('Tarea omitida.');
  await page.reload();
  await button('Mañana');
  await field('Buscar', 'Weekly');
  await see('Weekly');
  await button('Detalles');
  await page.getByText(/Synthetic explanation/).waitFor();
  await field('Buscar', 'Series B');
  await button('Detalles');
  await button('Editar misión');
  await button('Cancelar esta ocurrencia');
  await button('Confirmar');
  await see('Ocurrencia cancelada.');
  await page
    .getByText('Ocurrencia cancelada.', { exact: true })
    .waitFor({ state: 'hidden' });
  await page.locator('a[href="/"]').first().click();
  await see('Exception');
  console.log(
    'Collision, date move, 12h time, postponement, justification, cancellation and toast OK',
  );
}

async function verify() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/seed')
        return route.fulfill({
          contentType: 'text/html',
          body: '<html></html>',
        });
      const file =
        url.pathname.startsWith('/_expo/') || url.pathname === '/favicon.ico'
          ? url.pathname.slice(1)
          : 'index.html';
      return route.fulfill({ path: path.join(root, file) });
    });
    await exercise(page);
    check.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
