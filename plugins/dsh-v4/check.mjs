// Run with node --test plugins/dsh-v4/check.mjs. No network or personal credentials.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, symlinkSync, existsSync, rmSync, readFileSync, statSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { compile } from './dsh-v4.mjs'

const file = fileURLToPath(new URL('./dsh-v4.mjs', import.meta.url))
const home = mkdtempSync(join(tmpdir(), 'dsh-v4-'))
const task = '请翻译 "$HOME" 和 $(date)\n第二行'
after(() => rmSync(home, {recursive:true, force:true}))
const link = join(home, 'plugin-link.mjs')
symlinkSync(file, link)
function run(args, input, stub = 'process.exit(88)', key = '') {
  const result = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent('globalThis.fetch=async(url,opts)=>{'+stub+'}'),
    link, ...args
  ], {input, encoding:'utf8', timeout:5000, env:{HOME:home, OPENROUTER_API_KEY:key}})
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.trim()
}

test('offline plan, direct mode and CLI agree, no shell interpolation', () => {
  const path = join(home, 'plan.txt')
  writeFileSync(path, '比较两种译法')
  assert.deepEqual(JSON.parse(run(['preview','--plan',path],task)), compile({task,plan:'比较两种译法'}))
  assert.deepEqual(JSON.parse(run(['preview','--direct'],task)).messages, [{role:'user',content:task}])
  for (const bad of [{task:''},{task,mode:'oops'},{task,plan:12},{task,mode:'direct',plan:'abc'},
                     {task:'x'.repeat(64001)},{task,endpoint:'https://example.org'}]) {
    assert.throws(() => compile(bad))
  }
})

const call = (name,args) => ({method:'tools/call', params:{name, arguments:args}})
const mcp = (requests,stub,key) => run(['mcp'], requests.map((r,i) =>
  JSON.stringify({jsonrpc:'2.0',id:i,...r})).join('\n')+'\n',stub,key).split('\n').map(line=>JSON.parse(line))

const engine = new URL('../../lib/universal.mjs', import.meta.url)
test('original DSH full plan reaches the preview unchanged', {skip:!existsSync(engine)}, async () => {
  const { createUniversalRuntime } = await import(engine)
  const runtime = createUniversalRuntime({
    dataDir:join(home,'data'), workspaceDir:join(home,'workspace'), skillsRoot:join(home,'skills')
  })
  await runtime.ensureReady()
  const workflow = 'translation'
  await runtime.callTool({action:'create', workflow})
  await runtime.callTool({action:'write_node',workflow,node:'translate',label:'翻译',content:'保留原文换行。'})
  const {plan} = await runtime.callTool({action:'compile',workflow,full:true})
  assert.match(plan,/保留原文换行/)
  const [row] = mcp([call('dsh_preview',{task,plan})])
  assert.ok(JSON.parse(row.result.content[0].text).messages[0].content.endsWith(plan))
})

test('stdio negotiation, notification, preview, missing key and bad tool', () => {
  const rows = mcp([{method:'initialize',params:{protocolVersion:'2025-03-26'}},
    {method:'notifications/initialized',id:undefined},{method:'tools/list'},
    call('dsh_preview',{task}),call('dsh_ask',{task}),call('other',{task}),{method:'ping'}])
  assert.deepEqual(rows.map(r=>r.id),[0,2,3,4,5,6])
  assert.equal(rows[0].result.protocolVersion,'2025-03-26')
  assert.deepEqual(rows[1].result.tools.map(t=>t.name),['dsh_preview','dsh_web','dsh_ask','dsh_status'])
  assert.deepEqual(JSON.parse(rows[2].result.content[0].text),compile({task}))
  assert.equal(rows[3].result.isError,true)
  assert.equal(rows[4].error.code,-32602)
  assert.deepEqual(rows[5].result,{})
})

