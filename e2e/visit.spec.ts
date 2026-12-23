import {test,expect,Page} from '@playwright/test'
import {execFileSync} from 'node:child_process'

test('offline previews work without a session or API',async({page})=>{
  await page.route('**/api/**',r=>r.abort())
  await page.goto('/login')
  await page.getByRole('button',{name:'Patient'}).click()
  await page.getByText('Book visit').click()
  await page.getByRole('button',{name:'Doctor'}).click()
  await page.getByText('Confirm visit').click()
  await page.getByRole('button',{name:'Admin'}).click()
  await expect(page.getByText('Doctor verification')).toBeVisible()
})

test('verified clinician, booked visit, two participants and signed summary',async({browser,page})=>{
  const pass='FixtureOnly!2026'
  const email='visit'+Date.now()+'@example.org'
  async function login(p:Page,user:string) {
    await p.goto('/login')
    await p.locator('[name=email]').fill(user)
    await p.locator('[name=password]').fill(pass)
    await p.getByRole('button',{name:'Sign in'}).click()
    await expect(p).toHaveURL(/dashboard/)
  }
  const admin=await browser.newPage()
  await login(admin,'review@example.org')
  admin.on('dialog',d=>d.accept())
  const row=admin.getByText('Morgan Test').locator('..')
  await expect(row).toBeVisible()
  if(await row.getByText('Start review').isVisible()) await row.getByText('Start review').click()
  if(!await row.getByText('verified',{exact:true}).isVisible()) await row.getByText('Verify',{exact:true}).click()
  await expect(row.getByText('verified',{exact:true})).toBeVisible()
  await admin.close()
  await page.goto('/register')
  for(const [id,value] of Object.entries({name:'Taylor Sample',email,password:pass,confirmPassword:pass})) await page.locator('#'+id).fill(value)
  await page.locator('#terms').click()
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL(/dashboard/)
  await page.context().clearCookies()
  await login(page,email)
  await page.goto('/doctors')
  await page.locator('article').filter({hasText:'Morgan Test'}).getByText('Book Slot').click()
  await page.locator('input[type=date]').fill(new Date(Date.now()+86400000).toISOString().slice(0,10))
  await page.getByRole('button',{name:/UTC/}).first().click()
  await page.locator('textarea').first().fill('Synthetic concern')
  await page.getByText('Request 30-minute visit').click()
  await expect(page.getByText('booked',{exact:true})).toBeVisible()
  const id=await page.locator('article').first().getAttribute('data-visit')
  const doctor=await browser.newPage()
  const visit=doctor.locator('[data-visit="'+id+'"]')
  await login(doctor,'clinician@example.org')
  await doctor.getByText('Manage visits',{exact:false}).click()
  await visit.getByText('Confirm',{exact:true}).first().click()
  await expect(visit.getByText('confirmed',{exact:true}).first()).toBeVisible()
  execFileSync(process.env.SC_PYTHON||'python',['smartcare-backend/scripts/browser_fixture.py','start'])
  for(const p of [doctor,page]){
    await p.reload()
    await p.getByText('Join visit',{exact:true}).first().click()
    await expect(p.getByText('Check your camera and microphone')).toBeVisible()
    const token = await p.request.get('/api/v1/video/token/'+new URL(p.url()).searchParams.get('appointment'))
    expect(token.status()).toBe(200)
    if(!process.env.SC_SKIP_MEDIA) await p.getByRole('button',{name:'Join visit'}).click()
  }
  if(!process.env.SC_SKIP_MEDIA){
    const media=async(p:Page)=>expect.poll(()=>p.evaluate(()=>{
      const playing = Array.from(document.querySelectorAll('video')).filter(v=>v.videoWidth>0&&!v.paused)
      const audio = Array.from(document.querySelectorAll('audio')).some(a=>
        a.srcObject instanceof MediaStream && a.srcObject.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted))
      return {video:playing.length>=2,audio}
    }),{timeout:20000}).toEqual({video:true,audio:true})
    await Promise.all([media(doctor),media(page)])
    await page.reload()
    await page.getByRole('button',{name:'Join visit'}).click()
    await Promise.all([media(doctor),media(page)])
  }
  await doctor.goto('/appointments')
  await visit.getByText('Complete',{exact:true}).first().click()
  await expect(visit.getByText('completed',{exact:true})).toBeVisible()
  await visit.locator('summary').filter({hasText:'Clinical summary'}).first().click()
  await expect(doctor.locator('form textarea')).toHaveCount(5)
  for(const area of await doctor.locator('form textarea').all()) await area.fill('Synthetic summary')
  await doctor.getByText('Sign and share').click()
  await expect(doctor.getByText(/Signed by/)).toBeVisible()
  expect((await page.request.get('/api/v1/video/token/'+id)).status()).toBe(409)
  await page.goto('/patient/medical-records')
  await page.getByText('Clinical summary').click()
  await expect(page.getByText('Synthetic summary').first()).toBeVisible()
  await doctor.close()
})
