const names = ['包豪斯','无限循环','对话','拱门','流动棋盘','海上日出','黑猫','旧时笔记','平衡','山峦','引号','花开'];
const palettes = ['#fff3dc','#102cca','#ef9aa8','#143c2d','#ccacf2','#fff1d6','#ffda48','#a75839','#132443','#ffc2a1','#fff3de','#662d80'];
const inks = ['#151619','#fff5d9','#751a38','#ffe9b7','#301435','#103c87','#171c20','#202534','#fff4dd','#164d40','#1d242a','#622548'];
function art(id) {
  const shapes = [];
  const put = s => shapes.push(s);
  const circle=(x,y,r,c)=>put('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>');
  const rect=(x,y,w,h,c)=>put('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>');
  const path=(d,c,stroke='',sw=1)=>put('<path d="'+d+'" fill="'+c+'" '+(stroke?'stroke="'+stroke+'" stroke-width="'+sw+'"':'')+'/>');
  switch(id){
  case 0:
    for(let i=0;i<9;i++){let x=i%3*100,y=150+Math.floor(i/3)*100;put('<g transform="translate('+x+' '+y+') rotate('+[0,90,270,180][i%4]+' 50 50)">');path('M0 0H100A100 100 0 0 1 0 100Z',['#123cb0','#ef3b23','#ffc000','#171819'][i%4]);put('</g>')}break;
  case 1:path('M-45 340 C125 420 195 85 290 219 S260 434 151 281 S24 188 57 297 S196 398 344 188','none','#d5ef38',45);break;
  case 2:
    for(let i=0;i<2;i++){put('<g transform="'+(i?'translate(300 12) scale(-1 1)':'')+'">');path('M0 140 Q64 155 60 224 Q60 245 87 267 L67 277 L76 288 L64 294 Q74 322 47 327 L41 361 L0 395Z','#8f2348');put('</g>')}break;
  case 3:for(let k=0;k<6;k++){let x=12+10*k;path('M'+x+' 450V175 A'+(150-x)+' '+(150-x)+' 0 0 1 '+(300-x)+' 175V450','none','#e9dfae',2)}circle(150,152,30,'#efb647');break;
  case 4:for(let j=-1;j<10;j++)for(let i=-1;i<7;i++)if((i+j)%2===0){let x=i*55,y=j*55;path('M'+x+' '+y+'q30 14 55 0l-10 55q-25 14 -55 0z','#f57a3e')}rect(30,172,240,88,'#fff2dd');break;
  case 5:circle(220,155,49,'#fc5136');for(let j=0;j<5;j++)path('M0 '+(255+j*45)+'q65 -32 147 -5t153 -17v30q-68 40 -153 17t-147 5Z','#1855a4');break;
  case 6:path('M30 450Q33 313 115 286L96 184L155 230L210 181L219 269Q221 309 174 321L233 450Z','#191d20');circle(145,263,11,'#ffda48');circle(189,256,11,'#ffda48');path('M207 450Q320 385 263 337','none','#191d20',20);break;
  case 7:rect(0,0,31,450,'#20334b');for(let x of [7,16,24])rect(x,0,2,450,'#ecd9af');rect(48,145,235,153,'#283646');rect(51,148,229,147,'#f5e6c5');rect(58,155,215,133,'#37404a');rect(60,157,211,129,'#faedcf');break;
  case 8:path('M24 242 Q132 185 262 249 M140 201V359 M29 239V300 M250 245V310','none','#eee6c9',2);circle(29,320,23,'#eab838');circle(250,334,25,'#f2ead5');path('M110 358h60a30 30 0 0 1 -60 0Z','#f6743b');break;
  case 9:circle(210,192,48,'#ffe9c6');for(let j=0;j<3;j++)path('M0 '+(260+j*53)+'L85 '+(207+j*58)+'l69 30 78 -53 68 20V450H0Z',['#a1cbb0','#488d75','#174f47'][j]);break;
  case 10:put('<text x="-12" y="290" font-family="Georgia,serif" font-size="360" fill="#f08a38">“</text><text x="95" y="480" font-family="Georgia,serif" font-size="360" fill="#39958c">”</text>');break;
  case 11:for(let j=0;j<2;j++)for(let i=0;i<4;i++)circle(18+i*85,140+j*150,58,j?'#ed4c20':'#fa8cab');rect(0,190,300,74,'#ffebcd');break;
  }
  return shapes.join('');
}
function coverSvg(title, opt={},image=''){
 const id=Object.prototype.hasOwnProperty.call(palettes,opt.template)?Number(opt.template):0;
 const size=Number(opt.size)||38, y=({top:75,middle:225,bottom:376})[opt.position]||([3,4,7,11].includes(id)?225:75);
 const chars=Array.from(title || '未命名');
 let font=Math.min(size, chars.length > 24 ? Math.max(11,Math.sqrt(18000/chars.length)) : size);
 let width=id===7?206:262, count=Math.max(1,Math.floor(width/font)), lines=[];
 for(let i=0;i<chars.length;i+=count)lines.push(chars.slice(i,i+count).join(''));
 let step=Math.min(font*1.18,390/lines.length),start=Math.max(24,Math.min(435-(lines.length-1)*step,y-(lines.length-1)*step/2));
 let tx=id===7?166:150;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1350" viewBox="0 0 300 450"><rect width="300" height="450" fill="'+palettes[id]+'"/>'+(image?'<image href="'+image+'" width="300" height="450" preserveAspectRatio="xMidYMid slice"/>':art(id))+'<g text-anchor="middle" font-family="'+(opt.font==='serif'?'Songti SC,serif':'PingFang SC,Microsoft YaHei,sans-serif')+'" font-size="'+font+'" font-weight="800" fill="'+xml2(opt.color||inks[id])+'">'+lines.map((l,i)=>'<text x="'+tx+'" y="'+(start+i*step)+'">'+xml2(l)+'</text>').join('')+'</g></svg>';
}
async function makeCover(app,title,opt){
 let data='';
 if(opt?.image){
   let file=app.vault.getAbstractFileByPath(opt.image);
   if(!file){new Notice('封面图片尚未同步，已使用内置模板');return makeCover(app,title,{...opt,image:undefined})}
   let blob=new Blob([await app.vault.readBinary(file)],{type:'image/'+(file.extension.toLowerCase()==='jpg'?'jpeg':file.extension.toLowerCase())});
   data=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)});
 }
 const svg=coverSvg(title,opt,data);
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1350;canvas.getContext('2d').drawImage(img,0,0);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
 return {title,bytes:new Uint8Array(await blob.arrayBuffer()),extension:'png',mediaType:'image/png'};
}

function selectRandomCover(opt, previous) {
 if(!opt?.random) return opt;
 const choices=names.map((_,id)=>id).filter(id=>id!==previous);
 const template=choices[Math.floor(Math.random()*choices.length)];
 return {...opt,template,image:undefined};
}