test('review only includes the supplied excerpt and task as user data', () => {
  const previous = '这是一段引文。\n"</quote> $(date)"'
  const request = { task, mode:'review', previous }
  const path = join(home,'old answer.txt')
  writeFileSync(path, previous)
  const preview = JSON.parse(run(['preview','--review',path],task))
  assert.deepEqual(preview, compile(request))
  assert.equal(preview.messages[0].content.includes(previous),false)
  assert.deepEqual(JSON.parse(preview.messages[1].content),{task,previous})
  const [row] = mcp([call('dsh_preview',request)])
  assert.deepEqual(JSON.parse(row.result.content[0].text),preview)
  for (const bad of [{task,previous},{...request,previous:' '},{...request,previous:42},
    {...request,previous:undefined},{...request,plan:'extra'},{...request,previous:'a'.repeat(64000)}])
    assert.throws(() => compile(bad))
})

test('status is offline, excludes credentials and rejects parameters', () => {
  const [missing,invalid] = mcp([call('dsh_status',{}),call('dsh_status',{task})])
  assert.equal(JSON.parse(missing.result.content[0].text).configured,false)
  assert.equal(invalid.result.isError,true)
  const key = 'sk-or-test-only-fake'
  const [init,ok,leak] = mcp([{method:'initialize'},call('dsh_status',{}),
    call('dsh_ask',{task,mode:'review',previous:key})],undefined,key)
  const status = JSON.parse(ok.result.content[0].text)
  assert.equal(status.version,init.result.serverInfo.version)
  assert.equal(status.configured,true)
  assert.equal(leak.result.isError,true)
  assert.deepEqual(JSON.parse(run(['status'],'',undefined,key)),status)
  assert.doesNotMatch(JSON.stringify([status,leak]),/sk-or-test-only-fake/)
})

test('Mac installer handles spaces, preserves credentials and backs up changed scripts once',
  {skip:process.platform!=='darwin'}, () => {
    const dir = mkdtempSync(join(home,'install space '))
    const entry = join(dir,'.dsh-v4','dsh-v4.mjs')
    const secret = join(dir,'.dsh-v4','token')
    writeFileSync(join(dir,'hermes'),'#!/bin/sh\ntest "$1 $2 $3" = "mcp get dsh-v4"\n',{mode:0o700})
    const install = () => {
      const result = spawnSync('/bin/zsh',[fileURLToPath(new URL('./安装.command',import.meta.url))],
        {encoding:'utf8',timeout:10000,env:{HOME:dir,PATH:dir+':'+process.env.PATH}})
      assert.equal(result.status,0,result.stderr)
      const config = JSON.parse(result.stdout.split('\n').find(s=>s.startsWith('{"mcpServers"')))
      assert.deepEqual(config.mcpServers['dsh-v4'].args,[entry,'mcp'])
      assert.equal(statSync(entry).mode & 0o777,0o700)
    }
    install()
    writeFileSync(secret,'sk-or-test-only-fake',{mode:0o600})
    writeFileSync(entry,'old')
    install()
    install()
    assert.equal(readFileSync(secret,'utf8'),'sk-or-test-only-fake')
    assert.equal(readdirSync(join(dir,'.dsh-v4')).filter(s=>s.startsWith('dsh-v4.backup.')).length,1)
  })

test('one fixed request, no retries, no exposed credential or reasoning', () => {
  const [leak] = mcp([call('dsh_ask',{task,plan:'sk-or-test-only-fake'})], undefined, 'sk-or-test-only-fake')
  assert.equal(leak.result.isError, true)
  for(const status of [200,401,402,403,429,503]) {
    const [row] = mcp([call('dsh_ask',{task})], `
      if (globalThis.seen || url !== 'https://openrouter.ai/api/v1/chat/completions' ||
          opts.redirect !== 'error' || opts.method !== 'POST' || opts.headers.authorization !== 'Bearer sk-or-test-only-fake' ||
          JSON.parse(opts.body).model !== 'liquid/lfm-3-1.7b:free') process.exit(98)
      globalThis.seen=1
      return Response.json({model:'liquid/lfm-3-1.7b:free',usage:{cost:0},choices:[{message:{content:'ok sk-or-test-only-fake',reasoning_content:'PRIVATE'}}]},{status:${status}})
    `,'sk-or-test-only-fake')
    assert.doesNotMatch(JSON.stringify(row), /sk-or-test-only-fake|PRIVATE/)
    if(status===200) assert.equal(row.result.content[0].text,'ok [已隐藏]')
    else {
      assert.equal(row.result.isError,true)
      assert.match(row.result.content[0].text,new RegExp(String(status)))
    }
  }
})

