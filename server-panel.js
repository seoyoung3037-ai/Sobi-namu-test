import {api,client,recommend} from './account-catalog.js';

const b=window.sobiBridge;
let user=null,rev=0,epoch=0,ready=false,profile=null;

const panel=document.createElement('section');
panel.id='sobi-account-panel';
panel.className='card';
panel.style.margin='16px auto';
panel.style.maxWidth='1100px';

const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[c]));

const find=id=>panel.querySelector('#'+id);

function message(t){
  const target=find('server-message');
  if(target)target.textContent=t;
}

function draw(){
  const wasOpen=panel.querySelector('details')?.open ?? true;

  panel.innerHTML=`
    <details>
      <summary>계정 · 서버 연결 ${user?'(로그인됨)':'(비회원)'}</summary>

      <p id="server-message" role="status" aria-live="polite">
        ${user
          ? '계정 데이터 확인 중'
          : '비회원 기록은 기기 저장입니다. 계정 저장은 로그인 후 별도로 실행합니다.'}
      </p>

      ${user ? `
        <button type="button" id="server-save">계정에 저장</button>
        <button type="button" id="server-refresh">서버 기록 다시 불러오기</button>
        <button type="button" id="server-import">로그인 전 기기 기록 가져오기</button>
        <button type="button" id="server-logout">로그아웃</button>

        <p>수정 후 ‘계정에 저장’을 눌러야 서버에 반영됩니다. 자동 서버 저장이 아닙니다.</p>

        <input id="server-nick" placeholder="닉네임" maxlength="30">
        <button type="button" id="server-register">프로필 등록·수정</button>
        <button type="button" id="server-profile">나무·친구 현황</button>
        <div id="server-profile-result"></div>
      ` : `
        <label>
          이메일
          <input id="server-email" type="email" autocomplete="email">
        </label>

        <label>
          비밀번호
          <input id="server-password" type="password" autocomplete="current-password">
        </label>

        <button type="button" id="server-login">로그인</button>
        <button type="button" id="server-signup">회원가입</button>
        <button type="button" id="server-reset">비밀번호 재설정 메일</button>
      `}

      <hr>

      <button type="button" id="server-products">현재 입력 조건으로 검증 상품 조회</button>

      <p>
        물건 입력을 먼저 완료하세요.
        아래는 실제 DB 결과이며 데모 결과와 분리됩니다.
      </p>

      <div id="server-products-result"></div>
    </details>
  `;

  panel.querySelector('details').open=wasOpen;

  // 패널이 화면에 연결되기 전에도 버튼을 찾도록 수정
  const bind=(id,fn)=>{
    const el=find(id);

    if(el){
      el.onclick=event=>{
        event.preventDefault();

        return Promise.resolve()
          .then(fn)
          .catch(e=>message(
            '실패: '+(e?.message||String(e))+
            ' · 서버 저장 성공으로 처리하지 않았습니다.'
          ));
      };
    }
  };

  const credentials=()=>[
    find('server-email')?.value.trim()||'',
    find('server-password')?.value||''
  ];

  // 로그인 처리
  bind('server-login',async()=>{
    const [email,password]=credentials();

    if(!email||!password){
      message('이메일과 비밀번호를 입력해 주세요.');
      return;
    }

    if(!find('server-email').checkValidity()){
      message('올바른 이메일 주소를 입력해 주세요.');
      return;
    }

    const button=find('server-login');

    button.disabled=true;
    button.textContent='로그인 중…';

    message('서버에 로그인하고 있습니다…');

    try{
      const result=await api.login(email,password);

      if(!result?.session){
        message('로그인 세션을 확인하지 못했습니다.');
        return;
      }

      if(find('server-login')===button){
        message('로그인 성공 · 계정 정보를 불러오는 중입니다.');
      }

    }catch(e){
      message('로그인 실패: '+(e?.message||String(e)));
      console.error('로그인 오류:',e);

    }finally{
      button.disabled=false;
      button.textContent='로그인';
    }
  });

  // 회원가입
  bind('server-signup',async()=>{
    const [email,password]=credentials();

    if(!email||!password){
      message('이메일과 비밀번호를 입력해 주세요.');
      return;
    }

    if(!find('server-email').checkValidity()){
      message('올바른 이메일 주소를 입력해 주세요.');
      return;
    }

    const button=find('server-signup');
    button.disabled=true;

    message('회원가입 요청 중입니다…');

    try{
      const r=await api.signup(
        email,
        password,
        location.origin+location.pathname
      );

      if(find('server-signup')===button){
        message(
          r.session
            ? '가입 완료'
            : '가입 요청 완료. 이메일 확인이 필요한 경우 메일의 링크를 열어 주세요.'
        );
      }

    }catch(e){
      message('회원가입 실패: '+e.message);

    }finally{
      button.disabled=false;
    }
  });

  // 비밀번호 재설정
  bind('server-reset',async()=>{
    const [email]=credentials();

    if(!email){
      message('이메일 주소를 입력해 주세요.');
      return;
    }

    if(!find('server-email').checkValidity()){
      message('올바른 이메일 주소를 입력해 주세요.');
      return;
    }

    message('재설정 메일 요청 중…');

    await api.resetPassword(
      email,
      location.origin+location.pathname
    );

    message('재설정 메일을 요청했습니다.');
  });

  // 로그아웃
  bind('server-logout',async()=>{
    message('로그아웃 중입니다…');

    await api.logout();
  });

  // 서버 기록 새로고침
  bind('server-refresh',async()=>{
    if(!confirm(
      '저장하지 않은 현재 수정은 사라집니다. 서버에서 다시 불러올까요?'
    ))return;

    await load(user);
  });

  // 계정 데이터 저장
  bind('server-save',async()=>{
    if(!ready){
      throw Error('계정 데이터 로딩 실패 또는 로딩 중');
    }

    const g=epoch;
    const n=await api.save(b.snapshot(),rev);

    if(g!==epoch)return;

    rev=n;
    message('서버 저장 완료 · revision '+rev);
  });

  // 비회원 기록 가져오기
  bind('server-import',async()=>{
    if(!ready)throw Error('ACCOUNT_NOT_READY');

    if(!confirm(
      '로그인 전 기기 기록으로 현재 계정 기록을 교체할까요? 기존 계정 기록을 먼저 백업하세요. 성장·랭킹에는 가져오지 않습니다.'
    ))return;

    const g=epoch;
    const next=b.guest();
    const n=await api.save(next,rev);

    if(g!==epoch)return;

    rev=n;
    b.apply(next);

    message(
      '선택한 기기 기록을 계정에 저장했습니다. 성장 기록은 가져오지 않았습니다.'
    );
  });

  // 프로필 등록
  bind('server-register',async()=>{
    await api.register(
      find('server-nick').value
    );

    message('프로필 저장 완료');
  });

  // 나무와 친구 현황
  bind('server-profile',async()=>{
    const g=epoch;

    const [p,f]=await Promise.all([
      api.profile(),
      api.friends()
    ]);

    if(g!==epoch)return;

    profile=p;

    const target=find('server-profile-result');

    if(target){
      target.textContent=JSON.stringify({
        내나무:p?{
          nickname:p.nickname,
          completed_trees:p.completed_trees,
          progress:p.progress
        }:null,
        친구:f
      },null,2);
    }
  });

  // 검증 상품 조회
  bind('server-products',async()=>{
    const g=epoch;
    const target=find('server-products-result');

    if(!target)return;

    target.textContent='서버에서 불러오는 중…';

    try{
      const rows=await api.products();

      if(g!==epoch)return;

      const items=recommend(rows,b.conditions());

      target.innerHTML=items.length
        ? items.map(p=>`
          <article class="card">
            <h3>${escape(p.name)}</h3>

            <p>
              ${escape(p.brand)} ·
              ${p.price.toLocaleString('ko-KR')}원
            </p>

            <p>
              ${escape(p.shippingNotice)}
              ${p.shipping===null
                ? ''
                : p.shipping.toLocaleString('ko-KR')+'원'}
            </p>

            <p>가격 확인: ${escape(p.checked_at)}</p>

            ${p.evidence
              .filter(e=>
                e.verified===true &&
                /^https:\/\//i.test(e.source)
              )
              .map(e=>`
                <p>
                  ${escape(e.description)}
                  <a
                    href="${escape(e.source)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >근거 출처</a>
                </p>
              `).join('')}

            <a
              href="${escape(p.purchase_url)}"
              target="_blank"
              rel="noopener noreferrer"
            >판매처에서 확인</a>
          </article>
        `).join('')
        : '조건에 맞는 검증 상품이 없어요. 입력 조건을 수정하거나 등록 상품을 확인해 주세요.';

    }catch(e){
      if(g===epoch){
        target.textContent=
          '상품 조회 실패: '+e.message+
          ' · 상품 없음과 다른 서버 오류입니다.';
      }
    }
  });
}

