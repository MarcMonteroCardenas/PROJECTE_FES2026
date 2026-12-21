// Adaptació de l'app.js original: mateixa font CSV i mateix llindar.
const CO2_LIMIT = 900;
const CSV_URL = "./dades_simulades.csv";
const requiredColumns = ["hora", "nom", "temperatura", "co2", "purificador_co2", "moviment"];
const numberFormat = new Intl.NumberFormat("ca-ES");
const temperatureFormat = new Intl.NumberFormat("ca-ES", {minimumFractionDigits:2, maximumFractionDigits:2});
const $ = id => document.getElementById(id);
let records = [], roomRecords = [], index = 0, selectedMeasure = "co2", timer = null;

function parseNumber(value, column, lineNumber) {
  const parsed = Number(value);
  if (value === "" || !Number.isFinite(parsed)) throw new Error(`Valor no vàlid de "${column}" a la línia ${lineNumber}.`);
  return parsed;
}
function timeInMinutes(time) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) throw new Error(`L'hora "${time}" no té el format HH:MM.`);
  return Number(match[1]) * 60 + Number(match[2]);
}
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length < 2) throw new Error("El CSV no conté mesures.");
  const headers = lines[0].replace(/^\uFEFF/, "").split(",").map(h=>h.trim());
  const missing = requiredColumns.filter(h=>!headers.includes(h));
  if (missing.length) throw new Error(`Falten columnes: ${missing.join(", ")}.`);
  return lines.slice(1).map((line,i)=>{
    const values = line.split(",").map(v=>v.trim());
    if(values.length !== headers.length) throw new Error(`Nombre de camps inesperat a la línia ${i+2}.`);
    const r = Object.fromEntries(headers.map((h,j)=>[h,values[j]]));
    const reading = {
      hora:r.hora, nom:r.nom,
      temperatura: parseNumber(r.temperatura,"temperatura",i+2),
      co2: parseNumber(r.co2,"co2",i+2),
      purificador_co2: parseNumber(r.purificador_co2,"purificador_co2",i+2),
      moviment:parseNumber(r.moviment,"moviment",i+2)
    };
    timeInMinutes(reading.hora);
    if (!reading.nom || reading.co2 < 0 || ![0,1].includes(reading.purificador_co2) || ![0,1].includes(reading.moviment)) throw new Error(`Lectura no vàlida a la línia ${i+2}.`);
    return reading;
  });
}
function latestRoomReading(list, roomId) {
  return list.filter(r=>r.nom===roomId).reduce((latest,r)=>!latest||timeInMinutes(r.hora)>timeInMinutes(latest.hora)?r:latest,null);
}
function displayError(message) {
  $("error-message").textContent=message;
  $("error-message").hidden=false;
}
function setDevice(id,active) {
  const el=$(id);
  el.textContent=active?"Encès":"Apagat";
  el.className="device-state "+(active?"active":"inactive");
}
function setRoom(room, preferredTime) {
  stopPlayback();
  roomRecords=records.filter(r=>r.nom===room).sort((a,b)=>timeInMinutes(a.hora)-timeInMinutes(b.hora));
  if (!roomRecords.length) {displayError("No s'han trobat lectures per a aquesta aula."); return;}
  $("error-message").hidden=true;
  $("time-range").max=roomRecords.length-1;
  const preferred=roomRecords.findIndex(r=>r.hora===preferredTime);
  const latest=latestRoomReading(records, room);
  index=preferred>=0?preferred:roomRecords.indexOf(latest);
  renderReading();
}
function renderReading() {
  const r=roomRecords[index];
  if(!r)return;
  const alert=r.co2>CO2_LIMIT;
  $("dashboard-title").textContent="Aula "+r.nom;
  $("reading-time").textContent=(index===roomRecords.length-1?"Última lectura":"Lectura seleccionada")+" · "+r.hora+" · "+(index+1)+"/"+roomRecords.length;
  $("time-label").textContent=r.hora;
  $("time-range").value=index;
  $("time-range").setAttribute("aria-valuetext",r.hora);
  $("temperature-value").textContent=temperatureFormat.format(r.temperatura);
  $("co2-value").textContent=numberFormat.format(r.co2);
  $("co2-meter-fill").style.width=Math.min(r.co2/1200*100,100)+"%";
  $("co2-meter-track").setAttribute("aria-label",`CO₂: ${r.co2} ppm. Llindar: ${CO2_LIMIT} ppm.`);
  $("co2-card").classList.toggle("is-alert",alert);
  $("co2-distance").textContent=alert?`${r.co2-CO2_LIMIT} ppm per sobre del llindar`:r.co2===CO2_LIMIT?"Al llindar configurat":`${CO2_LIMIT-r.co2} ppm per sota del llindar`;
  $("co2-status").textContent=alert?"Supera el llindar":"Dins del llindar";
  $("co2-status").className="tag "+(alert?"warn":"good");
  $("room-state").textContent=alert?"Avís de CO₂":"CO₂ dins del llindar";
  $("room-state").className="tag "+(alert?"warn":"good");
  $("movement-value").textContent=r.moviment?"Detectat":"No detectat";
  setDevice("purifier-value",Boolean(r.purificador_co2));
  setDevice("lights-value",Boolean(r.moviment)); // main.py assigna llums = moviment.
  drawRoom($("room-canvas"),r);
  drawChart();
}
async function loadReadings() {
  const button=$("refresh-button");
  button.disabled=true;button.setAttribute("aria-busy","true");$("error-message").hidden=true;
  try {
    const response=await fetch(CSV_URL,{cache:"no-store"});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const newRecords=parseCsv(await response.text());
    records=newRecords;
    const heroReading=records.find(r=>r.nom==="Q1/1003"&&r.hora==="11:30") || records.find(r=>r.nom==="Q1/1003");
    if(heroReading){
      drawRoom($("hero-room"),heroReading);
      $("home-time").textContent="CO₂ · "+heroReading.hora;
      $("home-co2").textContent=numberFormat.format(heroReading.co2);
      $("home-temp").textContent=temperatureFormat.format(heroReading.temperatura);
      $("home-alert").textContent=heroReading.co2>CO2_LIMIT?"Supera el llindar":"Dins del llindar";
      $("home-alert").className="tag "+(heroReading.co2>CO2_LIMIT?"warn":"good");
      $("home-motion").textContent=heroReading.moviment?"Moviment detectat":"Moviment no detectat";
      $("home-motion").className="tag "+(heroReading.moviment?"good":"");
      $("home-caption").textContent="Representació esquemàtica · Exemple del CSV a les "+heroReading.hora;
    }
    $("home-count").textContent=records.length;
    const rooms=[...new Set(records.map(r=>r.nom))];
    $("home-rooms").textContent=rooms.length;
    const times=records.map(r=>r.hora).sort();
    $("flow-count").textContent=records.length+" lectures · "+times[0]+"–"+times[times.length-1];
    const previous=$("room-select").value;
    $("room-select").replaceChildren(...rooms.map(room=>new Option("Aula "+room,room)));
    $("room-select").value=rooms.includes(previous)?previous:rooms[0];
    setRoom($("room-select").value);
  } catch(error) {
    displayError("No s'han pogut carregar les lectures: "+error.message);
  } finally {button.disabled=false;button.removeAttribute("aria-busy");}
}
function stopPlayback() {
  clearInterval(timer);timer=null;
  $("play-button").textContent="▶";
  $("play-button").setAttribute("aria-label","Reproduir dia");
  $("play-button").title="Reproduir dia";
}
function togglePlayback() {
  if(timer){stopPlayback();return;}
  if(!roomRecords.length)return;
  if(index===roomRecords.length-1){index=0;renderReading();}
  $("play-button").textContent="Ⅱ";
  $("play-button").setAttribute("aria-label","Pausar simulació");
  $("play-button").title="Pausar simulació";
  timer=setInterval(()=>{
    if(index>=roomRecords.length-1){stopPlayback();return;}
    index++;renderReading();
    if(index>=roomRecords.length-1)stopPlayback();
  },900);
}
function showPage() {
  const demo=location.hash==="#demo";
  $("home-page").hidden=demo;$("demo-page").hidden=!demo;
  $("nav-home").toggleAttribute("aria-current",!demo);
  $("nav-demo").toggleAttribute("aria-current",demo);
  if(demo){$("nav-demo").setAttribute("aria-current","page");renderReading();}
  else{$("nav-home").setAttribute("aria-current","page");stopPlayback();}
  if(location.hash!=="#funcionament")window.scrollTo(0,0);
  else $("funcionament").scrollIntoView();
}
function drawRoom(canvas,reading) {
  const c=canvas.getContext("2d");c.clearRect(0,0,900,650);
  const P=(x,y,z=0)=>[450+(x-y)*46,248+(x+y)*25-z*63];
  function polygon(points,fill,stroke="#849e8f",line=1.5){
    c.beginPath();points.forEach((p,i)=>{const a=P(...p);i?c.lineTo(...a):c.moveTo(...a);});c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke();}
  }
  function line(a,b,color,width=1){c.beginPath();c.moveTo(...P(...a));c.lineTo(...P(...b));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function box(x,y,z,w,d,h,top,front,side,stroke="#7a9988"){
    polygon([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],side,stroke);
    polygon([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],front,stroke);
    polygon([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],top,stroke);
  }
  function wallX(y,x0,x1,z0,z1,fill,stroke="#87a797"){polygon([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],fill,stroke);}
  function wallY(x,y0,y1,z0,z1,fill,stroke="#87a797"){polygon([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],fill,stroke);}
  // Paviment i dues parets: esquema axonomètric d'una aula.
  c.save();c.shadowColor="#315b4130";c.shadowBlur=27;c.shadowOffsetY=16;
  polygon([[0,0,0],[7,0,0],[7,6,0],[0,6,0]],"#b6cec0",null);c.restore();
  box(0,0,-.18,7,6,.18,"#d4dfd2","#8daa9a","#9bb6a5");
  polygon([[0,0,0],[7,0,0],[7,6,0],[0,6,0]],"#dce5d8","#8eaa9b");
  for(let x=1;x<7;x++)line([x,0,0],[x,6,0],"#c0d0c3",1);
  for(let y=1;y<6;y++)line([0,y,0],[7,y,0],"#c0d0c3",1);
  wallX(0,0,7,0,2.85,"#e8eee8","#9eb7a7");
  wallY(0,0,6,0,2.85,"#d0e0d4","#9eb7a7");
  // Tall window bank and board.
  for(let i=0;i<2;i++){
    let y=.75+i*2.35;
    wallY(.015,y,y+2.03,1,2.45,"#f7faf6","#8ba79a");
    wallY(.024,y+.1,y+1.93,1.1,2.35,"#a6cee0","#8faebe");
    line([.03,y+1.015,1.1],[.03,y+1.015,2.35],"#e8f5f8",5);
    line([.03,y+.1,1.74],[.03,y+1.93,1.74],"#e8f5f8",4);
    polygon([[.032,y+.2,2.2],[.032,y+.9,2.2],[.032,y+1.5,1.2],[.032,y+.8,1.2]],"#d9edf350",null);
  }
  wallX(.016,1.05,4.95,1.05,2.4,"#9bb2a5","#829e8c");
  wallX(.026,1.15,4.85,1.14,2.31,"#fbfcf8","#becfc2");
  for(let i=0;i<3;i++)line([1.45,.03,1.86-i*.21],[3.68-i*.3,.03,1.86-i*.21],"#a4b9af",3);
  // Door and light strip, illustrative fixtures.
  wallX(.015,5.75,6.65,0,2.25,"#b3c9b9","#819f8b");
  line([6.48,.027,.95],[6.58,.027,.95],"#577868",5);
  const lights=Boolean(reading.moviment);
  box(1.05,.11,2.55,3.8,.12,.12,lights?"#fff1c1":"#dce4df",lights?"#ffe09c":"#b3c4b8","#d2ddce","#a9bda9");
  if(lights){c.save();c.globalAlpha=.16;polygon([[1,.15,2.5],[4.9,.15,2.5],[6.7,4.5,0],[.4,4.5,0]],"#fff2ac",null);c.restore();}
  // CO₂ sensor, positioned schematically.
  wallX(.065,5.05,5.48,1.5,1.95,"#ffffff","#809d8e");
  wallX(.075,5.12,5.41,1.7,1.87,reading.co2>CO2_LIMIT?"#ce8c32":"#319873",null);
  // Teacher desk and six student tables.
  function desk(x,y,w,d) {
    for(const xx of [x+.08,x+w-.15])for(const yy of [y+.09,y+d-.16])box(xx,yy,.02,.08,.08,.6,"#a3b8ad","#7d9b8a","#6d907f",null);
    box(x,y,.62,w,d,.10,"#e8d8ae","#c6b181","#d4c196","#a79876");
  }
  function chair(x,y){
    for(const xx of [x+.04,x+.45])for(const yy of [y+.04,y+.45])box(xx,yy,.01,.055,.055,.34,"#92a9a0","#789387","#749083",null);
    box(x,y,.33,.54,.53,.08,"#80b4a1","#4d8f78","#5b9c84");
    box(x,y+.43,.4,.54,.09,.43,"#9acbb9","#578e7c","#6ca890");
  }
  const furniture=[];
  furniture.push({x:3.5,y:.65,draw:()=>{desk(3.35,.55,1.95,.75);box(4.05,.68,.72,.48,.29,.06,"#6e9182","#4c7161","#587c6c");chair(4.05,1.36);}});
  furniture.push({x:6.25,y:1.55,draw:()=>{box(6.18,1.25,0,.62,.56,1.04,"#f7faf9","#d1e1d7","#bacfc3","#95afa0");for(let z=.2;z<.8;z+=.13)line([6.26,1.82,z],[6.72,1.82,z],"#91ac9c",2);const q=P(6.49,1.83,.92);c.beginPath();c.arc(...q,6,0,Math.PI*2);c.fillStyle=reading.purificador_co2?"#259c70":"#9ba9a4";c.fill();}});
  for(let y of [2.05,3.55,5.03])for(let x of [1.05,3.15]){
    furniture.push({x,y,draw:()=>{desk(x,y,1.43,.67);chair(x+.4,y+.77);box(x+.28,y+.17,.72,.33,.22,.025,"#f5f8f6","#c0cfc5","#afc1b6","#91a69b");}});
  }
  furniture.sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(o=>o.draw());
  function callout(x,y,z,label,value,active,side){
    const q=P(x,y,z), w=Math.max(150,c.measureText(value).width+44),h=62;
    c.font="600 20px system-ui";
    const bx=side==="left"?Math.max(14,q[0]-w-45):Math.min(886-w,q[0]+34), by=Math.max(10,q[1]-h-28);
    c.beginPath();c.moveTo(...q);c.lineTo(side==="left"?bx+w:bx,by+h/2);c.strokeStyle=active;c.lineWidth=2;c.stroke();
    c.beginPath();c.arc(...q,5,0,Math.PI*2);c.fillStyle=active;c.fill();
    c.shadowColor="#27473518";c.shadowBlur=11;c.shadowOffsetY=4;c.fillStyle="#fff";c.beginPath();c.roundRect(bx,by,w,h,12);c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
    c.fillStyle="#64796e";c.font="600 17px system-ui";c.fillText(label,bx+13,by+23);
    c.fillStyle=active;c.font="700 23px system-ui";c.fillText(value,bx+13,by+49);
  }
  callout(5.3,.07,1.78,"Sensor CO₂",reading.co2+" ppm",reading.co2>CO2_LIMIT?"#ae671f":"#187a5a","right");
  callout(6.48,1.83,.92,"Purificador",reading.purificador_co2?"Encès":"Apagat",reading.purificador_co2?"#187a5a":"#687a70","right");
  callout(1.7,.1,2.65,"Llums",lights?"Encesos":"Apagats",lights?"#187a5a":"#687a70","left");
}
function drawChart() {
  const canvas=$("trend-chart");
  if (!roomRecords.length||canvas.clientWidth<10)return;
  const width=canvas.clientWidth,height=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=width*ratio;canvas.height=height*ratio;
  const c=canvas.getContext("2d");c.scale(ratio,ratio);
  const co2=selectedMeasure==="co2", values=roomRecords.map(r=>r[selectedMeasure]);
  const min=co2?0:Math.floor(Math.min(...values)-.4),max=co2?Math.max(1200,Math.ceil(Math.max(...values)/300)*300):Math.ceil(Math.max(...values)+.4);
  const left=width<450?40:48,right=16,top=16,bottom=29,w=width-left-right,h=height-top-bottom;
  const x=i=>left+w*(roomRecords.length===1?.5:i/(roomRecords.length-1));
  const y=v=>top+h*(1-(v-min)/(max-min));
  c.font="12px system-ui";c.strokeStyle="#e0e9e3";c.fillStyle="#63786d";c.lineWidth=1;
  for(let i=0;i<=4;i++){const v=min+(max-min)*i/4;const yy=y(v);c.beginPath();c.moveTo(left,yy);c.lineTo(width-right,yy);c.stroke();c.textAlign="right";c.fillText(co2?Math.round(v):v.toFixed(1),left-8,yy+4);}
  const tickIndexes=[0,Math.round((roomRecords.length-1)*.25),Math.round((roomRecords.length-1)*.5),Math.round((roomRecords.length-1)*.75),roomRecords.length-1];
  c.textAlign="center";for(const i of tickIndexes)c.fillText(roomRecords[i].hora,x(i),height-6);
  if(co2){const yy=y(CO2_LIMIT);c.strokeStyle="#b37427";c.setLineDash([6,5]);c.beginPath();c.moveTo(left,yy);c.lineTo(width-right,yy);c.stroke();c.setLineDash([]);}
  const g=c.createLinearGradient(0,top,0,height-bottom);g.addColorStop(0,"#258e6740");g.addColorStop(1,"#258e6700");
  c.beginPath();values.forEach((v,i)=>i?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v)));c.lineTo(x(values.length-1),height-bottom);c.lineTo(x(0),height-bottom);c.closePath();c.fillStyle=g;c.fill();
  c.beginPath();values.forEach((v,i)=>i?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v)));c.strokeStyle="#21815f";c.lineWidth=2.3;c.lineJoin="round";c.stroke();
  if(co2){values.forEach((v,i)=>{if(v>CO2_LIMIT){c.beginPath();c.arc(x(i),y(v),3.7,0,Math.PI*2);c.fillStyle="#c78532";c.fill();}});}
  const v=values[index];c.strokeStyle="#82a995";c.lineWidth=1;c.setLineDash([3,3]);c.beginPath();c.moveTo(x(index),top);c.lineTo(x(index),height-bottom);c.stroke();c.setLineDash([]);c.beginPath();c.arc(x(index),y(v),5.5,0,Math.PI*2);c.fillStyle="#176b50";c.fill();c.strokeStyle="white";c.lineWidth=2;c.stroke();
  $("chart-subtitle").textContent=co2?"Concentració de CO₂ (ppm)":"Temperatura ambient (°C)";
  $("threshold-legend").hidden=!co2;
  $("chart-summary").textContent=co2?`${roomRecords.filter(r=>r.co2>CO2_LIMIT).length} de ${roomRecords.length} lectures superen 900 ppm · Màx. ${Math.max(...values)} ppm`:`Mín. ${temperatureFormat.format(Math.min(...values))} °C · Màx. ${temperatureFormat.format(Math.max(...values))} °C`;
  canvas.setAttribute("aria-label",`Evolució de ${selectedMeasure} per a ${roomRecords[index].nom}. Lectura a les ${roomRecords[index].hora}: ${v} ${co2?"ppm":"°C"}.`);
  canvas.onclick=e=>{const rect=canvas.getBoundingClientRect();const i=Math.round((e.clientX-rect.left-left)/w*(values.length-1));index=Math.max(0,Math.min(values.length-1,i));stopPlayback();renderReading();};
}
function selectMeasure(measure){selectedMeasure=measure;$("chart-co2").setAttribute("aria-pressed",measure==="co2");$("chart-temp").setAttribute("aria-pressed",measure==="temperatura");drawChart();}
$("room-select").addEventListener("change",()=>setRoom($("room-select").value, roomRecords[index]?.hora));
$("time-range").addEventListener("input",()=>{stopPlayback();index=Number($("time-range").value);renderReading();});
$("latest-button").addEventListener("click",()=>{stopPlayback();index=roomRecords.length-1;renderReading();});
$("play-button").addEventListener("click",togglePlayback);
$("refresh-button").addEventListener("click",loadReadings);
$("chart-co2").addEventListener("click",()=>selectMeasure("co2"));
$("chart-temp").addEventListener("click",()=>selectMeasure("temperatura"));
window.addEventListener("hashchange",showPage);
window.addEventListener("resize",drawChart);
drawRoom($("hero-room"),{co2:954,temperatura:20.70,purificador_co2:1,moviment:1});
showPage();
loadReadings();
