/* Additive UI layer; original assets, storage key and RPCs remain intact. */
const v2 = {report:null, request:0, input:null, tour:-1, recorded:false};
const v2labels=['구매 필요성','경제적 합리성','대체 가능성 검토','지속가능성','예상 활용도'];

function v2summary(){
 const rows=db.records.filter(r=>r.date?.startsWith(today().slice(0,7)));
 const avoided=rows.filter(r=>r.result==='미구매').reduce((n,r)=>n+Math.max(0,Number(r.amount)||0),0);
 return '<div class="v2-summary"><div><small>미구매 기록 금액 (저축액 아님)</small><strong>'+won(avoided)+'</strong></div><div><small>이번 달 실천</small><strong>'+rows.length+'회</strong></div></div>';
}
home=function(){return head('SOBI NAMU · 작은 선택의 힘','오늘도 건강한 소비를','필요한 만큼 생각하고, 나에게 맞는 선택을 해요.')+
 '<div class="v2-dashboard"><section class="card" id="v2-tree"><div class="row between"><h2>나의 소비나무</h2><span class="pill">5회마다 성장</span></div>'+treeBlock()+'<p class="note">미구매·수리·대여를 실천 기록하면 성장에 반영돼요. 같은 행동은 중복 보상되지 않아요.</p></section><div class="v2-stack"><button id="v2-check" class="primary v2-action" onclick="go(\'input\')"><strong>소비 점검 →</strong><span>구매 전 경제성과 지속가능성을 확인하세요.</span></button><section class="card" id="v2-manage"><div class="row between"><h2>나의 소비 관리</h2><button onclick="manageTab=\'overview\';go(\'manage\')">관리 →</button></div>'+v2summary()+'</section><div class="v2-shortcuts"><button id="v2-record" onclick="manageTab=\'records\';go(\'manage\')"><strong>실천 기록</strong><br>성장 발자취</button><button id="v2-friends" onclick="v2Friends()"><strong>함께 성장</strong><br>친구 · 랭킹</button><button onclick="go(\'saved\')">저장함</button><button onclick="go(\'settings\')">마이페이지</button></div></div></div>'};
function v2Friends(){const btn=[...document.querySelectorAll('.header-right button')].find(b=>b.textContent.trim()==='친구 · 랭킹');if(btn)btn.click();else toast('친구 기능을 불러오는 중이에요.')}
const v2OldManage=manage;
manage=function(){if(manageTab==='goals'||manageTab==='savings'||manageTab==='overview')return head('한눈에 보는 소비 습관','소비 관리','목표와 실제 저축, 실천 기록을 한 곳에서 확인해요.')+'<div class="tabs"><button class="active">요약 · 목표</button><button onclick="manageTab=\'calendar\';render()">수입·지출</button><button onclick="manageTab=\'records\';render()">실천 기록</button></div><section class="card">'+v2summary()+'<p class="muted">실제 저축은 아래 저축 목표에서 별도로 관리해요.</p></section>'+goalsHTML()+savingsHTML();return v2OldManage().replace("'goals'","'overview'").replace('소비목표','요약 · 목표').replace(/<button[^>]*onclick="manageTab='savings';render\(\)"[^>]*>저축목표<\/button>/,'')};
const v2Go=go;go=function(p){if(p==='manage'&&page!=='manage'&&manageTab==='calendar')manageTab='overview';v2Go(p)};
input=function(){return head('구매 전 잠깐의 쉼표','소비 점검','물건과 구매 상황을 입력하면 분석 결과를 확인할 수 있어요.')+
 '<form class="card form" id="v2-form" onsubmit="v2Analyze(event)"><label for="v2-name">물건 이름</label><input id="v2-name" name="name" required maxlength="120" value="'+esc(db.draft.name)+'"><label for="v2-price">예상 가격 (원)</label><input id="v2-price" name="price" required type="number" min="0" max="1000000000" value="'+esc(db.draft.budget)+'"><label for="v2-reason">구매 이유와 사용 상황</label><textarea id="v2-reason" name="reason" required maxlength="500">'+esc(db.draft.usage)+'</textarea><label for="v2-alt">대신 사용할 물건</label><select id="v2-alt" name="alternative"><option value="yes">있어요</option><option value="no">없어요</option><option value="unknown">잘 모르겠어요</option></select><label for="v2-frequency">예상 사용 빈도</label><select id="v2-frequency" name="frequency"><option value="often">자주</option><option value="sometimes">가끔</option><option value="rarely">드물게</option></select><p class="muted">분석을 요청하면 입력한 물건과 상황만 AI 서비스에 전송될 수 있어요. 개인정보는 쓰지 마세요.</p><button class="primary" type="submit">소비 분석하기</button><p id="v2-status" role="status"></p></form><div id="v2-output"></div>'};
