// Actual Hono, Drizzle and Lucia persistence; only the Google provider boundary is synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { requestSQLite } from './helpers/request-sqlite.mjs';
import { customerIdentity } from './helpers/customer-session.mjs';
import { safeCustomerReturn } from '../functions/lib/customerAccess.ts';
import { customerLinkPath } from '../public/customer-access.js';

const bundled = await build({ entryPoints:['functions/api/auth.ts'], bundle:true, platform:'node',format:'esm',write:false,
  plugins:[{name:'local-google-provider',setup(builder){
    builder.onResolve({filter:/^arctic$/},()=>({path:'google-provider',namespace:'local-oauth'}));
    builder.onLoad({filter:/.*/,namespace:'local-oauth'},()=>({contents:`
      export const generateState=()=> 'fixture-state';
      export const generateCodeVerifier=()=> 'fixture-verifier';
      export class Google {
        createAuthorizationURL(state,verifier,scopes){
          if(verifier!=='fixture-verifier'||!scopes.includes('email'))throw Error('Invalid PKCE setup');
          return new URL('https://accounts.google.com/o/oauth2/v2/auth?state='+state);
        }
        async validateAuthorizationCode(code,verifier){
          if(code!=='fixture-code'||verifier!=='fixture-verifier')throw Error('Invalid authorization exchange');
          return {accessToken:()=> 'fixture-access-token'};
        }
      }
      export class Kakao {
        constructor(id,secret,redirect){this.redirect=redirect;}
        createAuthorizationURL(state,scopes){
          if(scopes.length)throw Error('Kakao scopes come from the app settings');
          return new URL('https://kauth.kakao.com/oauth/authorize?state='+state+'&redirect_uri='+encodeURIComponent(this.redirect));
        }
        async validateAuthorizationCode(code){
          if(code!=='kakao-code')throw Error('Invalid authorization exchange');
          return {accessToken:()=> 'kakao-access-token'};
        }
      }` }));
  }}] });
