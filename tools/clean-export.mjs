// 개인정보를 뺀 데이터 파일 만들기.
//   사용법: node clean-export.mjs <원본.json> <결과.json> [--keep-rate] [--keep-memo]
//   원본: {brands:[...]} 또는 {meta, data:{brands:[...]}} 형태 둘 다 읽는다.
//   빼는 것: 실명·연락처·주소·계좌·주민번호·신분증·계약서링크·이메일·송장·수령자, 개인정보 표 전체, 정산 전체,
//            담당자(알바) 이름, 회사 시트 링크, 계약서 양식, 메모(기본), 모델료(기본)
//   마지막에 전화번호·이메일·주민번호 모양이 남았는지 검사하고, 남았으면 실패 처리한다.
import fs from 'fs';
const [inp, out, ...flags] = process.argv.slice(2);
if (!inp || !out) { console.error('사용법: node clean-export.mjs <원본.json> <결과.json> [--keep-rate] [--keep-memo]'); process.exit(1); }
const keepRate = flags.includes('--keep-rate'), keepMemo = flags.includes('--keep-memo');

let src = JSON.parse(fs.readFileSync(inp, 'utf8'));
if (src.data && !src.brands) src = src.data;

const DROP_KEY = /phone|address|bank|rrn|idfile|realname|recipient|tracking|contracturl|email|account|requester|holder/i;
const DROP_TABLE = new Set(['privacyRows']);
const DROP_ROOT = new Set(['settlements', 'paList']);
const DROP_BRAND = new Set(['sheetLinks', 'contractTemplate']);
const MEMO_KEY = /^(memo|notes|feedMemo|thread|reviewReq|note|adminReply)$/;   // 메모·대화 기록(사람이 쓴 글에는 개인정보가 섞일 수 있다)
const stat = { removedKeys: 0, droppedRows: 0 };

function scrub(v) {
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (DROP_KEY.test(k)) { stat.removedKeys++; continue; }
      if (!keepRate && k === 'rate') { stat.removedKeys++; continue; }
      if (!keepMemo && MEMO_KEY.test(k)) { stat.removedKeys++; continue; }
      o[k] = scrub(x);
    }
    return o;
  }
  return v;
}

const res = { brands: [] };
for (const b of src.brands || []) {
  const nb = {};
  for (const [k, v] of Object.entries(b)) {
    if (DROP_BRAND.has(k)) continue;
    if (DROP_TABLE.has(k)) { stat.droppedRows += (v || []).length; nb[k] = []; continue; }
    nb[k] = scrub(v);
  }
  res.brands.push(nb);
}
for (const k of Object.keys(src)) if (!['brands', ...DROP_ROOT].includes(k)) res[k] = scrub(src[k]);
res.settlements = []; res.paList = [];

const text = JSON.stringify(res);
// 인스타 주소(공개 아이디)에 든 숫자는 전화번호가 아니므로 검사에서 뺀다
const scanText = text.replace(/instagram\.com\/[^"\s]*/g, '');
const LEAK = [
  ['전화번호', /01[016789]-?\d{3,4}-?\d{4}/g],
  ['이메일', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ['주민번호', /(?<!\d)\d{6}-[1-4]\d{6}(?!\d)/g],   // 하이픈 형식만 본다(하이픈 없는 13자리는 타임스탬프·번호와 구분이 안 된다. 주민번호 칸 자체는 키 이름으로 이미 뺀다)
  ['드라이브 링크', /drive\.google\.com|docs\.google\.com/g],
];
let leak = 0;
for (const [name, re] of LEAK) { const n = (scanText.match(re) || []).length; if (n) { console.error(`⚠ ${name} 모양이 ${n}건 남아 있어요`); leak += n; } }
if (leak) { console.error('→ 결과 파일을 만들지 않았어요. 남은 곳을 찾아 지운 뒤 다시 하세요.'); process.exit(2); }
fs.writeFileSync(out, text, 'utf8');
console.log('✅ 완료:', out);
console.log('  뺀 항목', stat.removedKeys, '개 · 비운 개인정보 행', stat.droppedRows, '개');
for (const b of res.brands) console.log('  ', b.name, '— 리스트업', (b.step1Rows || []).length, '/ 컨택', (b.step2Rows || []).length, '/ 자동리스트업', (b.claudeStep2Rows || []).length);
