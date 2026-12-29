const $=q=>document.querySelector(q);
const projects=[
 ['moon','Moonshine','Настройка игрового интерфейса и виджетов для Minecraft 1.21.1.','moonshine-1.21.1','#ae92fc',moon],
 ['rw','RW Toolkit','Калькуляторы для рынка и обменника. Подбор цены и расчёт прибыли.','adibasik.github.io','#ffb844',calculators],
 ['farm','FarmLink','Управление фермой и возврат на сервер в Minecraft 1.20.4.','FarmLink','#87d66b',farm],
 ['auto','Auto Command','Планировщик сообщений и команд с отдельным таймером для каждой задачи.','auto-command','#ff869c',auto],
 ['tape','TapeMouse','Порт мода для удержания и повторного нажатия клавиш в Minecraft 1.21.4.','tape-mouse','#5dc9fa',tape]
];
const concepts=[
 ['Mod Atlas','Конструктор сборок Minecraft','Выбираешь версию игры и загрузчик, добавляешь моды в сборку. Граф зависимостей показывает, каких библиотек не хватает и какие версии конфликтуют. Готовую сборку можно будет экспортировать или сравнить с предыдущей.'],
 ['Pixel Forge','Студия пиксельной анимации','Редактор спрайтов со слоями, палитрами и покадровой анимацией. Полупрозрачный предыдущий кадр помогает рисовать движение. Из одного проекта можно будет получить GIF для превью и атлас спрайтов для игры.'],
 ['Craft Ledger','Планировщик ресурсов для построек','Загружаешь список блоков, указываешь содержимое склада и получаешь дерево рецептов. Планировщик разложит материалы по этапам стройки, пересчитает остатки в стаки и поможет распределить сбор между участниками.']
];
$('#concepts').innerHTML=concepts.map(([name,tag,description])=>`<details><summary><b>${name}</b><span>${tag}</span></summary><p>${description}</p></details>`).join('');
const dialog=$('dialog'),demo=$('#demo');
let timer;
function icon(id){return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'}
function renderCards(filter='all'){
 $('#cards').replaceChildren();
 for(const [key,name,desc,repo,tint,run] of projects){
   const web=key==='rw';
   if(filter!=='all'&&filter!==(web?'web':'mod'))continue;
   const card=document.createElement('button');
   card.className='card';card.id=key;card.setAttribute('aria-haspopup','dialog');
   card.style.setProperty('--tint',tint);
   card.innerHTML=`<span class="cover"><span class="open">${icon('up')}</span></span>
   <span class="details"><span class="name">${name}</span><span class="description">${desc}</span>
   <span class="meta"><i></i>${web?'JavaScript':'Java · Fabric'}<b>${icon('play')}${web?'Открыть':'Демо'}</b></span></span>`;
   card.querySelector('.cover').prepend(cover(key));
   card.onclick=()=>{
     $('#projectTitle').textContent=name;
     $('#source').href='https://github.com/adibasik/'+repo;
     run();dialog.showModal();demo.scrollTop=0;$('#exit').focus()
   };
   $('#cards').append(card)
 }
 $('#projects sup').textContent=String($('#cards').children.length).padStart(2,'0')
}
renderCards();
for(const button of document.querySelectorAll('[data-filter]'))button.onclick=()=>{
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b===button));
 renderCards(button.dataset.filter)
};
function expand(full){
 dialog.classList.toggle('full',full);
 $('#size').innerHTML=icon(full?'shrink':'expand');$('#size').setAttribute('aria-label',full?'Свернуть':'Развернуть')
}
$('#size').onclick=()=>expand(!dialog.classList.contains('full'));
$('#exit').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{clearInterval(timer);demo.replaceChildren();expand(false)};
function shell(title,description,content){
 demo.innerHTML=`<div class="workbench"><div class="badge">Симуляция · ${title}</div><p class="sub">${description}</p>${content}</div>`
}
function check(id,label,on=true){
 return `<label class="line">${label}<input type="checkbox" id="${id}" ${on?'checked':''}></label>`
}
function calculators(){
 const frame=document.createElement('iframe');frame.title='RW Toolkit — калькуляторы';
 frame.src='https://adibasik.github.io/';demo.append(frame)
}
function moon(){
 const widgets=[
 ['Watermark','Логотип и TPS','Moonshine  •  20 TPS'],
 ['Info','Координаты и скорость','XYZ  18 / 64 / 27   •   4.3 BPS'],
 ['HotKeys','Горячие клавиши','Меню  [RSHIFT]'],
 ['Potions','Эффекты','Скорость II  •  1:39'],
 ['Notifications','Уведомления','Настройки загружены']
 ];
 shell('Интерфейс','Выбери цвет и включи нужные элементы. В окне предпросмотра показаны примерные игровые данные.',
 `<div class="hud" id="preview"></div>
 <div class="box"><div class="row" id="palette">${['Сирень','Персик','Мята'].map((s,i)=>'<button class="chip" aria-pressed="'+(i===0)+'">'+s+'</button>').join('')}</div>
 ${widgets.map(([id,text],i)=>check(id,text,i<3)).join('')}</div>`);
 const render=()=>{
   $('#preview').replaceChildren();
   for(const [id,,label] of widgets)if($('#'+id).checked){
     let chip=document.createElement('span');chip.textContent=label;$('#preview').append(chip)
   }
   if(!$('#preview').children.length)$('#preview').textContent='Все виджеты скрыты'
 };
 $('#demo .box').onchange=render;
 [...$('#palette').children].forEach((el,i)=>el.onclick=()=>{
   for(const b of $('#palette').children)b.setAttribute('aria-pressed',String(b===el));
   $('#preview').style.setProperty('--theme',['#d0a6ff','#ffbf96','#8bffcf'][i])
 });render()
}
function farm(){
 shell('Управление фермой','Настрой интервал, выбери слот и попробуй разорвать соединение. Счётчик возобновится после автоматического возврата.',
 `<div class="box">
 <label class="line">Слот компаса<select id="slot">${Array.from({length:9},(_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
 ${check('clicks','Повторять клики')}
 <label class="line" for="delay">Интервал<output id="delayLabel"></output></label>
 <input id="delay" type="range" min="5" max="60" step="5" value="20">
 </div><div class="row"><button id="disconnect" class="action">Разорвать связь</button><button id="reset" class="chip">Сбросить счётчик</button></div>
 <pre class="console" id="status"></pre>`);
 let count=0,last=performance.now(),until=0;
 function update(){
   let now=performance.now(),delay=+$('#delay').value*50;
   $('#delayLabel').value=delay/1000+' с';
   $('#disconnect').disabled=until>now;
   if(now<until)last=now;
   else if($('#clicks').checked&&now-last>=delay){count++;last=now}
   $('#status').textContent=(until>now?'Возврат на сервер через '+Math.ceil((until-now)/1000)+' с…':'На сервере · Слот '+$('#slot').value+' · '+($('#clicks').checked?'Клики включены':'Пауза'))+'\nКликов за сеанс — '+count
 }
 $('#reset').onclick=()=>{count=0;last=performance.now();update()};
 $('#disconnect').onclick=()=>{until=performance.now()+3000;update()};
 $('#delay').oninput=update;update();timer=setInterval(update,50)
}
function auto(){
 shell('Планировщик','Добавь команду и задай интервал в секундах. Сообщения появляются только в журнале демо.',
 `<form class="row"><input aria-label="Команда или сообщение" placeholder="/spawn" required maxlength="80" pattern=".*\\S.*"><label><input aria-label="Интервал" type="number" min="0.5" max="3600" step="0.1" value="3" required> с</label><button class="action">Добавить</button></form>
 <div class="box tasks"><div id="list"></div>${check('send','Запустить расписание',false)}</div>
 <div class="line">Журнал<button id="clear" class="chip">Очистить</button></div><pre id="log" class="console"></pre>`);
 let tasks=[{msg:'/home',sec:5,on:true},{msg:'Привет!',sec:2,on:true}],log=[];
 const schedule=t=>{t.next=performance.now()+t.sec*1000};
 function redraw(){
   $('#list').replaceChildren();
   tasks.forEach((t,i)=>{
     let item=document.createElement('div');item.className='line';
     item.innerHTML='<input aria-label="Включить задачу" type="checkbox"><span></span><button class="chip" aria-label="Удалить задачу">Удалить</button>';
     let enabled=item.querySelector('input');enabled.checked=t.on;
     enabled.onchange=()=>{t.on=enabled.checked;schedule(t)};
     item.querySelector('button').onclick=()=>{tasks.splice(i,1);redraw()};
     let message=item.querySelector('span'),every=document.createElement('small');message.textContent=t.msg;every.textContent='Интервал '+t.sec+' с';message.append(every);
     $('#list').append(item)
   });
   if(!tasks.length)$('#list').textContent='Добавь первую задачу'
 }
 $('#send').onchange=()=>tasks.forEach(schedule);
 $('#clear').onclick=()=>{log=[];$('#log').textContent=''};
 $('#demo form').onsubmit=e=>{
   e.preventDefault();let [msg,sec]=e.currentTarget.elements;
   if(!msg.value.trim())return;
   let t={msg:msg.value.trim(),sec:+sec.value,on:true};schedule(t);tasks.push(t);msg.value='';redraw()
 };
 redraw();timer=setInterval(()=>{
   if(!$('#send').checked)return;
   for(let t of tasks)if(t.on&&performance.now()>=t.next){
     schedule(t);log.unshift(new Date().toLocaleTimeString('ru-RU')+'  '+t.msg);
     log=log.slice(0,6);$('#log').textContent=log.join('\n')
   }
 },100)
}
function tape(){
 shell('Нажатия клавиш','Выбери действие и задержку. При нуле клавиша удерживается постоянно. В одной секунде 20 игровых тиков.',
 `<div class="box">
 <label class="line">Действие<select id="bind"><option value="attack">Атака</option><option value="forward">Вперёд</option><option value="use">Использование</option></select></label>
 <label class="line" for="ticks">Задержка<output id="ticksLabel"></output></label><input type="range" id="ticks" min="0" max="40" value="10">
 <div class="line"><button class="action" id="start">Запустить</button><kbd id="key"></kbd></div></div><pre class="console" id="cmd"></pre>`);
 let running=false,start=0;
 function render(){
   const key=$('#bind').value,ticks=+$('#ticks').value,passed=performance.now()-start;
   $('#ticksLabel').value=ticks?ticks+' тик. · '+ticks/20+' с':'Удержание';
   $('#key').textContent=({attack:'ЛКМ',forward:'W',use:'ПКМ'})[key];
   $('#key').classList.toggle('lit',running&&(ticks<8||matchMedia('(prefers-reduced-motion: reduce)').matches||passed%(ticks*50)<160));
   $('#cmd').textContent='/tapemouse '+key+' '+ticks+'\n'+(!running?'Остановлено':ticks?'Нажатий — '+(1+Math.floor(passed/(ticks*50))):'Клавиша зажата');
   $('#start').textContent=running?'Остановить':'Запустить'
 }
 $('#ticks').oninput=$('#bind').onchange=()=>{start=performance.now();render()};
 $('#start').onclick=()=>{running=!running;start=performance.now();render()};
 render();timer=setInterval(()=>{if(running)render()},50)
}
