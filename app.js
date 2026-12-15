(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var store = {
    get:function(k,d){ try{ var v=localStorage.getItem('sts2_'+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem('sts2_'+k,JSON.stringify(v)); }catch(e){} }
  };
  function toast(msg){ var t=$('toast'); t.textContent=msg; t.classList.add('show');
    clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('show');},1600); }
  function floor(x){ return Math.floor(x+1e-9); }
  function num(id){ var v=parseFloat($(id).value); return isNaN(v)?0:v; }

  /* ---------- Tab ---------- */
  var tabs=document.querySelectorAll('#tabs button');
  tabs.forEach(function(b){ b.addEventListener('click',function(){
    tabs.forEach(function(x){x.classList.remove('on');}); b.classList.add('on');
    document.querySelectorAll('.page').forEach(function(p){p.classList.remove('on');});
    $(b.dataset.p).classList.add('on');
    window.scrollTo({top:0,behavior:'smooth'});
  });});

  /* ---------- 战斗计算 ---------- */
  function calcAttack(){
    var base=num('aBase'),hits=Math.max(1,num('aHits')),str=num('aStr'),block=Math.max(0,num('aBlock')),
        hp=Math.max(0,num('aHp')),vuln=$('aVuln').checked,weak=$('aWeak').checked;
    var per=(base+str)*(weak?0.75:1)*(vuln?1.5:1);
    var total=per*hits;
    var loss=Math.max(0,floor(total-block));
    var remain=Math.max(0,hp-loss);
    var kill=loss>=hp && hp>0;
    $('atkOut').className='result '+(kill?'ok':'warn');
    $('atkOut').innerHTML =
      '<div class="big">'+loss+' <small>实际扣血</small></div>'+
      '<div class="row"><span>每段伤害</span><b>'+per.toFixed(2)+'</b></div>'+
      '<div class="row"><span>'+hits+' 段总伤害（格挡前）</span><b>'+total.toFixed(1)+'</b></div>'+
      '<div class="row"><span>格挡抵消</span><b>'+Math.min(block,total).toFixed(0)+'</b></div>'+
      '<div class="row"><span>敌人剩余生命</span><b>'+(kill?0:remain)+' / '+hp+'</b></div>'+
      '<span class="tag-kill '+(kill?'yes':'no')+'">'+(kill?'本回合可击杀':'伤害不足，差 '+(hp-loss>0?Math.ceil(hp-loss):0)+' 点生命')+'</span>';
  }
  function calcDefense(){
    var base=num('eBase'),hits=Math.max(1,num('eHits')),str=num('eStr'),block=Math.max(0,num('eBlock')),
        hp=Math.max(0,num('eHp')),weak=$('eWeak').checked,vuln=$('eVuln').checked;
    var per=(base+str)*(weak?0.75:1)*(vuln?1.5:1);
    var total=per*hits;
    var loss=Math.max(0,floor(total-block));
    var remain=Math.max(0,hp-loss);
    var lethal=loss>=hp && hp>0;
    var needBlock=Math.max(0,Math.ceil(total-hp+1));
    $('defOut').className='result '+(lethal?'warn':'ok');
    $('defOut').innerHTML =
      '<div class="big">'+loss+' <small>实际扣血</small></div>'+
      '<div class="row"><span>每段伤害</span><b>'+per.toFixed(2)+'</b></div>'+
      '<div class="row"><span>总伤害（格挡前）</span><b>'+total.toFixed(1)+'</b></div>'+
      '<div class="row"><span>格挡抵消</span><b>'+Math.min(block,total).toFixed(0)+'</b></div>'+
      '<div class="row"><span>我剩余生命</span><b>'+(lethal?0:remain)+' / '+hp+'</b></div>'+
      (lethal?'<span class="tag-kill no">致命：至少需要 '+needBlock+' 点格挡（或虚弱/控制）</span>'
              :'<span class="tag-kill yes">可承受，剩余 '+remain+' HP</span>');
  }
  function calcBlock(){
    var b=num('bBase'),dex=num('bDex'),frail=$('bFrail').checked;
    var v=floor((b+dex)*(frail?0.75:1));
    $('blockOut').innerHTML='<div class="big">'+v+' <small>点实际格挡</small></div>'+
      '<div class="row"><span>计算</span><b>floor(('+b+' + '+dex+')'+(frail?' × 0.75':'')+') = '+v+'</b></div>';
  }
  ['aBase','aHits','aStr','aBlock','aHp','aVuln','aWeak'].forEach(function(id){
    $(id).addEventListener('input',calcAttack); $(id).addEventListener('change',calcAttack);});
  ['eBase','eHits','eStr','eBlock','eHp','eWeak','eVuln'].forEach(function(id){
    $(id).addEventListener('input',calcDefense); $(id).addEventListener('change',calcDefense);});
  ['bBase','bDex','bFrail'].forEach(function(id){
    $(id).addEventListener('input',calcBlock); $(id).addEventListener('change',calcBlock);});
  calcAttack();calcDefense();calcBlock();

  /* ---------- 概率计数 ---------- */
  var PRESETS={
    sts2n:  {base:.03,  un:.37, inc:.01, mode:'any',      label:'StS2 普通'},
    sts2a7n:{base:.0149,un:.37, inc:.005,mode:'any',      label:'A7+ 普通'},
    sts2a7e:{base:.05,  un:.40, inc:.005,mode:'any',      label:'A7+ 精英'},
    sts1n:  {base:.03,  un:.37, inc:.01, mode:'common',   label:'StS1 普通'},
    sts1e:  {base:.10,  un:.40, inc:.01, mode:'common',   label:'StS1 精英'}
  };
  var odds=store.get('odds',{key:'sts2n',offset:-0.05});
  function curP(){ return PRESETS[odds.key]; }
  function rareP(){ var p=curP(); return Math.max(0,Math.min(1,p.base+odds.offset)); }
  function simThree(){
    // 从当前 offset 出发，蒙特卡洛一次奖励 3 张（未中按规则推进计数器）
    var p=curP(),hit=0,N=40000;
    for(var n=0;n<N;n++){
      var off=odds.offset,got=false;
      for(var i=0;i<3;i++){
        var rp=Math.max(0,Math.min(1,p.base+off));
        var r=Math.random();
        if(r<rp){got=true;off=-0.05;}
        else{
          var isCommon = r>=rp+p.un;
          if(p.mode==='any'||isCommon) off=Math.min(.40,off+p.inc);
        }
      }
      if(got)hit++;
    }
    return hit/N;
  }
  function renderOdds(){
    var p=curP();
    $('oOffset').textContent=(odds.offset*100).toFixed(1)+'%';
    $('oNext').textContent='下一张稀有率 '+(rareP()*100).toFixed(2)+'%（基础 '+(p.base*100)+'%）';
    $('oThree').textContent='一次奖励（3 张）至少 1 稀有：'+(simThree()*100).toFixed(1)+'%';
    $('commonInc').textContent = p.mode==='any'? ('+'+(p.inc*100)+'%（任意非稀有）') : ('+'+(p.inc*100)+'%（仅普通）');
    $('uncommonInc').textContent = p.mode==='any'? ('+'+(p.inc*100)+'%') : '不计数';
    document.querySelectorAll('#oddsPreset button').forEach(function(b){
      b.classList.toggle('on',b.dataset.k===odds.key);});
    var rows=[['StS2 普通',PRESETS.sts2n],['StS2 A7+ 普通',PRESETS.sts2a7n],
      ['StS2 A7+ 精英',PRESETS.sts2a7e],['StS1 普通',PRESETS.sts1n],['StS1 精英',PRESETS.sts1e]];
    $('oddsTable').innerHTML=rows.map(function(r){
      return '<tr><td>'+r[0]+'</td><td>'+(r[1].base*100)+'%</td><td>'+(r[1].un*100)+'%</td><td>'+
        (r[1].inc*100)+'% / '+(r[1].mode==='any'?'任意非稀有':'仅普通')+'</td></tr>';}).join('');
    store.set('odds',odds);
  }
  document.querySelectorAll('#oddsPreset button').forEach(function(b){
    b.addEventListener('click',function(){ odds.key=b.dataset.k; odds.offset=-0.05; renderOdds(); });});
  $('hitRare').addEventListener('click',function(){ odds.offset=-0.05; renderOdds(); toast('已记录稀有，计数器重置'); });
  $('hitCommon').addEventListener('click',function(){ var p=curP(); odds.offset=Math.min(.40,odds.offset+p.inc); renderOdds(); });
  $('hitUncommon').addEventListener('click',function(){ var p=curP();
    if(p.mode==='any') odds.offset=Math.min(.40,odds.offset+p.inc); renderOdds(); });
  $('resetOffset').addEventListener('click',function(){ odds.offset=-0.05; renderOdds(); });
  renderOdds();

  /* ---------- 牌组 ---------- */
  var deck=store.get('deck',[]);
  var TYPE={atk:'攻击',skill:'技能',power:'能力'};
  function addCard(){
    var cost=$('dCost').value, type=$('dType').value, qty=Math.max(1,parseInt($('dQty').value)||1);
    var name=$('dName').value.trim(), block=$('dBlock').checked;
    var exist=deck.find(function(c){return c.cost===cost&&c.type===type&&c.name===name&&c.block===block;});
    if(exist){exist.qty+=qty;}else{deck.push({cost:cost,type:type,name:name,block:block,qty:qty});}
    $('dName').value=''; $('dBlock').checked=false;
    renderDeck(); toast('已加入 '+qty+' 张');
  }
  $('addCard').addEventListener('click',addCard);
  $('clearDeck').addEventListener('click',function(){ if(confirm('确定清空当前牌组？')){deck=[];renderDeck();} });
  function costNum(c){ return c.cost==='x'?null:parseInt(c.cost); }
  function renderDeck(){
    store.set('deck',deck);
    var total=deck.reduce(function(a,c){return a+c.qty;},0);
    $('dTotal').textContent=total;
    var priced=deck.filter(function(c){return costNum(c)!==null;});
    var avg=priced.length? priced.reduce(function(a,c){return a+costNum(c)*c.qty;},0)/
      priced.reduce(function(a,c){return a+c.qty;},0):0;
    $('dAvg').textContent=total?avg.toFixed(2):'–';
    function cnt(pred){return deck.reduce(function(a,c){return a+(pred(c)?c.qty:0);},0);}
    var zero=cnt(function(c){return c.cost==='0';});
    var high=cnt(function(c){var n=costNum(c);return n!==null&&n>=3;});
    var power=cnt(function(c){return c.type==='power';});
    var blockN=cnt(function(c){return c.block;});
    $('dZero').textContent=zero; $('dHigh').textContent=high; $('dPower').textContent=power; $('dBlockN').textContent=blockN;

    // 费用条 0,1,2,3,4+,X
    var buckets=[0,0,0,0,0,0], labels=['0','1','2','3','4+','X'];
    deck.forEach(function(c){ var n=costNum(c);
      if(c.cost==='x')buckets[5]+=c.qty; else if(n>=4)buckets[4]+=c.qty; else buckets[n]+=c.qty; });
    var max=Math.max(1,Math.max.apply(null,buckets));
    $('costChart').innerHTML=buckets.map(function(v,i){
      return '<div class="bar-row"><span class="lab">'+labels[i]+'费</span><div class="bar-track">'+
        '<div class="bar-fill" style="width:'+(v/max*100)+'%"></div></div><span class="val">'+v+'</span></div>';}).join('');

    var tb={atk:0,skill:0,power:0};
    deck.forEach(function(c){tb[c.type]+=c.qty;});
    var tmax=Math.max(1,tb.atk,tb.skill,tb.power);
    $('typeChart').innerHTML=
      [['攻击',tb.atk,''],['技能',tb.skill,'warm'],['能力',tb.power,'']].map(function(r){
        return '<div class="bar-row"><span class="lab">'+r[0]+'</span><div class="bar-track">'+
          '<div class="bar-fill '+r[2]+'" style="width:'+(r[1]/tmax*100)+'%"></div></div><span class="val">'+r[1]+'</span></div>';}).join('');

    // 建议
    var adv=[];
    if(total>0){
      if(total>=30) adv.push('牌组已达 '+total+' 张，偏厚：关键牌上手率下降，可优先移除基础打击/防御。');
      if(total>0 && high/total>0.28) adv.push('3 费以上牌占比偏高（'+Math.round(high/total*100)+'%），注意前期能量卡手，补充低费过渡牌。');
      if(total>0 && zero/total<0.08 && total>=15) adv.push('0 费牌较少，回合内出牌与连击上限可能不足。');
      if(power>=6) adv.push('能力牌 '+power+' 张偏多，能力通常消耗前期费用，注意当回合格挡与输出是否断档。');
      if(blockN>0 && total>=15 && blockN/total<0.2) adv.push('标注为防御的牌约占 '+Math.round(blockN/total*100)+'%，面对高压 Boss 时格挡来源可能不足。');
      if(total<=20 && total>=10) adv.push('牌组厚度 '+total+' 张较精简，继续保持删牌与核心牌密度。');
      if(!adv.length) adv.push('当前曲线没有明显极端项，可结合实战卡手回合继续微调。');
    }
    var advBox=$('deckAdvice');
    if(adv.length){ advBox.style.display='block'; advBox.innerHTML='<b>曲线诊断</b><ul>'+
      adv.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>'; }
    else advBox.style.display='none';

    // 列表（合并项）
    $('deckEmpty').style.display=total?'none':'block';
    $('deckList').innerHTML=deck.map(function(c,i){
      var cn=costNum(c);
      return '<li><span class="cost">'+(cn===null?'X':cn)+'</span>'+
        '<span class="meta"><span class="n">'+(c.name||TYPE[c.type])+'</span>'+
        '<span class="t">'+TYPE[c.type]+(c.block?' · 防御':'')+'</span></span>'+
        '<span class="qty">×'+c.qty+'</span>'+
        '<button class="del" data-i="'+i+'" aria-label="删除">×</button></li>';
    }).join('');
    document.querySelectorAll('#deckList .del').forEach(function(b){
      b.addEventListener('click',function(){ deck.splice(parseInt(b.dataset.i),1); renderDeck(); });});
  }
  renderDeck();
})();
