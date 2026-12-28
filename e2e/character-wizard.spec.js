import { expect, test } from '@playwright/test';
import { registerInContext, uniqueUser } from './helpers.js';
import { WIZARD_FLOW_VERSION } from '../client/src/lib/wizard.js';

test('la miniatura sigue las elecciones del borrador y conserva su pintura al recargar', async ({ context, page }) => {
  await registerInContext(context, { username: uniqueUser('forja') });
  const response = await context.request.post('/api/characters', { data: { kind: 'pj' } });
  const { character } = await response.json();
  const path = '/api/characters/' + character.id;
  const draft = await context.request.put(path, { data: {
    wizard_step: 7, wizard_data: { flowVersion: WIZARD_FLOW_VERSION }, name: 'Senda',
  } });
  expect(draft.ok()).toBe(true);

  // El servidor de pruebas no necesita descargar el compendio.
  const race = { index: 'dragonborn', name: 'Dracónido', translated: true };
  await page.route('**/api/srd/races', route => route.fulfill({ json: { results: [race] } }));
  await page.route('**/api/srd/races/dragonborn', route => route.fulfill({ json: { ...race, data: { speed: 30 } } }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/personajes/' + character.id + '/asistente');
  const workshop = page.getByRole('region', { name: 'Personalizar miniatura' });
  await expect(workshop).toBeVisible();
  await expect(workshop.getByRole('button', { name: 'Animar' })).toHaveCount(0);
  const face = workshop.getByRole('button', { name: 'Rostro' });
  if (await face.isVisible()) {
    await expect(workshop.locator('canvas')).toBeVisible();
    await face.click();
    await workshop.getByRole('button', { name: 'Girar a la derecha' }).click();
    await workshop.getByRole('button', { name: 'Cuerpo' }).click();
    await expect(face).toBeVisible();
  }
  await page.getByRole('button', { name: 'Especie', exact: true }).click();
  await expect(page.locator('.hero-model canvas')).toHaveCount(0);
  await page.getByRole('button', { name: /Dracónido/ }).click();
  await expect(page.getByRole('img', { name: 'Origen visual de Dracónido' })).toBeVisible();
  await page.getByRole('button', { name: 'Identidad', exact: true }).click();
  await workshop.getByRole('button', { name: 'Cabeza', exact:true }).click();
  await expect(workshop.getByText(/conserva sus escamas/)).toBeVisible();
  await expect(workshop.getByLabel('Peinado', { exact:true })).toHaveCount(0);
  const traits = workshop.getByRole('button', { name: 'Rasgos' });
  await traits.click();
  await workshop.getByLabel('Hocico', { exact:true }).selectOption('broad');
  await workshop.getByRole('button', { name:'Cara siguiente' }).click();
  await workshop.getByRole('button', { name:'Cara anterior' }).click();
  await workshop.getByRole('button', { name:'Iris · Ámbar' }).click();
  const marks = workshop.getByRole('button', { name:'Marcas', exact:true });
  await marks.click();
  await workshop.getByLabel('Pintura facial', { exact:true }).selectOption('claws');
  const outfit = workshop.getByRole('button', { name:'Atuendo', exact:true });
  const skirt = workshop.getByRole('button', { name:'Faldón', exact:true });
  await outfit.click();
  await skirt.click();
  await workshop.getByLabel('Corte', { exact:true }).selectOption('petals');
  await workshop.getByRole('button', { name:'Faldón · Índigo' }).click();
  const details = workshop.getByRole('button', { name:'Distintivos' });
  await details.click();
  await workshop.getByLabel('Motivo',{exact:true}).selectOption('eye');
  const paint = workshop.getByRole('button', { name: 'Pintura' });
  const pine = workshop.getByRole('button', { name: 'Tela · Pino' });
  await paint.click();
  await pine.click();
  await expect.poll(async () => (await (await context.request.get(path)).json()).character.miniature)
    .toEqual({ cloth: 'pine', nose:'broad', eyeColor:'amber', skirt:'petals', skirtDye:'indigo', warpaint:'claws', motif:'eye' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await page.reload();
  await expect(workshop.getByRole('img', { name: 'Senda' })).toBeVisible();
  await expect(face).toHaveCount(0);
  await marks.click();
  await expect(workshop.getByLabel('Pintura facial', { exact:true })).toHaveValue('claws');
  await outfit.click();
  await skirt.click();
  await expect(workshop.getByLabel('Corte', { exact:true })).toHaveValue('petals');
  await expect(workshop.getByRole('button', { name:'Faldón · Índigo' })).toHaveAttribute('aria-pressed','true');
  await details.click();
  await expect(workshop.getByLabel('Motivo',{exact:true})).toHaveValue('eye');
  await traits.click();
  await expect(workshop.getByLabel('Hocico', { exact:true })).toHaveValue('broad');
  await expect(workshop.getByRole('button', { name:'Iris · Ámbar' })).toHaveAttribute('aria-pressed','true');
  await paint.click();
  await expect(pine).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Vista previa/ }).click();
  const preview = page.getByRole('dialog', { name: 'Vista previa del personaje' });
  await expect(preview.getByText('Senda')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();
  await expect(page.getByRole('button', { name: /Vista previa/ })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('los conjuntos del creador se autoguardan incluso sin WebGL',async ({page,context})=>{
  await registerInContext(context,{ username:uniqueUser('peana') });
  const {character}=await (await context.request.post('/api/characters',{data:{kind:'pj'}})).json();
  const path='/api/characters/'+character.id;
  await context.request.put(path,{data:{wizard_step:7,wizard_data:{flowVersion:WIZARD_FLOW_VERSION},name:'Alda'}});
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type==='webgl2' ? null : original.call(this,type,...args);
    };
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/personajes/'+character.id+'/asistente');
  const workshop=page.getByRole('region',{name:'Personalizar miniatura'});
  const click=name=>workshop.getByRole('button',{name,exact:true}).click();
  await click('Peana');
  await click('Peana · Lava');
  await click('Favoritos');
  await workshop.getByLabel('Nombre del conjunto').fill('Volcán');
  await click('Añadir actual');
  await click('Azar');
  await expect.poll(async ()=>(await (await context.request.get(path)).json()).character.miniature_favorites)
    .toEqual([{name:'Volcán',paint:{base:'lava'}}]);
  await page.reload();
  await click('Favoritos');
  await expect(workshop.getByText(/^Cambios ·/)).toBeVisible();
  await click('Aplicar conjunto');
  await expect.poll(async ()=>(await (await context.request.get(path)).json()).character.miniature)
    .toEqual({base:'lava'});
  await expect(workshop.locator('canvas')).toHaveCount(0);
  await expect(workshop.locator('.hero-picture img')).toBeVisible();
});
