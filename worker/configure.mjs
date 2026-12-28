import {loadEnv} from 'vite'
import {writeFileSync} from 'node:fs'
const env=loadEnv('production',process.cwd())
if(!/^https:\/\/[a-z]+\.supabase\.co$/.test(env.VITE_SUPABASE_URL)|| !env.VITE_SUPABASE_KEY?.startsWith('sb_publishable_')) throw Error('Check public config')
writeFileSync('worker/wrangler.local.json',JSON.stringify({
  name:'roomcraft3d-assistant',main:'index.mjs',compatibility_date:'2026-01-01',
  workers_dev:true,preview_urls:false,observability:{enabled:false},
  vars:{SUPABASE_URL:env.VITE_SUPABASE_URL,SUPABASE_KEY:env.VITE_SUPABASE_KEY},
  ai:{binding:'AI'},
  ratelimits:[{name:'IMAGE_LIMITER',namespace_id:'42251',simple:{limit:2,period:60}},{name:'LIMITER',namespace_id:'42250',simple:{limit:5,period:60}}]
},null,2))
