const $=q=>document.querySelector(q);
const concepts=[
 ['Order Desk','Система обработки заявок','Заявки с сайта и из чатов попадают в общую базу. Бот уточняет детали, назначает ответственного и напоминает о сроках. На панели видно, какие обращения остались без ответа.'],
 ['Pixel Forge','Студия пиксельной анимации','Редактор со слоями, палитрами и покадровой анимацией. Полупрозрачный предыдущий кадр помогает рисовать движение. Результат можно будет сохранить как GIF или набор кадров.'],
 ['Showroom 3D','Конструктор витрин для товаров','Продавец загружает модель товара, меняет материалы и свет, выбирает ракурсы. Из одной сцены можно будет получить интерактивную витрину для сайта, серию карточек и короткий ролик.']
];
$('#concepts').innerHTML=concepts.map(([name,tag,description])=>`<details><summary><b>${name}</b><span>${tag}</span></summary><p>${description}</p></details>`).join('');
const dialog=$('dialog'),demo=$('#demo');
function showKoma(){
 const frame=document.createElement('iframe');
 frame.title='KOMA Sushi Club · демо';
 frame.src='koma/index.html';
 demo.replaceChildren(frame);
 dialog.showModal();
 $('#exit').focus();
}
function expand(full){
 dialog.classList.toggle('full',full);
 $('#size use').setAttribute('href',full?'#shrink':'#expand');
 $('#size').setAttribute('aria-label',full?'Свернуть':'Развернуть');
}
$('#previewKoma').onclick=$('#openKoma').onclick=showKoma;
$('#size').onclick=()=>expand(!dialog.classList.contains('full'));
$('#exit').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{demo.replaceChildren();expand(false)};