async function v2Analyze(e){
 e.preventDefault();const form=e.target,seq=++v2.request,values=Object.fromEntries(new FormData(form));values.price=Number(values.price);v2.input=values;v2.recorded=false;v2.report=null;document.getElementById("v2-output").replaceChildren();
 const status=form.querySelector('#v2-status'),btn=form.querySelector('button[type=submit]');btn.disabled=true;status.textContent='분석 중…';
 try{if(!serverHooks.analyze)throw Error('AI 연결 준비 중');const r=await serverHooks.analyze(values);if(seq!==v2.request||!form.isConnected)return;
 if(!SobiV2Core.validReport(r))throw Error('분석 형식 오류');
 v2.report=r;db.draft={...db.draft,name:values.name,budget:values.price,usage:values.reason};status.textContent='분석 완료';v2ShowReport();document.getElementById('v2-output').scrollIntoView({block:'start',behavior:db.prefs.reduce?'instant':'smooth'});
 }catch(err){if(form.isConnected){status.textContent=({LOGIN_REQUIRED:'로그인하면 소비 분석을 이용할 수 있어요.',QUOTA:'오늘 분석 횟수를 모두 사용했어요. 내일 다시 이용해 주세요.',NOT_CONFIGURED:'분석 서버가 아직 준비되지 않았어요.',ACCOUNT_CHANGED:'계정이 변경되어 분석을 취소했어요.'})[err.code]||'AI 분석을 사용할 수 없어요. 잠시 후 다시 시도해 주세요.';document.getElementById('v2-output').innerHTML=(err.code==='LOGIN_REQUIRED'?'<button onclick="go(\'settings\')">로그인하기</button> ':'')+'<button onclick="recordForm()">직접 실천 기록</button>';}}finally{btn.disabled=false;}
}
function v2ShowReport(){const r=v2.report,c=v2.input,score=SobiV2Core.score(r);v2.score=score;
 document.getElementById('v2-output').innerHTML='<section class="card"><h2>소비 점검 결과</h2>'+(r.preview?'<p class="note">미리보기용 예시 분석 · 실제 AI 응답 아님</p>':'')+'<p>'+esc(c.name)+' · '+won(c.price)+'</p><div class="v2-score">'+score+' <small>/ 100</small></div>'+(score<40?'<div class="v2-warning" role="alert"><strong>⚠ 구매 재고 권장</strong><p>추가 효용과 대안, 예산을 다시 살펴보세요.</p></div>':'')+r.scores.map((n,i)=>'<p>'+v2labels[i]+' · '+Math.round(n)+'점</p><div class="bar"><span style="width:'+n+'%"></span></div>').join('')+'<h3>경제적 분석</h3><p>'+esc(r.economic)+'</p><h3>지속가능성 분석</h3><p>'+esc(r.sustainability)+'</p><h3>소비나무의 제안</h3><p>'+esc(r.advice)+'</p><p class="muted">AI 참고 평가이며 최종 선택은 사용자에게 있어요.</p><button class="primary" onclick="v2Practice()">실천 기록하기 · 나무 성장</button></section>'+externalSearchHTML(c.name);
}
function v2Practice(){if(v2.recorded)return toast('이미 기록했어요.');db.draft.name=v2.input.name;recordForm();const amount=document.getElementById('ramount'),result=document.getElementById('rresult');amount.value=v2.input.price;result.addEventListener('change',()=>{amount.value=result.value==='미구매'?v2.input.price:'';});const form=document.querySelector('#modal form');form.addEventListener('submit',e=>{if(v2.score<40&&document.getElementById('rresult').value==='구매'&&!confirm('낮은 점수입니다. 충분히 검토하고 구매했나요?')){e.preventDefault();e.stopImmediatePropagation();return;}},{capture:true,once:false});}
const v2SaveRecord=saveRecord;
saveRecord=function(e,id){const before=growth().count;const n=db.records.length;v2SaveRecord(e,id);if(db.records.length>n&&v2.input&&db.records.at(-1)?.name===v2.input.name)v2.recorded=true;const after=growth().count;if(after>before)toast('실천 기록 완료 · 성장 +1칸!');else if(serverAccountActive)toast('실천 기록 확인 · 성장 반영은 서버 응답 후 확인해 주세요. 계정 저장도 필요해요.');};
function v2Guide(){go('home');let alreadyPlanted=false;try{alreadyPlanted=localStorage.getItem('sobi-v2-planted')==='yes'||localStorage.getItem('sobi-v2-guide')==='done'}catch{}if(alreadyPlanted||growth().count>0||growth().completed>0||serverProfile?.completed_trees>0){v2StartTour();return;}modal('<div class="v2-seed-stage" id="v2-seed"><img class="v2-seed-art" src="./assets/seed.png" alt="흙 속에 심은 씨앗"></div><h2>작은 소비의 변화, 더 푸른 내일</h2><p>충동적이고 불필요한 소비를 줄이고 경제적·환경적으로 합리적인 선택을 돕기 위해 소비나무를 만들었어요. 작은 실천이 한 그루의 나무로 자라납니다.</p><button class="primary" onclick="v2Plant()">씨앗 심기</button><button onclick="v2StartTour()">건너뛰고 사용 가이드</button>');}
function v2Plant(){const stage=document.getElementById('v2-seed');if(!stage||stage.classList.contains('planting'))return;stage.insertAdjacentHTML('beforeend','<img class="v2-sprout-art" src="'+SOBI_ASSETS['tree-'+(db.prefs.night?'night':'day')+'-1.png']+'" alt="기존 1단계 새싹">');stage.classList.add('planting');try{localStorage.setItem('sobi-v2-planted','yes')}catch{}const btn=document.querySelector('#modal button.primary');btn.disabled=true;setTimeout(()=>{if(!stage.isConnected)return;btn.disabled=false;btn.textContent='새싹 만나기 · 가이드 시작';btn.onclick=v2StartTour;},db.prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches?50:2100);}
const v2Steps=[['v2-tree','나의 소비나무','유효한 실천 5회마다 한 단계 성장해요.'],['v2-check','소비 점검','물건과 구매 상황을 입력하여 분석해요.'],['v2-record','실천 기록','미구매·수리·대여 기록은 성장과 연결됩니다.'],['v2-manage','소비 관리','소비 목표와 실제 저축을 함께 확인해요.'],['v2-friends','친구 · 랭킹','로그인하면 친구와 함께 성장할 수 있어요.']];
function v2StartTour(){closeModal();v2.tour=0;v2TourNext();}
function v2TourNext(){document.querySelector('.v2-tip')?.remove();document.querySelector('.v2-tour')?.classList.remove('v2-tour');if(v2.tour>=v2Steps.length){v2EndTour();return;}if(page!=='home'){page='home';v2Render();}const [id,title,desc]=v2Steps[v2.tour],el=document.getElementById(id);if(!el){v2EndTour();return;}el.classList.add('v2-tour');el.scrollIntoView({block:'center'});const tip=document.createElement('div');tip.className='v2-tip';tip.innerHTML='<small>사용 가이드 '+(v2.tour+1)+' / '+v2Steps.length+'</small><h2>'+title+'</h2><p>'+desc+'</p><button class="primary" onclick="v2TourAdvance()">다음</button> <button onclick="v2EndTour()">건너뛰기</button>';document.body.append(tip);el.addEventListener('click',function guideClick(e){if(v2.tour<0||!el.classList.contains('v2-tour'))return;e.preventDefault();e.stopImmediatePropagation();if(id==='v2-check'){v2TourPractice();}else v2TourAdvance();},{capture:true,once:true});}
function v2TourPractice(){
 document.querySelector('.v2-tip')?.remove();document.querySelector('.v2-tour')?.classList.remove('v2-tour');
 modal('<span class="pill">사용 가이드 · 연습 모드</span><h2>소비 점검 체험</h2><p>이미 정상적으로 작동하는 이어폰이 있는데 새 디자인이 마음에 들어 구매하려는 상황이에요.</p><p>어떤 선택을 해볼까요?</p><button class="primary" onclick="v2TourPracticeDone()">기존 물건 더 사용하기</button> <button onclick="v2TourPracticeDone()">며칠간 비교하기</button><p class="muted">연습 결과는 AI 서버, 실제 기록 또는 성장에 저장되지 않아요.</p>');
}
function v2TourPracticeDone(){
 closeModal();modal('<span class="pill">연습 완료</span><h2>실천 기록 → 나무 성장</h2><p>실제 앱에서는 미구매·수리·대여 등 유효한 실천을 기록하면 성장 한 칸을 얻어요.</p><p>이번 연습은 실제 나무에 반영하지 않았어요.</p><button class="primary" onclick="closeModal();v2TourAdvance()">다음 기능 알아보기</button>');
}
function v2TourAdvance(){v2.tour++;v2TourNext();}
function v2EndTour(){v2.tour=-1;document.querySelector('.v2-tip')?.remove();document.querySelector('.v2-tour')?.classList.remove('v2-tour');try{localStorage.setItem('sobi-v2-guide','done')}catch{}go('home');toast('사용 가이드 완료!');}
const v2Clear=window.sobiBridge.clear;window.sobiBridge.clear=function(active){v2.request++;v2.report=null;v2.input=null;v2.recorded=false;return v2Clear.call(this,active);};
const v2Render=render;render=function(){v2Render();if(v2.tour>=0&&!document.querySelector('.v2-tour')){v2.tour=-1;document.querySelector('.v2-tip')?.remove();}};
const guide=document.createElement('button');guide.className='header-icon-btn';guide.textContent='?';guide.title='사용 가이드';guide.setAttribute('aria-label','사용 가이드');guide.onclick=v2Guide;document.querySelector('.header-right').prepend(guide);
render();try{if(!localStorage.getItem('sobi-v2-guide'))setTimeout(()=>{if(page==='home'&&!document.getElementById('modal').open)v2Guide()},1200)}catch{}

