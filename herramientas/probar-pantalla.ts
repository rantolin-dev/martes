/**
 * `pnpm pantalla`: juega una partida entera solo con el teclado y comprueba lo que no ven las
 * pruebas del motor. Con `--fotos carpeta` guarda capturas.
 */
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { preview } from 'vite';

const servidor = await preview({ preview: { port: 4517, strictPort: true }, logLevel: 'error' });
const url = 'http://localhost:4517/';
const fotos = process.argv.includes('--fotos')
  ? process.argv[process.argv.indexOf('--fotos') + 1]
  : undefined;
const navegador = await chromium.launch();

/** Llega a un botón tabulando, como quien no usa ratón, y lo pulsa. */
async function pulsar(page: Page, nombre: string | RegExp): Promise<void> {
  const boton = page.getByRole('button', { name: nombre }).first();
  await boton.waitFor({ timeout: 3000 });
  for (let i = 0; i < 120; i++) {
    if (await boton.evaluate((b) => b === document.activeElement)) {
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`No se llega con el teclado a «${String(nombre)}»`);
}
const sinDesborde = async (page: Page, donde: string) => {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(sobra <= 0, `${donde}: se desplaza ${sobra} px de lado`);
};
const foto = async (page: Page, nombre: string) => {
  if (fotos) await page.screenshot({ path: `${fotos}/${nombre}.png`, fullPage: true });
};

try {
  for (const ancho of [360, 390, 768, 1280]) {
    const contexto = await navegador.newContext({ viewport: { width: ancho, height: 820 } });
    const page = await contexto.newPage();
    const peticiones: string[] = [];
    const errores: string[] = [];
    page.on('request', (r) => peticiones.push(`${r.method()} ${r.url()}`));
    page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
    page.on('pageerror', (e) => errores.push(e.message));

    await page.goto(url);
    await sinDesborde(page, `portada a ${ancho}`);
    await foto(page, `portada-${ancho}`);
    await page.getByLabel('¿Te han pasado un código?').fill('lunes');
    await pulsar(page, 'Jugar ese martes');
    await page.getByText('Ese código no parece un martes').waitFor();
    await page.getByLabel('¿Te han pasado un código?').fill('martes-2-4f7k');
    await pulsar(page, 'Jugar ese martes');
    await page.getByRole('heading', { name: 'Antes de entrar' }).waitFor();
    await sinDesborde(page, `presentación a ${ancho}`);
    await foto(page, `antes-${ancho}`);
    await pulsar(page, 'Entrar con pistas');
    await page.getByText('Contesta a Lola.').waitFor();
    await foto(page, `inicio-${ancho}`);
    await pulsar(page, 'Ayuda');
    await page.getByRole('dialog').waitFor();
    if (fotos) await page.screenshot({ path: `${fotos}/ayuda-${ancho}.png` });
    await page.keyboard.press('Escape');
    const cargadas = peticiones.length;

    await pulsar(page, 'Lola quiere hablar contigo');
    await pulsar(page, /Vamos a tratarlo como un incidente/);
    await pulsar(page, 'Encargar algo a Iker');
    // Ningún texto se sale de su botón.
    const salidos = await page
      .locator('.encargos button')
      .evaluateAll(
        (bs) =>
          bs.filter((b) =>
            [...b.children].some(
              (h) => h.getBoundingClientRect().right > b.getBoundingClientRect().right,
            ),
          ).length,
      );
    assert.equal(salidos, 0, `a ${ancho} hay encargos con texto fuera del botón`);
    await foto(page, `encargo-${ancho}`);
    // Los encargos van en grupos: se abre el de contener.
    await page.locator('summary', { hasText: 'Contener' }).focus();
    await page.keyboard.press('Enter');
    await pulsar(page, /Aislar toda la red/);
    await pulsar(page, 'Encargar algo a Lola');
    await pulsar(page, /Mirar un equipo afectado/);
    await sinDesborde(page, `oficina a ${ancho}`);
    await pulsar(page, 'Adelante');
    await foto(page, `oficina-${ancho}`);

    // Al volver, la partida sigue donde estaba.
    const antes = await page.locator('.barra .hora').innerText();
    await page.reload();
    await pulsar(page, `Seguir a las ${antes}`);
    assert.equal(await page.locator('.barra .hora').innerText(), antes);

    // Atiende a quien venga y deja pasar el día.
    for (
      let i = 0;
      i < 200 && !(await page.getByRole('heading', { name: 'El miércoles' }).isVisible());
      i++
    ) {
      const aviso = page.getByRole('button', { name: /quiere hablar contigo/ }).first();
      if ((await aviso.count()) && (await aviso.isEnabled())) {
        await pulsar(page, /quiere hablar contigo/);
        if (i < 3) await foto(page, `charla-${ancho}`);
        await page.locator('.respuestas button').first().focus();
        await page.keyboard.press('Enter');
      } else await pulsar(page, 'Adelante');
    }
    await page.getByRole('heading', { name: 'El miércoles' }).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
    await sinDesborde(page, `final a ${ancho}`);
    await foto(page, `final-${ancho}`);

    // Desde el final se puede volver a un momento y seguir jugando.
    const giro = page.getByRole('button', { name: /^Volver a las/ });
    if (await giro.count()) {
      await pulsar(page, /^Volver a las/);
      await page.locator('.barra .hora').waitFor();
      await foto(page, `vuelta-${ancho}`);
    }

    const fuera = peticiones.filter((p) => !p.includes(url));
    assert.deepEqual(fuera, [], 'hay peticiones a otros sitios');
    // Tras empezar solo se vuelve a cargar la propia página por la recarga.
    assert.ok(
      peticiones.slice(cargadas).every((p) => p.startsWith('GET ')),
      'se envía algo',
    );
    assert.deepEqual(errores, [], 'hay errores en la consola');
    await contexto.close();
    console.log(`${ancho} px: partida completa con el teclado, sin errores.`);
  }
} finally {
  await navegador.close();
  await servidor.close();
}
