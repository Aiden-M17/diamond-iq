import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Test only. It trusts the token it is given, exactly as PostgREST trusts a token after checking its signature. */
const lit = (v: unknown): string => (v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${(typeof v === 'string' ? v : JSON.stringify(v)).replaceAll("'", "''")}'`)
const name = (s: string) => { if (!/^[a-z_]+$/.test(s)) throw new Error('bad name'); return s }
const psql = (user: string, text: string) => new Promise<{ code: number; out: string; err: string }>(r => { const p = spawn(process.env.PSQL!, ['-XqAt', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-h', process.env.PGHOST!, '-U', user, '-d', 'diq']); let out = '', err = ''; p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { err += d }); p.on('close', code => r({ code: code ?? 1, out, err })); p.stdin.end(text) })
const as = (sub: string | null, sql: string) => psql('authenticator', `begin; set local role ${sub ? 'authenticated' : 'anon'}; select set_config('request.jwt.claims', ${lit(JSON.stringify({ role: sub ? 'authenticated' : 'anon', sub }))}, true) \\g /dev/null\n${sql};\ncommit;`)
const columns = (s: string) => { const embed = /,?\s*groups\(([^)]*)\)/.exec(s); const base = s.replace(/,?\s*groups\([^)]*\)/, '').split(',').map(x => name(x.trim())).map(x => `x.${x}`); if (embed) base.push(`(select row_to_json(g) from (select ${embed[1]!.split(',').map(x => name(x.trim())).join(',')} from public.groups where id = x.group_id) g) as groups`); return base.join(', ') }
const where = (q: URLSearchParams) => [...q].filter(([k]) => !['select', 'order', 'offset', 'limit', 'on_conflict', 'columns'].includes(k)).map(([k, v]) => { const [op, ...r] = v.split('.'); const x = r.join('.'); return op === 'is' && x === 'null' ? `x.${name(k)} is null` : `x.${name(k)} ${{ eq: '=', gt: '>' }[op!]!} ${lit(x)}` })
const types: Record<string, string> = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' }
createServer((req, res) => {
  const u = new URL(req.url!, 'http://x'); let body = ''; req.on('data', d => { body += d }); req.on('end', async () => {
    const send = (code: number, x: unknown) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, prefer, content-type, accept-profile, content-profile, x-client-info, x-supabase-api-version, range, x-retry-count', 'access-control-allow-methods': '*' }); res.end(x === undefined ? '' : JSON.stringify(x)) }
    if (req.method === 'OPTIONS') return send(200, {})
    if (u.pathname.startsWith('/diamond-iq')) { let f = join('dist-cloud', u.pathname.slice('/diamond-iq'.length)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) return send(404, {}); res.writeHead(200, { 'content-type': types[f.split('.').pop()!] ?? 'text/plain' }); return res.end(readFileSync(f)) }
    if (u.pathname.startsWith('/lab/user')) { const id = u.searchParams.get('id')!; await psql('supabase_admin', `insert into auth.users(id) values (${lit(id)}) on conflict do nothing;`); return send(200, {}) }
    if (u.pathname.startsWith('/auth/')) return send(u.pathname.endsWith('logout') ? 204 : 400, undefined)
    let sub: string | null = null; try { sub = JSON.parse(Buffer.from((req.headers.authorization ?? '').split(' ')[1]!.split('.')[1]!, 'base64url').toString()).sub ?? null } catch { /* anonymous */ }
    try {
      const path = u.pathname.replace('/rest/v1/', ''); let sql: string
      if (path.startsWith('rpc/')) { const args = body ? (JSON.parse(body) as Record<string, unknown>) : {}; sql = `select to_json(public.${name(path.slice(4))}(${Object.entries(args).map(([k, v]) => `${name(k)} => ${k === 'p_pool_ids' ? `array[${(v as string[]).map(lit).join(',')}]::text[]` : lit(v)}`).join(', ')}))` }
      else if (req.method === 'GET') { const o = u.searchParams.get('order')?.split('.')[0]; const w = where(u.searchParams); sql = `select coalesce(json_agg(r), '[]') from (select ${columns(u.searchParams.get('select')!)} from public.${name(path)} x ${w.length ? `where ${w.join(' and ')}` : ''} ${o ? `order by x.${name(o)}` : ''} limit ${Number(u.searchParams.get('limit') ?? 1000)} offset ${Number(u.searchParams.get('offset') ?? 0)}) r` }
      else { const row = JSON.parse(body) as Record<string, unknown>; const k = Object.keys(row).map(name); sql = `insert into public.${name(path)} as x (${k.join(',')}) values (${Object.values(row).map(lit).join(',')}) on conflict (user_id) do update set ${k.filter(x => x !== 'user_id').map(x => `${x} = excluded.${x}`).join(', ')} returning json_build_object(${u.searchParams.get('select')!.split(',').map(c => `'${name(c)}', x.${c}`).join(',')})` }
      const r = await as(sub, sql); if (r.code) { const m = /ERROR: {2}(\w{5}): (.*)/.exec(r.err); return send(m?.[1] === '42501' ? 403 : 400, { code: m?.[1], message: m?.[2] ?? r.err, details: null, hint: null }) } const text = r.out.trim(); send(200, text ? JSON.parse(text) : null)
    } catch (e) { send(500, { message: String(e) }) }
  })
}).listen(5439, '127.0.0.1', () => console.log('lab ready'))
