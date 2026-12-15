(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var store = {
    get:function(k,d){ try{ var v=localStorage.getItem('sts2_'+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem('sts2_'+k,JSON.stringify(v)); }catch(e){} }
  };
  function toast(msg){ var t=$('toast'); t.textContent=msg; t.classList.add('show');
    clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('show');},1800); }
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

  /* ---------- 牌组：多存档 + JSON 导入导出 ---------- */
  var TYPE={atk:'攻击',skill:'技能',power:'能力'};
  var DECK_KEY='decks2';
  var OLD_KEY='deck';

  function uid(){ return 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); }
  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g,function(m){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];
    });
  }
  function cardTotal(cards){
    return (cards||[]).reduce(function(a,c){return a+(parseInt(c.qty,10)||0);},0);
  }
  function makeDeck(name,cards){
    return {id:uid(), name:name, cards:Array.isArray(cards)?cards:[], updatedAt:Date.now()};
  }
  function loadDecks(){
    var data=store.get(DECK_KEY,null);
    if(data && Array.isArray(data.decks) && data.decks.length){
      data.decks.forEach(function(d){
        if(!Array.isArray(d.cards)) d.cards=[];
        if(!d.id) d.id=uid();
      });
      if(!data.activeId || !data.decks.some(function(d){return d.id===data.activeId;}))
        data.activeId=data.decks[0].id;
      return data;
    }
    // 兼容旧版单牌组数据
    var old=store.get(OLD_KEY,[]);
    var first=makeDeck('我的牌组', Array.isArray(old)?old:[]);
    return {activeId:first.id, decks:[first]};
  }

  var deckState=loadDecks();
  function activeDeck(){
    return deckState.decks.find(function(d){return d.id===deckState.activeId;}) || deckState.decks[0];
  }
  var deck=activeDeck().cards;

  function saveDecks(){
    var a=activeDeck();
    if(a) a.updatedAt=Date.now();
    store.set(DECK_KEY,deckState);
  }
  function uniqueName(base){
    base=(String(base||'').trim())||'牌组';
    var used={};
    deckState.decks.forEach(function(d){used[d.name]=true;});
    if(!used[base]) return base;
    var i=2;
    while(used[base+' '+i]) i++;
    return base+' '+i;
  }

  var COST_OK=['0','1','2','3','4','x'];
  function normalizeCard(c){
    if(!c || typeof c!=='object') return null;
    var cost;
    if(c.cost==='x' || c.cost==='X'){ cost='x'; }
    else{
      var n=parseInt(c.cost,10);
      if(isNaN(n) || n<0) return null;
      cost = n>=4 ? '4' : String(n);
    }
    var type=['atk','skill','power'].indexOf(c.type)>=0 ? c.type : 'skill';
    var qty=parseInt(c.qty,10);
    if(isNaN(qty) || qty<1) qty=1;
    qty=Math.min(999,Math.floor(qty));
    var name=(typeof c.name==='string'?c.name:'').trim().slice(0,30);
    return {cost:cost, type:type, name:name, block:!!c.block, qty:qty};
  }
  function mergeCard(list,c){
    var ex=list.find(function(x){
      return x.cost===c.cost && x.type===c.type && x.name===c.name && x.block===c.block;
    });
    if(ex) ex.qty=Math.min(999,ex.qty+c.qty);
    else list.push(c);
  }
  function normalizeCards(input){
    var arr=Array.isArray(input)?input
      : (input && Array.isArray(input.cards)?input.cards:null);
    if(!arr) return null;
    var out=[];
    arr.forEach(function(raw){
      var c=normalizeCard(raw);
      if(c) mergeCard(out,c);
    });
    return out;
  }

  function renderProfile(){
    var sel=$('dProfile');
    if(!sel) return;
    sel.innerHTML=deckState.decks.map(function(d){
      return '<option value="'+d.id+'"'+(d.id===deckState.activeId?' selected':'')+'>'+
        escapeHtml(d.name)+'（'+cardTotal(d.cards)+' 张）</option>';
    }).join('');
  }
  function switchTo(id){
    deckState.activeId=id;
    deck=activeDeck().cards;
    saveDecks();
    renderProfile();
    renderDeck();
  }

  $('dProfile').addEventListener('change',function(){ switchTo(this.value); });

  $('dNew').addEventListener('click',function(){
    var name=prompt('新牌组名称：', uniqueName('牌组'));
    if(name===null) return;
    var d=makeDeck(uniqueName(name),[]);
    deckState.decks.push(d);
    switchTo(d.id);
    toast('已新建「'+d.name+'」');
  });

  $('dRename').addEventListener('click',function(){
    var a=activeDeck();
    var name=prompt('重命名牌组：', a.name);
    if(name===null) return;
    a.name=uniqueName(name.trim() || a.name);
    saveDecks();
    renderProfile();
    toast('已重命名');
  });

  $('dDel').addEventListener('click',function(){
    var a=activeDeck();
    if(!confirm('确定删除牌组「'+a.name+'」？此操作不可恢复。')) return;
    var idx=deckState.decks.findIndex(function(d){return d.id===a.id;});
    deckState.decks.splice(idx,1);
    if(!deckState.decks.length){
      deckState.decks.push(makeDeck('我的牌组',[]));
    }
    var ni=Math.min(idx, deckState.decks.length-1);
    switchTo(deckState.decks[ni].id);
    toast('已删除');
  });

  function addCard(){
    var cost=$('dCost').value, type=$('dType').value, qty=Math.max(1,parseInt($('dQty').value)||1);
    var name=$('dName').value.trim(), block=$('dBlock').checked;
    mergeCard(deck,{cost:cost,type:type,name:name,block:block,qty:qty});
    $('dName').value=''; $('dBlock').checked=false;
    saveDecks(); renderDeck(); renderProfile();
    toast('已加入 '+qty+' 张');
  }
  $('addCard').addEventListener('click',addCard);

  $('clearDeck').addEventListener('click',function(){
    if(confirm('确定清空当前牌组？')){
      deck.length=0;
      saveDecks(); renderDeck(); renderProfile();
    }
  });

  function costNum(c){ return c.cost==='x'?null:parseInt(c.cost); }

  function renderDeck(){
    saveDecks();
    var total=cardTotal(deck);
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
      if(high/total>0.28) adv.push('3 费以上牌占比偏高（'+Math.round(high/total*100)+'%），注意前期能量卡手，补充低费过渡牌。');
      if(zero/total<0.08 && total>=15) adv.push('0 费牌较少，回合内出牌与连击上限可能不足。');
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
        '<span class="meta"><span class="n">'+escapeHtml(c.name || TYPE[c.type])+'</span>'+
        '<span class="t">'+TYPE[c.type]+(c.block?' · 防御':'')+'</span></span>'+
        '<span class="qty">×'+c.qty+'</span>'+
        '<button class="del" data-i="'+i+'" aria-label="删除">×</button></li>';
    }).join('');
    document.querySelectorAll('#deckList .del').forEach(function(b){
      b.addEventListener('click',function(){
        deck.splice(parseInt(b.dataset.i,10),1);
        saveDecks(); renderDeck(); renderProfile();
      });
    });
  }

  /* ---------- JSON 导入 / 导出 ---------- */
  function exportObject(){
    var a=activeDeck();
    return {
      app:'sts2-companion',
      schema:1,
      name:a.name,
      exportedAt:new Date().toISOString(),
      cards:a.cards
    };
  }
  function safeFileName(s){
    return String(s||'deck').replace(/[\\/:*?"<>|]+/g,'_').slice(0,60)||'deck';
  }
  function downloadText(filename,text){
    var blob=new Blob([text],{type:'application/json;charset=utf-8'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url; a.download=filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},1500);
  }

  $('dExport').addEventListener('click',function(){
    var a=activeDeck();
    if(!cardTotal(a.cards) && !confirm('当前牌组为空，仍要导出吗？')) return;
    downloadText(safeFileName(a.name)+'.json', JSON.stringify(exportObject(),null,2));
    toast('已导出 '+safeFileName(a.name)+'.json');
  });

  $('dCopy').addEventListener('click',function(){
    var text=JSON.stringify(exportObject(),null,2);
    function fallback(){ window.prompt('复制以下 JSON：',text); }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text)
        .then(function(){toast('JSON 已复制到剪贴板');})
        .catch(fallback);
    }else fallback();
  });

  function importJSONText(text){
    var parsed;
    try{ parsed=JSON.parse(text); }
    catch(e){ toast('JSON 解析失败，请检查格式'); return; }
    var cards=normalizeCards(parsed);
    if(!cards || !cards.length){ toast('未找到有效的卡牌数据'); return; }
    var rawName=(parsed && typeof parsed.name==='string' && parsed.name.trim())
      ? parsed.name.trim() : '导入的牌组';
    var d=makeDeck(uniqueName(rawName), cards);
    deckState.decks.push(d);
    switchTo(d.id);
    $('importBox').hidden=true;
    $('dImportText').value='';
    toast('已导入 '+cardTotal(cards)+' 张到「'+d.name+'」');
  }

  $('dImportFileBtn').addEventListener('click',function(){ $('dImportFile').click(); });
  $('dImportFile').addEventListener('change',function(){
    var file=this.files && this.files[0];
    if(!file) return;
    var reader=new FileReader();
    reader.onload=function(){ importJSONText(String(reader.result||'')); };
    reader.onerror=function(){ toast('读取文件失败'); };
    reader.readAsText(file);
    this.value='';
  });
  $('dPasteBtn').addEventListener('click',function(){
    var box=$('importBox');
    box.hidden=!box.hidden;
    if(!box.hidden) $('dImportText').focus();
  });
  $('dImportCancel').addEventListener('click',function(){
    $('importBox').hidden=true; $('dImportText').value='';
  });
  $('dImportConfirm').addEventListener('click',function(){
    importJSONText($('dImportText').value);
  });

  renderProfile();
  renderDeck();
})();
