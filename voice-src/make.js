// 0.9.32 Makes the shared reading voices for myihsan.app (owner: "lazy load same like sports", "anyone can use, without key").
// Runs in the My-Ihsan-Web repo: Actions › Reading voices › Run workflow (key = the repo secret AZURE_TTS_KEY, never in the app or a file).
// Out: voice/<ms|ar>/<voice>/<hash>.mp3 + index.json {v, voice, h:[...]}. The app reads the index, then one clip the first time a line is read (MsVoice.kt).
// Clips that exist are kept, so running it again only makes what is missing. Slows down when Azure says "too many"; stops cleanly when the free quota is used up.
// By hand: AZURE_TTS_KEY=... node make.js [all|yasmin|osman|zariyah|hamed] [outDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const VOICES = {yasmin: ['ms', 'ms-MY', 'ms-MY-YasminNeural'], zariyah: ['ar', 'ar-SA', 'ar-SA-ZariyahNeural'], osman: ['ms', 'ms-MY', 'ms-MY-OsmanNeural'], hamed: ['ar', 'ar-SA', 'ar-SA-HamedNeural']};
const REGIONS = 'southeastasia malaysiawest eastus eastasia australiaeast japaneast westeurope eastus2 westus2 centralindia indonesiacentral uksouth northeurope westus westus3 centralus southcentralus northcentralus westcentralus japanwest koreacentral southindia uaenorth qatarcentral francecentral germanywestcentral switzerlandnorth switzerlandwest swedencentral norwayeast italynorth canadacentral canadaeast brazilsouth southafricanorth'.split(' ');
const hash = t => crypto.createHash('sha1').update(t, 'utf8').digest('hex').slice(0, 16);   // = MsVoice.hash (texts.json is already tidied)
const wait = ms => new Promise(r => setTimeout(r, ms));
const ssml = (v, t) => { const x = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); return `<speak version='1.0' xml:lang='${v[1]}'><voice name='${v[2]}'>${v[0] === 'ar' ? `<prosody rate='-12%'>${x}</prosody>` : x}</voice></speak>`; };
async function findRegion(key){ let seen = 0;
  for(const r of REGIONS){ try{ const a = await fetch(`https://${r}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {method: 'POST', headers: {'Ocp-Apim-Subscription-Key': key, 'Content-Length': '0'}, signal: AbortSignal.timeout(8000)}); if(a.status === 200) return r; seen = a.status; }catch(e){} }
  throw new Error('Azure refused the key in every region' + (seen ? ' (HTTP ' + seen + ')' : '') + '. Copy KEY 1 from the Speech resource again.'); }
async function make({key, which = 'all', out, texts, pause = 250, back = 20000, until = Infinity}){
  const region = await findRegion(key), res = {region, made: 0, failed: 0, stop: ''}; console.log('Key works, region ' + region);
  for(const n of which === 'all' ? Object.keys(VOICES) : [which]){ const v = VOICES[n]; if(!v) throw new Error('unknown voice ' + n);
    const dir = path.join(out, v[0], n), T = texts[v[0]]; fs.mkdirSync(dir, {recursive: true}); let made = 0;
    for(const t of T){ const f = path.join(dir, hash(t) + '.mp3'); if(res.stop) break; if(fs.existsSync(f)) continue;
      for(let tries = 0; ; tries++){ if(Date.now() > until){ res.stop = 'time'; break; } let st = 0, buf = null;
        try{ const a = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {method: 'POST', headers: {'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'IhsanVoices'}, body: ssml(v, t), signal: AbortSignal.timeout(30000)}); st = a.status; if(st === 200) buf = Buffer.from(await a.arrayBuffer()); }catch(e){}
        if(buf && buf.length > 500){ fs.writeFileSync(f, buf); made++; await wait(pause); break; }
        if(st === 401 || st === 403){ res.stop = 'HTTP ' + st; break; }
        if((st === 429 && tries >= 12) || (st !== 429 && tries >= 2)){ if(st === 429) res.stop = 'HTTP 429'; else { res.failed++; console.log('skipped (HTTP ' + st + '): ' + t.slice(0, 40)); } break; }
        await wait(st === 429 ? back : back / 10); } }
    const h = T.map(hash).filter(x => fs.existsSync(path.join(dir, x + '.mp3'))); fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({v: n, voice: v[2], h})); res.made += made;
    console.log(`${n}: ${made} new, ${h.length} of ${T.length} ready`); }
  if(res.stop) console.log('Stopped early (' + res.stop + '). What is made is kept: run it again later to go on.'); return res; }
module.exports = {make, hash, VOICES, ssml};
if(require.main === module){ const key = (process.env.AZURE_TTS_KEY || '').replace(/\s+/g, ''); if(key.length < 16){ console.error('AZURE_TTS_KEY is missing: repo Settings › Secrets and variables › Actions › New repository secret.'); process.exit(1); }
  make({key, which: process.argv[2] || 'all', out: process.argv[3] || path.join(__dirname, '../voice'), texts: JSON.parse(fs.readFileSync(path.join(__dirname, 'texts.json'), 'utf8')), until: Date.now() + 5 * 3600e3}).catch(e => { console.error(e.message); process.exit(1); }); }
