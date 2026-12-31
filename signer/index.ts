// Logging in with a Nostr signer. Bundled into js/vendor/signer.js (npm run signer) and only downloaded when someone opens a connection:
// playing never needs it. To log in it asks for ONE signature. Only if the player wants to post challenges is the connection to their signer kept (a
// Link: an app key of ours, never theirs), and then each note is signed when they press the button.
import { generateSecretKey, verifyEvent, type Event } from 'nostr-tools'
import { SimplePool } from 'nostr-tools/pool'
import { bytesToHex, hexToBytes } from 'nostr-tools/utils'
import { encode } from 'uqr'
import { Nip46Client } from './nip46.js'

const HEX64 = /^[0-9a-f]{64}$/
const NAME = 'DinoPixel'
const LOGIN = 'sign_event:27235', NOTES = LOGIN + ',sign_event:1'
/** Where a phone signer answers to our QR (Clave listens on the first one). Same pair as Quill. */
const PAIR_RELAYS = ['wss://relay.powr.build', 'wss://relay.damus.io']
const APPROVE_MS = 180_000

export interface Challenge { challenge: string; url: string }
interface Template { kind: number; content: string; tags: string[][]; created_at: number }
/** How to reach the player's signer again. */
export interface Link { secret: string; signer: string; relays: string[] }
export interface Login { event: Event; link?: Link }
interface Opts { keep?: boolean; signal?: AbortSignal; onAuthUrl?: (url: string) => void; relays?: string[]; loopback?: boolean }

const template = (c: Challenge): Template => ({ kind: 27235, content: '', created_at: Math.floor(Date.now() / 1000), tags: [['u', c.url], ['method', 'POST'], ['challenge', c.challenge]] })

/** What the signer returned must be exactly what was asked for. (The server checks it again.) */
function checked(raw: unknown, t: Template): Event {
  const e = raw as Event
  if (!e || e.kind !== t.kind || e.content !== t.content || Math.abs(e.created_at - t.created_at) > 300 || JSON.stringify(e.tags) !== JSON.stringify(t.tags) || !verifyEvent(e)) throw new Error('bad-answer')
  return { id: e.id, pubkey: e.pubkey, created_at: e.created_at, kind: e.kind, tags: e.tags, content: e.content, sig: e.sig }
}

function until<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  return new Promise((ok, no) => {
    const stop = () => no(new Error('cancelled')), t = setTimeout(() => no(new Error('timeout')), APPROVE_MS)
    if (signal?.aborted) stop()
    signal?.addEventListener('abort', stop, { once: true })
    p.then(ok, no).finally(() => { clearTimeout(t); signal?.removeEventListener('abort', stop) })
  })
}

interface Nip07 { signEvent(t: Template): Promise<unknown> }
export const hasExtension = (): boolean => typeof (window as { nostr?: Nip07 }).nostr?.signEvent === 'function'

/** NIP-07: a browser extension. */
export const viaExtension = async (c: Challenge, o: Opts = {}): Promise<Login> => ({ event: await askExtension(template(c), o) })
async function askExtension(t: Template, o: Opts): Promise<Event> {
  const x = (window as { nostr?: Nip07 }).nostr
  if (!x) throw new Error('no-extension')
  return checked(await until(x.signEvent({ ...t, tags: t.tags.map((g) => [...g]) }), o.signal), t)
}

