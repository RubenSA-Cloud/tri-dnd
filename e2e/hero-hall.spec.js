import { expect, test } from '@playwright/test';
import { registerInContext, uniqueUser } from './helpers.js';

test('el taller guarda los colores al recargar y permite cancelar otra pintura', async ({ context, page }) => {
  await registerInContext(context, { username: uniqueUser('pintura') });
  const created = await context.request.post('/api/characters', { data: { name: 'Lumbre' } });
  expect(created.ok()).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/personajes');
  const edit = page.getByRole('button', { name: 'Personalizar', exact: true });
  const cloth = page.getByRole('button', { name: 'Tela · Pino' });
  const choice = name => page.getByRole('combobox', { name, exact:true });
  const tab = name => page.getByRole('button', { name, exact:true }).click();
  await edit.click();
  await choice('Complexión').selectOption('athletic');
  await tab('Rasgos');
  await tab('Cara anterior');
  await choice('Ojos').selectOption('almond');
  await choice('Nariz').selectOption('fine');
  await tab('Iris · Hielo');
  await tab('Cabeza');
  await choice('Peinado').selectOption('curls');
  await expect(choice('Cabeza')).toHaveValue('open');
  await tab('Atuendo');
  await choice('Corte').selectOption('scales');
  await tab('Torso · Plata');
  await tab('Hombros');
  await choice('Corte').selectOption('leaf');
  await tab('Hombros · Pino');
  await tab('Capa');
  await choice('Corte').selectOption('none');
  await expect(page.getByRole('button', { name:'Capa · Pino' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pintura' }).click();
  await cloth.click();
  await page.getByRole('button', { name: 'Guardar miniatura' }).click();
  await expect(edit).toBeVisible();
  await page.reload();
  await edit.click();
  await expect(choice('Complexión')).toHaveValue('athletic');
  await tab('Atuendo');
  await expect(choice('Corte')).toHaveValue('scales');
  await expect(page.getByRole('button', { name:'Torso · Plata' })).toHaveAttribute('aria-pressed','true');
  await tab('Hombros');
  await expect(choice('Corte')).toHaveValue('leaf');
  await expect(page.getByRole('button', { name:'Hombros · Pino' })).toHaveAttribute('aria-pressed','true');
  await tab('Capa');
  await expect(choice('Corte')).toHaveValue('none');
  await tab('Restaurar atuendo de clase');
  await expect(choice('Corte')).toHaveValue('auto');
  await expect(page.getByRole('button', { name:'Capa · Automático' })).toHaveAttribute('aria-pressed','true');
  await tab('Rasgos');
  await expect(choice('Cara')).toHaveValue('angular');
  await expect(choice('Ojos')).toHaveValue('almond');
  await expect(choice('Nariz')).toHaveValue('fine');
  await expect(page.getByRole('button', { name:'Iris · Hielo' })).toHaveAttribute('aria-pressed','true');
  await tab('Cabeza');
  await expect(choice('Peinado')).toHaveValue('curls');
  await page.getByRole('button', { name: 'Pintura' }).click();
  await expect(cloth).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Restablecer apariencia' }).click();
  await expect(cloth).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await edit.click();
  await tab('Atuendo');
  await expect(choice('Corte')).toHaveValue('scales');
  await page.getByRole('button', { name: 'Pintura' }).click();
  await expect(cloth).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('el Salón permite cambiar de héroe, retomar borradores y cancelar una retirada sin WebGL', async ({ context, page }) => {
  await registerInContext(context, { username: uniqueUser('salon') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  const hero = {
    id: 101, name: 'Senda', kind: 'pj', status: 'complete', class_index: 'fighter',
    level: 2, hp_current: 15, hp_max: 18, ac: 14, speed: 30,
    inventory: [{ name: 'Escudo solar', slot: 'escudo', armor: { category: 'Shield' } }],
  };
  await page.route('**/api/characters', (route) => route.fulfill({ json: {
    characters: [hero, { id: 102, name: 'Nadir', kind: 'pj', status: 'draft' }],
  } }));
  await page.route('**/api/characters/101', (route) =>
    route.fulfill({ json: { character: hero, leveling: null } }));
  await page.goto('/personajes');
  await expect(page.getByText('Escudo solar')).toBeVisible();
  await expect(page.locator('.hero-picture img')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir ficha' })).toHaveAttribute('href', '/personajes/101');
  await page.getByRole('button', { name: 'Senda' }).press('ArrowRight');
  await expect(page.getByRole('link', { name: 'Continuar creación' })).toHaveAttribute('href', '/personajes/102/asistente');
  await expect(page.getByText('Escudo solar')).toHaveCount(0);
  await page.getByRole('button', { name: 'Descartar borrador' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('button', { name: 'Nadir' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'PNJ y enemigos' }).click();
  await expect(page.getByRole('button', { name: '+ Enemigo' })).toBeVisible();
});

test('la armería conserva el equipo y las estadísticas al guardar en móvil', async ({ context,page })=>{
  await registerInContext(context,{username:uniqueUser('armeria')});
  const { character }=await (await context.request.post('/api/characters',{data:{kind:'pj'}})).json();
  const url='/api/characters/'+character.id;
  const inventory=[
    { id:'hoja',name:'Cimitarra',qty:1,slot:'mano-principal',srdIndex:'scimitar',weapon:{damageDice:'1d6',properties:[]} },
    { id:'escudo',name:'Escudo',qty:1,slot:'escudo',srdIndex:'shield',armor:{base:2,category:'Shield',dexBonus:false} },
    { id:'placas',name:'Semiplacas',qty:1,slot:'armadura',srdIndex:'half-plate-armor',armor:{base:15,category:'Medium',dexBonus:true,maxBonus:2} },
    { id:'libro',name:'Libro',qty:1,slot:null,srdIndex:'spellbook' },
  ];
  const before=await context.request.put(url,{data:{name:'Mara',inventory}});
  expect(before.ok()).toBe(true);
  const old=(await before.json()).character;
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/personajes');
  const button=name=>page.getByRole('button',{name,exact:true});
  const choice=name=>page.getByRole('combobox',{name,exact:true});
  await button('Personalizar').click();
  await button('Cabeza').click();
  await choice('Cabeza').selectOption('plume');
  await button('Armas').press('Enter');
  await choice('Armas').selectOption('stowed');
  await choice('Escudo').selectOption('kite');
  await button('Escudo · Índigo').click();
  await choice('Grimorio').selectOption('show');
  await button('Guardar miniatura').click();
  await expect(button('Personalizar')).toBeVisible();
  const saved=(await (await context.request.get(url)).json()).character;
  expect(saved.inventory).toEqual(old.inventory);
  expect(saved.ac).toBe(old.ac);
  expect(saved.visual).toMatchObject({armorStyle:'halfSuit',primary:'curved',secondary:'shield',
    paint:{head:'plume',carry:'stowed',shieldStyle:'kite',shieldDye:'indigo',book:'show'}});
  await page.reload();
  await button('Personalizar').click();
  await button('Armas').click();
  await expect(choice('Armas')).toHaveValue('stowed');
  await expect(choice('Escudo')).toHaveValue('kite');
  await expect(choice('Grimorio')).toHaveValue('show');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('el taller combina marcas, joyas y equipo de viaje sin alterar el inventario',async ({context,page})=>{
  await registerInContext(context,{username:uniqueUser('marcas')});
  const {character}=await (await context.request.post('/api/characters',{data:{name:'Alba'}})).json();
  const url='/api/characters/'+character.id;
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/personajes');
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const choice=name=>page.getByRole('combobox',{name,exact:true});
  await click('Personalizar');
  await click('Rasgos');
  await choice('Edad aparente').selectOption('elder');
  await choice('Expresión').selectOption('smirk');
  await click('Marcas');
  await choice('Cicatriz').selectOption('claw');
  await choice('Tatuaje').selectOption('moon');
  await choice('Pecas').selectOption('dense');
  await choice('Pintura facial').selectOption('eyes');
  await click('Pigmento · Mar');
  await click('Cabeza');
  await choice('Parche').selectOption('left');
  await choice('Cabeza').selectOption('helmet');
  await click('Extras');
  await choice('Corona').selectOption('laurel');
  await choice('Pendientes').selectOption('drop');
  await choice('Collar').selectOption('amulet');
  await click('Gema · Rubí');
  await click('Viaje');
  await choice('Mochila').selectOption('expedition');
  await choice('Cinturón').selectOption('mixed');
  await click('Guardar miniatura');
  await expect(page.getByRole('button',{name:'Personalizar',exact:true})).toBeVisible();
  const saved=(await (await context.request.get(url)).json()).character;
  expect(saved.inventory).toEqual(character.inventory);
  expect(saved.miniature).toMatchObject({
    age:'elder',expression:'smirk',scar:'claw',tattoo:'moon',freckles:'dense',warpaint:'eyes',ink:'sea',
    head:'open',patch:'left',crown:'laurel',earrings:'drop',necklace:'amulet',gem:'ruby',pack:'expedition',pouches:'mixed',
  });
  await page.reload();
  await click('Personalizar');
  await click('Extras');
  await expect(choice('Corona')).toHaveValue('laurel');
  await click('Viaje');
  await expect(choice('Mochila')).toHaveValue('expedition');
  await click('Restablecer apariencia');
  await expect(choice('Mochila')).toHaveValue('natural');
  await click('Marcas');
  await expect(choice('Cicatriz')).toHaveValue('natural');
  await expect(choice('Pintura facial')).toHaveValue('natural');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('los distintivos se mezclan por teclado y restaurar el atuendo conserva la cara',async ({page,context})=>{
  await registerInContext(context,{username:uniqueUser('clase')});
  const {character}=await (await context.request.post('/api/characters',{data:{name:'Mara'}})).json();
  const url='/api/characters/'+character.id;
  const seed=await context.request.put(url,{data:{class_index:'bard',miniature:{scar:'cheek',cuffs:'bands'}}});
  expect(seed.ok()).toBe(true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  const enter=name=>page.getByRole('button',{name,exact:true}).press('Enter');
  const choice=name=>page.getByRole('combobox',{name,exact:true});
  async function edit() {
    await enter('Personalizar');
    await enter('Atuendo');
    await enter('Distintivos');
  }
  await page.goto('/personajes');
  await edit();
  await expect(choice('Realce').locator('option:checked')).toContainText('Plumas');
  await enter('Realce siguiente');
  await expect(choice('Realce')).toHaveValue('none');
  await choice('Motivo').selectOption('leaf');
  await choice('Adorno').selectOption('scrolls');
  await enter('Guardar miniatura');
  await expect(page.getByRole('button',{name:'Personalizar',exact:true})).toBeVisible();
  await page.reload();
  await edit();
  await expect(choice('Motivo')).toHaveValue('leaf');
  await expect(choice('Adorno')).toHaveValue('scrolls');
  await enter('Restaurar atuendo de clase');
  await expect(choice('Realce')).toHaveValue('auto');
  await enter('Cancelar');
  await edit();
  await expect(choice('Realce')).toHaveValue('none');
  await enter('Restaurar atuendo de clase');
  await enter('Guardar miniatura');
  await expect(page.getByRole('button',{name:'Personalizar',exact:true})).toBeVisible();
  expect((await (await context.request.get(url)).json()).character.miniature).toEqual({scar:'cheek'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