test('short single requests with explicit routing and no paid fallback', () => {
  const free=compile({task})
  assert.equal(free.max_tokens,384)
  assert.deepEqual(free.provider,{max_price:{prompt:0,completion:0,request:0},allow_fallbacks:false})
  assert.throws(()=>compile({task,target:'auto'}))
  const pro=compile({task,target:'v4pro'})
  assert.equal(pro.model,'deepseek-ai/DeepSeek-V4-Pro-0813')
  assert.equal(pro.thinking.type,'disabled')
  const [missing]=mcp([call('dsh_ask',{task,target:'v4pro'})])
  assert.equal(missing.result.isError,true)
  const [local]=mcp([call('dsh_ask',{task,target:'local'})],`
    if(url!=='http://127.0.0.1:11582/api/chat'||opts.headers.authorization)process.exit(99)
    return Response.json({model:'dsh-lfm3:latest',message:{content:'ok'}})`)
  assert.equal(local.result.structuredContent.answer,'ok')
  for (const payload of [{model:free.model,usage:{cost:1}},{model:'other',usage:{cost:0}},{model:free.model}]) {
    const [item]=mcp([call('dsh_ask',{task})],'return Response.json('+JSON.stringify({...payload,choices:[{message:{content:'unexpected'}}]})+')','sk-or-test-only-fake')
    assert.equal(item.result.isError,true)
  }
})

test('V4 Pro uses only the dedicated token and endpoint', () => {
  const dir = mkdtempSync(join(home,'pro-'))
  const proc = spawnSync(process.execPath, ['--import','data:text/javascript,'+encodeURIComponent(`
    globalThis.fetch=async(url,opts)=>{
      const m=JSON.parse(opts.body)
      if(url!=='https://api-inference.modelscope.cn/v1/chat/completions'||opts.headers.authorization!=='Bearer ms-test-only'||m.provider||m.max_tokens!==384) process.exit(99)
      return Response.json({model:m.model,choices:[{message:{content:'ok'}}]})
    }`),file,'ask','--target','v4pro'],{input:task,encoding:'utf8',env:{HOME:dir,MODELSCOPE_TOKEN:'ms-test-only'}})
  assert.equal(proc.stdout.trim(),'ok',proc.stderr)
})