/** Runs `fn` with a client that is thrown away afterwards; coming back to the page asks the relays at once (phones suspend it meanwhile). */
async function withClient<T>(secret: Uint8Array, relays: string[], o: Opts, fn: (k: Nip46Client) => Promise<T>): Promise<T> {
  const pool = new SimplePool()
  const k = new Nip46Client({ pool, relays, secret, onAuthUrl: (u) => { if (/^https:\/\//.test(u)) o.onAuthUrl?.(u) } })
  const wake = () => { if (!document.hidden) k.wake() }
  document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake)
  try { return await fn(k) } finally {
    document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake)
    k.close()
    setTimeout(() => { try { pool.close(relays) } catch { /* already closed */ } }, 100)
  }
}
const askSignature = async (k: Nip46Client, t: Template, o: Opts): Promise<Event> => {
  return checked(JSON.parse(await k.request('sign_event', [JSON.stringify(t)], { timeoutMs: APPROVE_MS, signal: o.signal })), t)
}

/** NIP-46 with an address the player pastes. Throws 'bad-address' before talking to anyone if it is not one. */
export async function viaBunker(address: string, c: Challenge, o: Opts = {}): Promise<Login> {
  let u: URL
  try { u = new URL(address.trim()) } catch { throw new Error('bad-address') }
  const signer = (u.hostname || u.pathname.replace(/^\/+/, '')).toLowerCase()
  const relays = [...new Set(u.searchParams.getAll('relay'))].filter((r) => /^wss:\/\/[^\s/]+/.test(r) || (o.loopback && /^ws:\/\/localhost[:/]/.test(r))).slice(0, 5)
  if (u.protocol !== 'bunker:' || !HEX64.test(signer) || !relays.length) throw new Error('bad-address')
  const secret = generateSecretKey()
  return withClient(secret, relays, o, async (k) => {
    k.setSigner(signer)
    await k.request('connect', [signer, u.searchParams.get('secret') ?? '', o.keep ? NOTES : LOGIN], { timeoutMs: APPROVE_MS, signal: o.signal })
    return { event: await askSignature(k, template(c), o), ...(o.keep ? { link: { secret: bytesToHex(secret), signer, relays } } : {}) }
  })
}

/** NIP-46 the other way round: we show a link (as a QR, or to open on this phone) and the signer answers to it. */
export function viaLink(getChallenge: () => Promise<Challenge>, o: Opts = {}): { uri: string; qr: string; done: Promise<Login> } {
  const secret = generateSecretKey(), relays = o.relays ?? PAIR_RELAYS, word = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
  const since = Math.floor(Date.now() / 1000)
  let uri = ''
  const done = withClient(secret, relays, o, async (k) => {
    uri = `nostrconnect://${k.pubkey}?` + [...relays.map((r) => 'relay=' + encodeURIComponent(r)), 'secret=' + word, 'perms=' + encodeURIComponent(o.keep ? NOTES : LOGIN), 'name=' + NAME, 'url=' + encodeURIComponent(location.origin)].join('&')
    const signer = await k.waitForPairing(word, since, { timeoutMs: APPROVE_MS * 2, signal: o.signal })
    k.setSigner(signer)
    return { event: await askSignature(k, template(await getChallenge()), o), ...(o.keep ? { link: { secret: bytesToHex(secret), signer, relays } } : {}) } // asked for now: scanning takes a while and it lasts minutes
  })
  return { uri, qr: qrPath(uri), done }
}

/* ---- posting a challenge ---- */
const LOOKUP_RELAYS = ['wss://purplepag.es', 'wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.hivescope.xyz']
const DEFAULT_RELAYS = ['wss://relay.hivescope.xyz', 'wss://nos.lol', 'wss://relay.primal.net']

/** Signs a note: through the kept connection, or with the extension when there is none. It must come back signed by `author`, exactly as asked. */
export async function signNote(link: Link | null, author: string, content: string, tags: string[][], o: Opts = {}): Promise<Event> {
  const t: Template = { kind: 1, content, tags, created_at: Math.floor(Date.now() / 1000) }
  let e: Event
  if (link) {
    if (!HEX64.test(link.secret) || !HEX64.test(link.signer)) throw new Error('no-signer')
    e = await withClient(hexToBytes(link.secret), link.relays, o, (k) => { k.setSigner(link.signer); return askSignature(k, t, o) })
  } else e = await askExtension(t, o)
  if (e.pubkey !== author) throw new Error('other-account')
  return e
}

/** Where the author publishes (their NIP-65 list), or a few common relays; then sends it. The relays that took it. */
export async function publish(e: Event, o: Opts = {}): Promise<string[]> {
  const pool = new SimplePool(), lookup = o.relays ?? LOOKUP_RELAYS
  const ok = (r: string) => /^wss:\/\/[^\s/]+/.test(r) || (!!o.loopback && /^ws:\/\/localhost[:/]/.test(r))
  let to: string[] = []
  try {
    const lists = await pool.querySync(lookup, { kinds: [10002], authors: [e.pubkey], limit: 1 }, { maxWait: 4000 })
    const list = lists.filter((x) => x.pubkey === e.pubkey && verifyEvent(x)).sort((a, b) => b.created_at - a.created_at)[0]
    to = [...new Set((list?.tags ?? []).filter((t) => t[0] === 'r' && t[1] && t[2] !== 'read' && ok(t[1])).map((t) => t[1]!))].slice(0, 8)
  } catch { /* the usual ones, then */ }
  if (!to.length) to = o.relays ?? DEFAULT_RELAYS
  const late = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 8000))])
  const sent = await Promise.allSettled(pool.publish(to, e).map(late))
  setTimeout(() => { try { pool.close([...new Set([...lookup, ...to])]) } catch { /* already closed */ } }, 100)
  return to.filter((_, i) => sent[i]!.status === 'fulfilled')
}

/** The QR as one SVG path, in a square of `size` cells: "size path". */
function qrPath(text: string): string {
  const { data, size } = encode(text, { ecc: 'L', border: 2 })
  let d = ''
  data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z` }))
  return size + ' ' + d
}