// 계정 데이터 불러오기
async function load(nextUser){
  const g=++epoch;

  user=nextUser;
  ready=false;
  profile=null;
  rev=0;

  try{
    b.clear(!!user);

    draw();
    mountAccountPanel();

    if(!user)return;

    const row=await api.load();

    if(g!==epoch)return;

    rev=row?.revision??0;

    b.apply(row?.data??{});

    ready=true;

    mountAccountPanel();

    message(
      '계정 기록 불러오기 완료 · 수정 후 계정에 저장을 눌러 주세요.'
    );

  }catch(e){
    if(g===epoch){
      ready=false;

      message(
        '계정 기록 불러오기 실패: '+
        (e?.message||String(e))+
        ' · 로컬 기록으로 대체하지 않았습니다.'
      );

      console.error('계정 로딩 오류:',e);
    }
  }
}

// 로그인 상태 변경 감지
client.auth.onAuthStateChange((event,session)=>{

  if(event==='PASSWORD_RECOVERY'){
    setTimeout(async()=>{
      const p=prompt('새 비밀번호를 입력하세요.');

      if(p){
        try{
          await api.changePassword(p);
          message('비밀번호 변경 완료');
        }catch(e){
          message(e.message);
        }
      }
    },0);
  }

  if(session?.user?.id===user?.id && ready && event!=='PASSWORD_RECOVERY')return;

  setTimeout(
    ()=>void load(session?.user??null),
    0
  );
});

// 마이페이지에서만 계정 패널 표시
function mountAccountPanel(){
  const app=document.getElementById('app');

  const active=document.querySelector(
    '#nav .nav.active, #nav [aria-current="page"]'
  );

  const isSettings=!!active &&
    (active.textContent||'').includes('마이페이지');

  if(!app||!isSettings){
    if(panel.isConnected)panel.remove();
    return;
  }

  if(panel.parentElement!==app){
    app.prepend(panel);
  }
}

const appRoot=document.getElementById('app');
const navRoot=document.getElementById('nav');

const accountObserver=new MutationObserver(
  mountAccountPanel
);

if(appRoot){
  accountObserver.observe(appRoot,{
    childList:true
  });
}

if(navRoot){
  accountObserver.observe(navRoot,{
    childList:true,
    subtree:true,
    attributes:true,
    attributeFilter:['class','aria-current']
  });
}

// 초기 화면 및 계정 패널 연결
draw();
mountAccountPanel();

// 예기치 못한 오류 기록
window.addEventListener('unhandledrejection',e=>{
  if(e.reason?.message){
    console.error(e.reason.message);
  }
});
