// 개인정보 뺀 데이터를 '내' Apps Script 서버에 올리기 (사진·서류 파일은 올리지 않는다).
//   사용법: node load-to-my-backend.mjs <내 EXEC 주소> <관리자 비번> <clean.json>
//   전제: 내 Apps Script 에서 setup() 을 1번 실행한 상태(기본 관리자 admin / admin1234 → 곧바로 비번 변경 권장)
import fs from 'fs';
const [EXEC, PW, file] = process.argv.slice(2);
if (!EXEC || !PW || !file) { console.error('사용법: node load-to-my-backend.mjs <EXEC주소> <관리자비번> <clean.json>'); process.exit(1); }
if (/____/.test(EXEC)) { console.error('EXEC 주소가 아직 빈칸이에요. 내 Apps Script 를 배포한 뒤 나온 주소를 넣으세요.'); process.exit(1); }
const call = async (action, p) => (await fetch(EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...p }) })).json();
const login = await call('login', { username: 'admin', password: PW });
if (!login?.ok) { console.error('로그인 실패:', login?.error); process.exit(1); }
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const sv = await call('save', { token: login.token, data, force: 1 });
if (!sv?.ok) { console.error('저장 실패:', sv?.error || JSON.stringify(sv)); process.exit(1); }
const got = await call('get', { token: login.token });
const n = b => `${b.name}:s1=${(b.step1Rows || []).length} s2=${(b.step2Rows || []).length} auto=${(b.claudeStep2Rows || []).length}`;
const a = (data.brands || []).map(n).join(' | '), b = (got?.data?.brands || []).map(n).join(' | ');
console.log('올린 것  :', a); console.log('서버에서 :', b); console.log(a === b ? '✅ 행수 일치' : '⚠ 행수 불일치');
