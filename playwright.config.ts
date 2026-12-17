import { defineConfig } from '@playwright/test'

const origin='http://127.0.0.1:47362'
export default defineConfig({
  testDir:'tests',
  testMatch:'**/*.spec.ts',
  workers:1,
  timeout:45000,
  use:{baseURL:origin,channel:'chrome',headless:true,viewport:{width:1440,height:900}},
  webServer:{
    command:'.\\Buka.exe -open=false -port=47362 -data=test-results/check-'+crypto.randomUUID()+'.json',
    url:origin+'/api/book',
    reuseExistingServer:false
  }
})
