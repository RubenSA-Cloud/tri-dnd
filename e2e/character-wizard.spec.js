import { expect, test } from '@playwright/test';
import { registerInContext, uniqueUser } from './helpers.js';
import { starterPaint } from '../client/src/features/hero-hall/wardrobe.js';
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
  const workshop = page.getByRole('dialog', { name:'Diseñar aspecto' });
  const start = page.getByRole('button',{name:'Diseñar aspecto'});
  await start.click();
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
  await page.keyboard.press('Escape');
  await expect(workshop).toBeHidden();
  await page.getByRole('button', { name: 'Especie', exact: true }).click();
  await expect(page.locator('.hero-model canvas')).toHaveCount(0);
  await page.getByRole('button', { name: /Dracónido/ }).click();
  await expect(page.getByRole('img', { name: 'Origen visual de Dracónido' })).toBeVisible();
  await page.getByRole('button', { name: 'Identidad', exact: true }).click();
  await start.click();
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
  const outfit = workshop.getByRole('button', { name:'Ropa base', exact:true });
  await outfit.click();
  await expect(workshop.getByRole('button',{name:'Distintivos'})).toHaveCount(0);
  await workshop.getByLabel('Camisa base',{exact:true}).selectOption('plain');
  const pine = workshop.getByRole('button', { name: 'Ropa · Pino' });
  await pine.click();
  await expect.poll(async () => (await (await context.request.get(path)).json()).character.miniature)
    .toEqual({ ...starterPaint(null), chest:'plain', cloth:'pine', nose:'broad', eyeColor:'amber', warpaint:'claws' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await page.reload();
  await start.click();
  await expect(workshop.getByRole('img', { name: 'Senda' })).toBeVisible();
  await expect(face).toHaveCount(0);
  await marks.click();
  await expect(workshop.getByLabel('Pintura facial', { exact:true })).toHaveValue('claws');
  await outfit.click();
  await expect(workshop.getByLabel('Camisa base',{exact:true})).toHaveValue('plain');
  await expect(pine).toHaveAttribute('aria-pressed', 'true');
  await traits.click();
  await expect(workshop.getByLabel('Hocico', { exact:true })).toHaveValue('broad');
  await expect(workshop.getByRole('button', { name:'Iris · Ámbar' })).toHaveAttribute('aria-pressed','true');
  await workshop.getByRole('button',{name:'Volver a Identidad'}).click();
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
  const workshop=page.getByRole('dialog',{name:'Diseñar aspecto'});
  const start=page.getByRole('button',{name:'Diseñar aspecto'});
  await start.click();
  const click=name=>workshop.getByRole('button',{name,exact:true}).click();
  await click('Peana');
  await click('Peana · Lava');
  await click('Favoritos');
  await workshop.getByLabel('Nombre del conjunto').fill('Volcán');
  await click('Añadir actual');
  await click('Azar');
  await expect.poll(async ()=>(await (await context.request.get(path)).json()).character.miniature_favorites)
    .toEqual([{name:'Volcán',paint:{...starterPaint(null),base:'lava'}}]);
  await page.reload();
  await start.click();
  await click('Favoritos');
  await expect(workshop.getByText(/^Cambios ·/)).toBeVisible();
  await click('Aplicar conjunto');
  await expect.poll(async ()=>(await (await context.request.get(path)).json()).character.miniature)
    .toEqual({...starterPaint(null),base:'lava'});
  await expect(workshop.locator('canvas')).toHaveCount(0);
  await expect(workshop.locator('.hero-picture img')).toBeVisible();
});

test('la guía recorre los siete pasos y permite revisar la captura antes de volver a Identidad',async ({page,context})=>{
  test.setTimeout(60000);
  await registerInContext(context,{username:uniqueUser('guia')});
  const {character}=await (await context.request.post('/api/characters',{data:{kind:'pj'}})).json();
  const url='/api/characters/'+character.id;
  const previous={...starterPaint('ranger'),hair:'bob',scar:'brow',cloakDye:'wine'};
  const draft=await context.request.put(url,{data:{
    wizard_step:7,wizard_data:{flowVersion:WIZARD_FLOW_VERSION},name:'Lía',class_index:'ranger',race_index:'elf',miniature:previous,
  }});
  expect(draft.ok()).toBe(true);
  await page.goto('/personajes/'+character.id+'/asistente');
  const dialog=page.getByRole('dialog',{name:'Diseñar aspecto'});
  const press=name=>dialog.getByRole('button',{name,exact:true}).press('Enter');
  const entry=page.getByRole('button',{name:'Diseñar aspecto'});
  await entry.press('Enter');
  await expect(dialog.getByText('Paso 1 de 7')).toBeVisible();
  await expect(dialog.locator('.guide-samples img')).toHaveCount(6);
  await press('Elegir Atlética');
  await press('Siguiente');
  await expect(dialog.locator('.hero-showcase')).toHaveClass(/focused/);
  await press('Elegir Angulosa');
  await press('Paso anterior');
  await expect(dialog.getByLabel('Complexión',{exact:true})).toHaveValue('athletic');
  await press('Siguiente');
  await press('Siguiente');
  await expect(dialog.getByLabel('Peinado',{exact:true})).toHaveValue('bob');
  await press('Elegir Ondas');
  await press('Siguiente');
  await expect(dialog.getByLabel('Cicatriz',{exact:true})).toHaveValue('brow');
  await press('Siguiente');
  await expect(dialog.getByLabel('Camisa base',{exact:true})).toHaveValue('bare');
  await expect(dialog.locator('.starter-shirts img')).toHaveCount(6);
  await press('Chaleco');
  await press('Lino acordonado');
  await press('Deshacer');
  await expect(dialog.getByLabel('Camisa base',{exact:true})).toHaveValue('jerkin');
  await press('Siguiente');
  await press('Peana · Templo');
  await press('Revisar');
  await expect(dialog.getByText('Paso 7 de 7')).toBeVisible();
  const read=async ()=>(await (await context.request.get(url)).json()).character;
  await press('Capturar rostro');
  const portrait=dialog.getByRole('img',{name:'Vista previa de captura 3D'});
  await expect(portrait).toBeVisible();
  await press('Cancelar');
  await expect(portrait).toHaveCount(0);
  expect((await read()).avatar_path).toBeFalsy();
  await press('Capturar cuerpo');
  await expect(portrait).toBeVisible();
  await press('Usar como retrato');
  await expect(dialog.getByText(/^Retrato personal ·/)).toBeVisible();
  await expect(dialog.locator('canvas')).toHaveCount(1);
  await press('Terminar aspecto');
  await expect(dialog).toHaveCount(0);
  await expect(entry).toBeFocused();
  const base=page.getByRole('button',{name:'Personalizar peana'});
  await base.press('Enter');
  await expect(dialog.getByText('Paso 6 de 7')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(base).toBeFocused();
  await expect(page.getByRole('button',{name:'Identidad',exact:true})).toBeVisible();
  await expect.poll(async ()=>(await read()).miniature)
    .toEqual({...previous,physique:'athletic',face:'angular',hair:'waves',chest:'jerkin',base:'temple'});
  const saved=await read();
  expect(saved.avatar_path).toContain('/uploads/avatars/');
  expect(saved.status).toBe('draft');
  expect(saved.wizard_step).toBe(7);
});