const auth=(await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'))).default;
const env={ENVIRONMENT:'production',GOOGLE_CLIENT_ID:'fixture-id',GOOGLE_CLIENT_SECRET:'fixture-secret',KAKAO_CLIENT_ID:'kakao-fixture-id',KAKAO_CLIENT_SECRET:'kakao-fixture-secret',
  NAVER_CLIENT_ID:'naver-fixture-id',NAVER_CLIENT_SECRET:'naver-fixture-secret'};
const naverProfile=(response={})=>({resultcode:'00',message:'success',response:{id:'naver-fixture-subject',nickname:'네이버 합성 고객',profile_image:'https://phinf.naver.invalid/p.png',...response}});
const validProfile=()=>({sub:'google-fixture-customer',email:'owner@gmail.com',email_verified:true,name:'합성 고객',picture:'https://images.example.invalid/avatar.png'});
const kakaoProfile=(account={})=>({id:4242,properties:{nickname:'카카오 합성 고객'},kakao_account:{profile:{nickname:'카카오 합성 고객',profile_image_url:'https://k.kakaocdn.invalid/p.jpg',is_default_image:false},...account}});
function fixture(t){
  const DB=requestSQLite(t,null,{skipInsert:true});
  DB.raw.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,google_id TEXT UNIQUE,email TEXT UNIQUE,name TEXT,role TEXT,avatar_url TEXT,password_hash TEXT);
    CREATE TABLE sessions(id TEXT PRIMARY KEY,user_id TEXT,expires_at INTEGER);`);
  let profile=validProfile(),status=200,calls=0,kakao=kakaoProfile(),kakaoCalls=0,naver=naverProfile(),naverCalls=0;
  const original=globalThis.fetch;
  globalThis.fetch=async(url,init)=>{
    if(url==='https://nid.naver.com/oauth2.0/token'){
      naverCalls++;const body=new URLSearchParams(init.body);
      assert.equal(body.get('state'),'naver-state');assert.equal(body.get('client_secret'),'naver-fixture-secret');
      return Response.json(body.get('code')==='naver-code'?{access_token:'naver-access-token'}:{error:'invalid_request'});
    }
    if(url==='https://openapi.naver.com/v1/nid/me'){
      naverCalls++;assert.equal(init.headers.Authorization,'Bearer naver-access-token');
      return Response.json(naver);
    }
    if(url==='https://kapi.kakao.com/v2/user/me'){
      kakaoCalls++;assert.equal(init.headers.Authorization,'Bearer kakao-access-token');
      return Response.json(kakao);
    }
    calls++;assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');
    assert.equal(init.headers.Authorization,'Bearer fixture-access-token');
    return Response.json(profile,{status});
  };
  t.after(()=>{globalThis.fetch=original;});
  const request=(path,cookie)=>auth.request('https://site.invalid'+path,{headers:cookie?{cookie}:{}},{...env,DB});
  const callback=(redirect='/',extra='')=>request('/login/google/callback?code=fixture-code&state=fixture-state'+extra,
    'google_oauth_state=fixture-state; google_code_verifier=fixture-verifier; post_login_redirect='+encodeURIComponent(redirect));
  const kakaoCallback=(redirect='/',state='kakao-state')=>request('/login/kakao/callback?code=kakao-code&state='+state,
    'kakao_oauth_state=kakao-state; post_login_redirect='+encodeURIComponent(redirect));
  const naverCallback=(redirect='/',state='naver-state',code='naver-code')=>request('/login/naver/callback?code='+code+'&state='+state,
    'naver_oauth_state=naver-state; post_login_redirect='+encodeURIComponent(redirect));
  return {DB,request,callback,kakaoCallback,naverCallback,get calls(){return calls;},get kakaoCalls(){return kakaoCalls;},get naverCalls(){return naverCalls;},
    setProfile(value,code=200){profile=value;status=code;},setKakao(value){kakao=value;},setNaver(value){naver=value;}};
}
const cleared=(response,name)=>assert.ok(response.headers.getSetCookie().some(value=>value.startsWith(name+'=;')&&value.includes('Max-Age=0')),name);

test('고객 복귀 주소는 원래 문서의 경로·쿼리를 보존하고 외부 주소·역슬래시·제어문자를 거절한다',()=>{
  const original='/계약서.html?t=customer-fixture&from=notice#signature';
  assert.equal(safeCustomerReturn(original),original);
  for(const value of ['https://evil.invalid','//evil.invalid','/\\evil.invalid','/\nevil.invalid','/\revil.invalid','/\tevil.invalid','/%5Cevil.invalid','/%2F%2Fevil.invalid','/%0aevil.invalid','javascript:alert(1)',null]){
    assert.equal(safeCustomerReturn(value),'/');
  }
});

test('Google 로그인 시작은 PKCE·state·복귀 주소를 HttpOnly로 보관하며 새 요청에 복귀 주소가 없으면 이전 쿠키를 지운다',async t=>{
  const f=fixture(t),target='/내견적.html?t=fixture-customer-key';
  let response=await f.request('/login/google?redirect='+encodeURIComponent(target));
  assert.equal(response.status,302);assert.equal(new URL(response.headers.get('Location')).hostname,'accounts.google.com');
  for(const name of ['google_oauth_state','google_code_verifier','post_login_redirect']){
    const cookie=response.headers.getSetCookie().find(value=>value.startsWith(name+'='));
    assert.ok(cookie);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Lax/);assert.match(cookie,/Secure/);
  }
  response=await f.request('/login/google','post_login_redirect=%2Fold');cleared(response,'post_login_redirect');
  response=await f.request('/login/google?redirect='+encodeURIComponent('/\\evil.invalid'));cleared(response,'post_login_redirect');
  assert.equal(f.calls,0);
});

test('잘못된 OAuth state·누락 PKCE는 Google에 접근하지 않고 로그인 쿠키를 만료시킨다',async t=>{
  const f=fixture(t);
  for(const cookie of [undefined,'google_oauth_state=wrong; google_code_verifier=fixture-verifier','google_oauth_state=fixture-state']){
    const response=await f.request('/login/google/callback?code=fixture-code&state=fixture-state',cookie);
    assert.equal(response.status,302);assert.equal(response.headers.get('Location'),'/login?error=google_state');
    cleared(response,'google_oauth_state');cleared(response,'google_code_verifier');
  }
  assert.equal(f.calls,0);assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
});

test('검증되지 않은 이메일·userinfo 오류는 Google 계정과 고객 세션을 만들지 않는다',async t=>{
  const f=fixture(t);
  for(const [profile,status] of [[{...validProfile(),email_verified:false},200],[{...validProfile(),email_verified:'true'},200],[{...validProfile(),sub:''},200],[{...validProfile(),email:''},200],[validProfile(),503]]){
    f.setProfile(profile,status);const response=await f.callback('/mypage');
    assert.equal(response.headers.get('Location'),'/login?error=google_failed&returnTo=%2Fmypage');
    assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
    assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
  }
});

test('Google 고객은 서버가 정한 일반 계정으로 생성되고 실제 Lucia 세션으로 원래 안내 링크에 돌아온다',async t=>{
  const f=fixture(t),target='/내견적.html?t=original-customer-link';
  const response=await f.callback(target);assert.equal(response.status,302);
  assert.equal(decodeURI(response.headers.get('Location')),target);
  const user=f.DB.raw.prepare('SELECT * FROM users').get();assert.equal(user.google_id,validProfile().sub);assert.equal(user.role,'user');
  const cookie=response.headers.getSetCookie().find(value=>value.startsWith('auth_session='));
  assert.ok(cookie);assert.match(cookie,/Secure/);assert.match(cookie,/HttpOnly/);
  const me=await f.request('/me',cookie.split(';')[0]);assert.equal((await me.json()).user.id,user.id);
  cleared(response,'post_login_redirect');cleared(response,'google_oauth_state');cleared(response,'google_code_verifier');
});

test('관리자가 보낸 견적의 연결 화면과 원본 링크가 Google 로그인 왕복 후에도 보존된다', async t => {
  const f = fixture(t), token = 'original-admin-quote-token';
  const target = customerLinkPath('request', token, '/내견적?t=' + token);
  const start = await f.request('/login/google?redirect=' + encodeURIComponent(target));
  const cookie = start.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  const callback = await f.request('/login/google/callback?code=fixture-code&state=fixture-state', cookie);
  assert.equal(callback.status, 302);
  assert.equal(callback.headers.get('Location'), target);
  assert.ok(callback.headers.getSetCookie().some(value => value.startsWith('auth_session=')));
});

test('Google 이메일이 관리자 또는 다른 Google 계정과 충돌하면 기존 계정·세션에 연결하지 않는다',async t=>{
  for(const [role,googleId] of [['admin',null],['user','google-different']])await t.test(`${role} ${googleId}`,async sub=>{
    const f=fixture(sub);f.DB.raw.prepare('INSERT INTO users(id,email,role,google_id,password_hash) VALUES(?,?,?,?,?)')
      .run('existing',validProfile().email,role,googleId,role==='admin'?'stored-admin-password':null);
    const response=await f.callback('/mypage');assert.equal(response.headers.get('Location'),'/login?error=google_linked&returnTo=%2Fmypage');
    assert.equal(f.DB.raw.prepare('SELECT google_id FROM users').get().google_id,googleId);
    assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
  });
});

test('현재 이메일 소유권을 Google이 보증하지 않는 외부 이메일은 verified=true만으로 기존 계정을 연결하지 않는다',async t=>{
  const f=fixture(t),email='previous-owner@example.invalid';
  f.setProfile({...validProfile(),email});
  f.DB.raw.prepare('INSERT INTO users(id,email,role) VALUES(?,?,?)').run('legacy-owner',email,'user');
  const response=await f.callback('/mypage');assert.equal(response.headers.get('Location'),'/login?error=google_linked&returnTo=%2Fmypage');
  assert.equal(f.DB.raw.prepare('SELECT google_id FROM users').get().google_id,null);
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
});

test('이미 연결한 Google sub는 이메일 변경과 관계없이 같은 계정으로 로그인하며 악성 복귀 주소는 홈으로 제한한다',async t=>{
  const f=fixture(t);f.DB.raw.prepare('INSERT INTO users(id,email,google_id,role) VALUES(?,?,?,?)').run('existing-google-owner','old@gmail.com',validProfile().sub,'user');
  const response=await f.callback('/\\evil.invalid');assert.equal(response.headers.get('Location'),'/');
  assert.equal(f.DB.raw.prepare('SELECT user_id FROM sessions').get().user_id,'existing-google-owner');
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,1);
});

test('레거시 관리자 문서 확인은 실제 토큰·관리자 세션만 검증하고 계정이나 세션을 만들지 않는다', async t => {
  const f = fixture(t);
  const customer = customerIdentity(f.DB, { user: 'preview-customer' });
  const admin = customerIdentity(f.DB, { user: 'preview-admin', role: 'admin', google: false });
  const check = (headers = {}, configuration = {}) => auth.request('https://site.invalid/legacy-admin/check?preview=1&adminPrint=1', {
    method: 'POST', headers: { Origin: 'https://site.invalid', ...headers },
  }, { ...env, DB: f.DB, ADMIN_TOKEN: 'actual-legacy-fixture', ...configuration });
  for (const headers of [{}, { 'x-admin-token': 'forged' }, customer]) {
    const response = await check(headers); assert.equal(response.status, 401); assert.deepEqual(await response.json(), { ok: false, code: 'access_denied' });
    assert.equal(response.headers.has('Set-Cookie'), false); assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
  let response = await check({ 'x-admin-token': 'actual-legacy-fixture' });
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), { ok: true, legacyAdmin: true });
  assert.equal(response.headers.has('Set-Cookie'), false);
  response = await check(admin); assert.equal(response.status, 200); assert.deepEqual(await response.json(), { ok: true, legacyAdmin: false });
  response = await check({ 'x-admin-token': 'actual-legacy-fixture' }, { ADMIN_TOKEN: '' }); assert.equal(response.status, 401);
  for (const headers of [{ Origin: 'https://outside.invalid' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    response = await check({ 'x-admin-token': 'actual-legacy-fixture', ...headers }); assert.equal(response.status, 403);
  }
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 2); assert.equal(f.calls, 0);
});

test('카카오 로그인 시작은 state·복귀 주소를 HttpOnly로 두고, 키가 없으면 카카오로 보내지 않는다',async t=>{
  const f=fixture(t),target='/mypage/estimates';
  let response=await f.request('/login/kakao?redirect='+encodeURIComponent(target));
  assert.equal(response.status,302);
  const location=new URL(response.headers.get('Location'));
  assert.equal(location.hostname,'kauth.kakao.com');
  assert.equal(location.searchParams.get('redirect_uri'),'https://site.invalid/api/auth/login/kakao/callback');
  for(const name of ['kakao_oauth_state','post_login_redirect']){
    const cookie=response.headers.getSetCookie().find(value=>value.startsWith(name+'='));
    assert.ok(cookie,name);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Lax/);assert.match(cookie,/Secure/);
  }
  response=await auth.request('https://site.invalid/login/kakao?redirect=%2Fmypage',{},{...env,KAKAO_CLIENT_SECRET:'',DB:f.DB});
  assert.equal(response.headers.get('Location'),'/login?error=kakao_setup&returnTo=%2Fmypage');
});

test('카카오 state가 맞지 않거나 사용자가 취소하면 카카오에 묻지 않고 세션도 만들지 않는다',async t=>{
  const f=fixture(t);
  let response=await f.kakaoCallback('/mypage','other-state');
  assert.equal(response.headers.get('Location'),'/login?error=kakao_state&returnTo=%2Fmypage');
  cleared(response,'kakao_oauth_state');
  response=await f.request('/login/kakao/callback?error=access_denied&state=kakao-state','kakao_oauth_state=kakao-state');
  assert.equal(response.headers.get('Location'),'/login?error=kakao_cancelled');
  f.setKakao({kakao_account:{}});
  response=await f.kakaoCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/login?error=kakao_failed&returnTo=%2Fmypage');
  assert.equal(f.kakaoCalls,1);
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
});

test('카카오 고객은 일반 계정으로 만들어지고 다음 로그인도 같은 계정이며, 인증 안 된 이메일은 저장하지 않는다',async t=>{
  const f=fixture(t);
  f.setKakao(kakaoProfile({email:'unverified@example.invalid',is_email_valid:true,is_email_verified:false}));
  let response=await f.kakaoCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/mypage');
  const user=f.DB.raw.prepare('SELECT * FROM users').get();
  assert.equal(user.role,'user');assert.equal(user.google_id,null);assert.equal(user.email,null);
  assert.equal(user.name,'카카오 합성 고객');assert.equal(user.avatar_url,'https://k.kakaocdn.invalid/p.jpg');
  assert.deepEqual({...f.DB.raw.prepare('SELECT provider, subject, user_id FROM oauth_accounts').get()},{provider:'kakao',subject:'4242',user_id:user.id});
  const cookie=response.headers.getSetCookie().find(value=>value.startsWith('auth_session='));
  assert.ok(cookie);
  const me=await f.request('/me',cookie.split(';')[0]);assert.equal((await me.json()).user.id,user.id);
  cleared(response,'post_login_redirect');cleared(response,'kakao_oauth_state');

  response=await f.kakaoCallback('/\\evil.invalid');
  assert.equal(response.headers.get('Location'),'/');
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,1);
  assert.equal(f.DB.raw.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM sessions').get().n,1);
  assert.equal(f.calls,0);
});

test('카카오가 인증한 이메일은 저장하되, 같은 이메일의 기존 계정(Google·관리자)과 합치지 않는다',async t=>{
  const f=fixture(t),verified={email:'Kakao.Owner@Example.invalid',is_email_valid:true,is_email_verified:true};
  f.setKakao(kakaoProfile(verified));
  let response=await f.kakaoCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/mypage');
  assert.equal(f.DB.raw.prepare('SELECT email FROM users').get().email,'kakao.owner@example.invalid');

  for(const role of ['user','admin'])await t.test(role,async sub=>{
    const g=fixture(sub);
    g.DB.raw.prepare('INSERT INTO users(id,email,role,google_id) VALUES(?,?,?,?)').run('existing','kakao.owner@example.invalid',role,role==='user'?'google-owner':null);
    g.setKakao(kakaoProfile(verified));
    const linked=await g.kakaoCallback('/mypage');
    assert.equal(linked.headers.get('Location'),'/login?error=kakao_linked&returnTo=%2Fmypage');
    assert.equal(g.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,1);
    assert.equal(g.DB.raw.prepare('SELECT COUNT(*) AS n FROM oauth_accounts').get().n,0);
    assert.equal(g.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
  });
});

test('네이버 로그인 시작은 state를 주소와 HttpOnly 쿠키에 두고, 키가 없으면 네이버로 보내지 않는다',async t=>{
  const f=fixture(t);
  let response=await f.request('/login/naver?redirect='+encodeURIComponent('/mypage'));
  assert.equal(response.status,302);
  const location=new URL(response.headers.get('Location'));
  assert.equal(location.origin+location.pathname,'https://nid.naver.com/oauth2.0/authorize');
  assert.equal(location.searchParams.get('client_id'),'naver-fixture-id');
  assert.equal(location.searchParams.get('redirect_uri'),'https://site.invalid/api/auth/login/naver/callback');
  const state=location.searchParams.get('state');assert.ok(state);
  const cookie=response.headers.getSetCookie().find(value=>value.startsWith('naver_oauth_state='));
  assert.equal(cookie.split(';')[0],'naver_oauth_state='+state);assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);
  response=await auth.request('https://site.invalid/login/naver?redirect=%2Fmypage',{},{...env,NAVER_CLIENT_ID:'',DB:f.DB});
  assert.equal(response.headers.get('Location'),'/login?error=naver_setup&returnTo=%2Fmypage');
  assert.equal(f.naverCalls,0);
});

test('네이버 state 불일치·취소·토큰 실패·실패 응답은 계정과 세션을 만들지 않는다',async t=>{
  const f=fixture(t);
  let response=await f.naverCallback('/mypage','other-state');
  assert.equal(response.headers.get('Location'),'/login?error=naver_state&returnTo=%2Fmypage');cleared(response,'naver_oauth_state');
  assert.equal(f.naverCalls,0);
  response=await f.request('/login/naver/callback?error=access_denied&state=naver-state','naver_oauth_state=naver-state');
  assert.equal(response.headers.get('Location'),'/login?error=naver_cancelled');
  response=await f.naverCallback('/mypage','naver-state','wrong-code');
  assert.equal(response.headers.get('Location'),'/login?error=naver_failed&returnTo=%2Fmypage');
  f.setNaver({resultcode:'024',message:'Authentication failed'});
  response=await f.naverCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/login?error=naver_failed&returnTo=%2Fmypage');
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
});

test('네이버 고객은 일반 계정으로 가입·재로그인되고, @naver.com 이 아닌 연락처 이메일은 저장하지 않는다',async t=>{
  const f=fixture(t);
  f.setNaver(naverProfile({email:'contact@example.invalid'}));
  let response=await f.naverCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/mypage');
  const user=f.DB.raw.prepare('SELECT * FROM users').get();
  assert.equal(user.role,'user');assert.equal(user.email,null);assert.equal(user.google_id,null);assert.equal(user.password_hash,null);
  assert.equal(user.name,'네이버 합성 고객');assert.equal(user.avatar_url,'https://phinf.naver.invalid/p.png');
  assert.deepEqual({...f.DB.raw.prepare('SELECT provider, subject, user_id FROM oauth_accounts').get()},{provider:'naver',subject:'naver-fixture-subject',user_id:user.id});
  const cookie=response.headers.getSetCookie().find(value=>value.startsWith('auth_session='));
  const me=await f.request('/me',cookie.split(';')[0]);assert.equal((await me.json()).user.id,user.id);
  response=await f.naverCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/mypage');
  assert.equal(f.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,1);
});

test('네이버 계정 이메일(@naver.com)은 저장하되, 같은 이메일의 기존 카카오·Google 계정과 합치지 않는다',async t=>{
  const f=fixture(t);
  f.setNaver(naverProfile({email:'Owner.Naver@Naver.com'}));
  let response=await f.naverCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/mypage');
  assert.equal(f.DB.raw.prepare('SELECT email FROM users').get().email,'owner.naver@naver.com');

  const g=fixture(t);
  g.DB.raw.prepare('INSERT INTO users(id,email,role) VALUES(?,?,?)').run('kakao-owner','owner.naver@naver.com','user');
  g.setNaver(naverProfile({email:'owner.naver@naver.com'}));
  response=await g.naverCallback('/mypage');
  assert.equal(response.headers.get('Location'),'/login?error=naver_linked&returnTo=%2Fmypage');
  assert.equal(g.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n,1);
  assert.equal(g.DB.raw.prepare('SELECT COUNT(*) AS n FROM sessions').get().n,0);
});