/* 소비나무 2.1 무료 분석 및 UI 개선 */
(() => {
  const oldTree = treeBlock;
  treeBlock = function () {
    return oldTree()
      .replace('서버 성장 ', '성장 ')
      .replace('서버 유효 기록 ', '실천 ')
      .replace(/<h2 style="margin:13px 0 5px">.*?<\/h2>/, '')
      .replace('<p class="muted">오늘도 나에게 필요한 선택을 해보세요.</p>', '');
  };

  const oldTreePage = treePage;
  treePage = function () {
    return oldTreePage()
      .replace(/<p class="note">시제품 임시값:[^<]*<\/p>/, '')
      .replace(/<p>누적 보상 [^<]*<\/p>/, '')
      .replace('나의 서버 소비나무', '나의 소비나무');
  };

  home = function () {
    return `
      <h1>오늘의 소비나무</h1>
      <div class="v2-dashboard">
        <section class="card" id="v2-tree">
          <h2>나의 소비나무</h2>
          ${treeBlock()}
          <button class="primary"
            style="width:100%;margin-top:12px"
            onclick="recordForm()">
            + 실천 기록
          </button>
        </section>

        <div class="v2-stack">
          <button id="v2-check"
            class="primary v2-action"
            onclick="go('input')">
            <strong>소비 점검 →</strong>
            <span>구매 전 판단하기</span>
          </button>

          <section class="card" id="v2-manage">
            <div class="row between">
              <h2>소비 관리</h2>
              <button onclick="manageTab='overview';go('manage')">
                관리 →
              </button>
            </div>
            ${v2summary().replace(
              '미구매 기록 금액 (저축액 아님)',
              '미구매 금액'
            )}
          </section>

          <div class="v2-shortcuts">
            <button id="v2-record"
              onclick="manageTab='records';go('manage')">
              실천 내역
            </button>

            <button id="v2-friends"
              onclick="v2Friends()">
              친구 · 랭킹
            </button>
          </div>
        </div>
      </div>`;
  };

  input = function () {
    return `
      <h1>소비 점검</h1>

      <form class="card form"
        id="v2-form"
        onsubmit="v2Analyze(event)">

        <label>물건 이름</label>
        <input name="name" required maxlength="120"
          placeholder="예: 무선 이어폰">

        <label>예상 가격 (원)</label>
        <input name="price" type="number"
          min="0" max="1000000000" required>

        <label>구매 가능한 예산 (원)</label>
        <input name="budget" type="number"
          min="0" max="1000000000" required>

        <label>구매 이유</label>
        <textarea name="reason" required
          maxlength="500"
          placeholder="어떤 상황에서 필요한가요?"></textarea>

        <label>구매 필요성</label>
        <select name="need" required>
          <option value="">선택하세요</option>
          <option value="essential">꼭 필요해요</option>
          <option value="useful">있으면 편리해요</option>
          <option value="want">취향이나 유행 때문이에요</option>
        </select>

        <label>대체할 물건</label>
        <select name="alternative" required>
          <option value="">선택하세요</option>
          <option value="yes">있어요</option>
          <option value="no">없어요</option>
          <option value="unknown">잘 모르겠어요</option>
        </select>

        <label>예상 사용 빈도</label>
        <select name="frequency" required>
          <option value="">선택하세요</option>
          <option value="often">자주</option>
          <option value="sometimes">가끔</option>
          <option value="rarely">드물게</option>
        </select>

        <label>예상 사용 기간</label>
        <select name="life" required>
          <option value="">선택하세요</option>
          <option value="long">1년 이상</option>
          <option value="medium">1개월~1년</option>
          <option value="short">1개월 미만</option>
        </select>

        <button class="primary" type="submit">
          소비 분석하기
        </button>

        <p id="v2-status" role="status"></p>
      </form>

      <div id="v2-output"></div>`;
  };

  v2Analyze = function (event) {
    event.preventDefault();

    const p = Object.fromEntries(
      new FormData(event.target)
    );

    p.price = Number(p.price);
    p.budget = Number(p.budget);

    if (
      !p.name.trim() ||
      !p.reason.trim() ||
      !Number.isFinite(p.price) ||
      !Number.isFinite(p.budget) ||
      p.price < 0 ||
      p.budget < 0
    ) {
      return toast('입력 내용을 확인해 주세요.');
    }

    const need = {
      essential: 95,
      useful: 60,
      want: 15
    }[p.need];

    const alt = {
      yes: 10,
      no: 90,
      unknown: 45
    }[p.alternative];

    const usage = {
      often: 95,
      sometimes: 55,
      rarely: 15
    }[p.frequency];

    const life = {
      long: 90,
      medium: 55,
      short: 20
    }[p.life];

    const ratio = p.budget > 0
      ? p.price / p.budget
      : p.price === 0 ? 0 : Infinity;

    const affordable =
      ratio <= 0.25 ? 95 :
      ratio <= 0.5 ? 80 :
      ratio <= 1 ? 60 :
      ratio <= 1.5 ? 25 : 5;

    const economic = Math.round(
      affordable * 0.65 + usage * 0.35
    );

    const sustainable = Math.round(
      life * 0.55 + alt * 0.30 + usage * 0.15
    );

    const scores = [
      need, economic, alt, sustainable, usage
    ];

    const score = Math.round(
      need * 0.30 +
      economic * 0.30 +
      alt * 0.15 +
      sustainable * 0.15 +
      usage * 0.10
    );

    const money = n =>
      Math.round(n).toLocaleString('ko-KR') + '원';

    const economicText =
      (p.budget > 0
        ? '가용 예산의 ' +
          Math.round(ratio * 100) +
          '%를 사용하는 소비입니다. '
        : '가용 예산이 없습니다. ') +

      (p.price > p.budget
        ? '예산을 ' +
          money(p.price - p.budget) +
          ' 초과합니다. '
        : '구매 후 남는 예산은 ' +
          money(p.budget - p.price) +
          '입니다. ') +

      (p.frequency === 'rarely'
        ? '사용 빈도가 낮아 사용당 비용이 증가할 수 있습니다.'
        : '사용 기간과 빈도를 고려해 가격 대비 효용을 비교하세요.') +

      ' 다른 소비나 저축을 포기하는 기회비용도 고려하세요.';

    const sustainabilityText =
      (p.life === 'long'
        ? '장기간 사용은 잦은 교체와 폐기물을 줄이는 데 도움이 됩니다. '
        : '사용 기간이 짧다면 교체와 폐기 가능성을 고려해야 합니다. ') +

      (p.alternative === 'yes'
        ? '기존 물건을 활용하는 것이 추가 자원 소비를 줄이는 대안입니다.'
        : '내구성, 수리 가능성, 중고 거래 및 재사용 가능성을 확인하세요.') +

      ' 실제 환경 영향은 제품별 자료가 필요합니다.';

    const advice =
      p.price > p.budget
        ? '구매를 보류하고 예산에 맞는 대안을 찾아보세요.'
        : score < 40
        ? '충동구매 가능성을 고려하여 하루 이상 고민해 보세요.'
        : p.alternative === 'yes'
        ? '기존 물건을 먼저 활용해 보세요.'
        : score < 70
        ? '가격과 대체재를 충분히 비교한 후 결정하세요.'
        : '예산과 사용 계획을 확인한 후 구매를 고려해 보세요.';

    v2.input = p;
    v2.recorded = false;
    v2.score = score;
    v2.report = {
      scores,
      economic: economicText,
      sustainability: sustainabilityText,
      advice,
      method: 'rules'
    };

    db.draft = {
      ...db.draft,
      name: p.name,
      budget: p.price,
      usage: p.reason
    };

    const labels = [
      '구매 필요성',
      '경제적 합리성',
      '대체재 검토',
      '지속가능성',
      '활용도'
    ];

    document.getElementById('v2-status')
      .textContent = '';

    document.getElementById('v2-output')
      .innerHTML = `
      <section class="card">
        <h2>소비 점검 결과</h2>
        <p>${esc(p.name)} · ${money(p.price)}</p>

        <div class="v2-score">
          ${score} <small>/ 100</small>
        </div>

        ${score < 40 ? `
          <div class="v2-warning">
            ⚠ 구매 재고 권장
          </div>` : ''}

        ${scores.map((n, i) => `
          <div style="margin-top:14px">
            <div class="row between">
              <span>${labels[i]}</span>
              <strong>${n}점</strong>
            </div>
            <div class="bar">
              <span style="width:${n}%"></span>
            </div>
          </div>
        `).join('')}

        <h3>경제적 분석</h3>
        <p>${esc(economicText)}</p>

        <h3>지속가능성 분석</h3>
        <p>${esc(sustainabilityText)}</p>

        <h3>소비나무의 제안</h3>
        <p>${esc(advice)}</p>

        <small>입력 기반 규칙 평가 · 참고용</small>

        <button class="primary"
          style="width:100%;margin-top:16px"
          onclick="v2Practice()">
          실천 기록하기
        </button>
      </section>`;

    document.getElementById('v2-output')
      .scrollIntoView({
        behavior: db.prefs.reduce ? 'auto' : 'smooth'
      });
  };

  render();
})();