test('Ark is opt-in, pinned and capped across fresh MCP processes', () => {
  const root = join(home,'.dsh-v4')
  const secret = join(home,'.hermes','.env')
  const budget = join(root,'ark-budget.json')
  mkdirSync(root,{mode:0o700})
  mkdirSync(join(home,'.hermes'),{mode:0o700})
  const key = 'ark-test-only-0123456789123456789'
  const set = k => writeFileSync(secret,'ARK_API_KEY='+k+'\n',{mode:0o600})
  set(key)
  const bind = ['bind-ark','ARK_API_KEY','3000','--platform-capped']
  run(bind,'')
  assert.throws(()=>run(bind,''))
  assert.doesNotMatch(readFileSync(budget,'utf8'),/ark-test-only/)
  const read = () => JSON.parse(readFileSync(budget,'utf8')).remaining
  const args = {task,target:'v4pro',mode:'direct'}
  const ask = stub => mcp([call('dsh_ask',args)],stub)[0].result
  const model = 'deepseek-v4-pro-ga-260813'
  const stub = `
    const b=JSON.parse(opts.body)
    if (url!=='https://ark.cn-beijing.volces.com/api/v3/chat/completions'||opts.redirect!=='error'||
        opts.headers.authorization!=='Bearer ${key}'||b.model!=='${model}'||b.thinking.type!=='disabled'||
        b.tools||b.provider||b.max_tokens!==384) process.exit(99)
    return Response.json({model:b.model,usage:{total_tokens:29},choices:[{message:{content:'49'}}]})
  `
  const ok = ask(stub)
  assert.equal(ok.structuredContent.model,model)
  assert.equal(ok.structuredContent.localBudgetRemaining,2971)
  assert.equal(read(),2971)
  const snapshot = readFileSync(budget)
  for (const bad of [stub.replace('model:b.model',"model:'other'"),stub.replace('total_tokens:29','total_tokens:29,cost:1')]) {
    assert.equal(ask(bad).isError,true)
    assert.equal(read(),0)
    assert.equal(ask().isError,true)
    const report=JSON.parse(run(['status'],''))
    assert.equal(report.localBudgetRemaining,0)
    assert.match(report.proIssue,/停用/)
    writeFileSync(budget,snapshot)
  }
  assert.equal(ask('return Response.json({}, {status:429})').isError,true)
  const left = read()
  assert.ok(left<2971)
  set(key+'x')
  assert.equal(ask().isError,true)
  set(key)
  writeFileSync(budget+'.lock','')
  assert.equal(ask().isError,true)
  rmSync(budget+'.lock')
  assert.equal(read(),left)
  assert.equal(ask('throw Error()').isError,true)
  assert.ok(read()<left)
  assert.equal(ask().isError,true)
  writeFileSync(budget,'{}')
  assert.equal(ask().isError,true)
})

test('web prepares a short prompt only, with no credential or request', () => {
  const args = {task}
  const [row] = mcp([call('dsh_web',args)])
  const body = JSON.parse(row.result.content[0].text)
  assert.deepEqual(row.result.structuredContent,body)
  assert.equal(body.sent,false)
  assert.match(body.steps,/每次新对话.*384/)
  assert.equal(body.prompt,task)
  assert.equal(body.selector,'/deepseek-v4-pro')
  assert.equal(body.url,'https://console.volcengine.com/ark/region:cn-beijing/agent')
  assert.deepEqual(JSON.parse(run(['web'],task)),body)
  const previous='拒绝'
  const [review]=mcp([call('dsh_web',{task,previous,mode:'review'})])
  assert.ok(review.result.structuredContent.prompt.endsWith(JSON.stringify({task,previous})))
  for (const input of [{task,target:'local'},{task,plan:'x'},{task,previous},{task:'x'.repeat(4001)},
    {task:'ark-test-only-0123456789123456789'},{task:'hf_12345678901234'}]) {
    const [bad]=mcp([call('dsh_web',input)])
    assert.equal(bad.result.isError,true)
  }
  assert.throws(()=>run(['web','--target','local'],task))
})

test('Nemotron is explicit and free-only, checks the returned identity and cost', () => {
  const model = 'nvidia/nemotron-3.5-super-vl:free'
  const args = {task,target:'nemotron',mode:'direct'}
  const body = compile(args)
  assert.equal(body.model,model)
  assert.deepEqual(body.provider,compile({task}).provider)
  assert.equal(body.reasoning.enabled,false)
  assert.deepEqual(JSON.parse(run(['preview','--target','nemotron','--direct'],task)),body)
  for (const [id,cost,expected] of [[model,0,true],[model,1,false],[model,undefined,false],[compile({task}).model,0,false]]) {
    const result = {model:id,usage:{cost},choices:[{message:{content:'23'}}]}
    const [row] = mcp([call('dsh_ask',args)],`
      if (url!=='https://openrouter.ai/api/v1/chat/completions'||JSON.parse(opts.body).model!=='${model}') process.exit(98)
      return Response.json(${JSON.stringify(result)})
    `,'sk-or-test-only-fake')
    if (expected) assert.equal(row.result.structuredContent.answer,'23')
    else assert.equal(row.result.isError,true)
  }
})
