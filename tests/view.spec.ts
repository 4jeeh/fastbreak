import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('tampilan awal dan kontrol adaptif', async ({page,request})=>{
  const examples = JSON.parse(await readFile('example.json','utf8'))
  const {revision} = await (await request.get('/api/book')).json()
  const reset = await request.put('/api/book',{data:{...examples,revision}})
  expect(reset.ok()).toBe(true)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  await page.goto('/')
  await expect(page.getByRole('button',{name:'Pemain 1'})).toBeVisible()
  for(const [name,width,height] of [['desktop',1440,900],['laptop',1366,768],['tablet',920,1024],['mobile',390,844],['small',320,700]] as const){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:'test-results/'+name+'.png',fullPage:true})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.getByRole('button',{name:'Bantuan'}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.locator('summary').click()
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Koleksi skema'}).click()
  await page.getByRole('button',{name:'Give & Go'}).click()
  await expect(page.locator('.play-name')).toHaveText('Give & Go')
  await page.getByRole('button',{name:'Mode fokus'}).click()
  await expect(page.locator('aside')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('aside')).toHaveCount(1)
  expect(errors).toEqual([])
})
