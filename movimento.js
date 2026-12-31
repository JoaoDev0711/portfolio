'use strict';

(() => {
  const {sin, cos, PI, min, max} = Math;
  const tau = PI * 2;

  // Desenhos em perspectiva. O espaço de desenho é sempre 600 por 360.
  function illustration(canvas, kind) {
    const ctx=canvas.getContext('2d');
    if (!ctx) return null;
    const ink=ctx.createLinearGradient(95,60,485,280);
    ['#2252ee','#51aeff','#beefff','#438fff','#285bff','#60dfff']
      .forEach((color,i)=>ink.addColorStop(i/5,color));

    function stroke(color=ink, width=1.5, opacity=1, glow=0) {
      ctx.globalAlpha=opacity;
      ctx.lineWidth=width;
      ctx.strokeStyle=color;
      ctx.shadowBlur=glow;
      ctx.stroke();
      ctx.shadowBlur=0;
      ctx.globalAlpha=1;
    }
    function line(points,...style) {
      ctx.beginPath();
      for (const point of points) ctx.lineTo(...point);
      stroke(...style);
    }
    function dot(x,y,r) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,tau);
      ctx.fillStyle='#448dff';
      ctx.fill();
      stroke('#b1faff',1.8,1,8);
    }
    function halo(t) {
      for (const [x,y,s] of [[73,90,7],[510,270,5],[451,49,4]]) {
        line([[x-s,y],[x+s,y]],'#79beff',1);
        line([[x,y-s],[x,y+s]],'#79beff',1);
      }
      ctx.save();
      ctx.translate(300,189);
      ctx.rotate(-.227);
      ctx.beginPath();
      ctx.ellipse(0,0,262,102,0,0,tau);
      ctx.setLineDash([3,6]);
      ctx.lineDashOffset=-5*t;
      stroke('#367ee8',1,.38);
      dot(262*cos(.63*t+2.85),102*sin(.63*t+2.85),3);
      ctx.restore();
    }

    function code(t) {
      const shapes=[
        [[235,107],[120,176],[215,247],[240,228],[172,178],[249,131]],
        [[341,60],[372,60],[273,291],[242,291]],
        [[393,111],[486,184],[371,252],[358,227],[435,183],[369,134]]
      ];
      const yaw=.36*sin(t*.92)-.24, pitch=.38+.12*cos(t*1.25);
      const shift=180+6*sin(t*1.4);
      const roll=-.157;
      shapes.forEach((points,k)=>{
        const spread=(k-1)*(10+12*sin(1.64*t));
        const lift=k===1 ? 10*cos(1.64*t) : 0;
        for (let layer=0;layer<=17;layer++) {
          ctx.beginPath();
          for (const [px,py] of points) {
            const x=px-300+spread,y=py-180,z=layer*3.4-40+lift;
            const dx=x*cos(yaw)-z*sin(yaw), dz=z*cos(yaw)+x*sin(yaw);
            const perspective=1050/(1050-y*sin(pitch)-dz*cos(pitch));
            const dy=y*cos(pitch)-dz*sin(pitch);
            ctx.lineTo(300+(dx*cos(roll)-dy*sin(roll))*perspective,
              shift+(dx*sin(roll)+dy*cos(roll))*perspective);
          }
          ctx.closePath();
          if (layer===17) {
            ctx.fillStyle='#0b3193';
            ctx.fill();
            stroke(ink,3.5,1,13);
          } else stroke(ink,1.25,.52);
        }
      });
    }

    function sales(t) {
      ctx.transform(1,-.07,0,1,0,32);
      const nodes=[];
      for (let i=0;i<3;i++) {
        const x=154+i*128;
        const height=[96,159,226][i]*(.88+.12*sin(1.65*t-i*1.25));
        const count=18+i*9;
        for (let j=0;j<=count;j++) {
          const f=j/count;
          ctx.beginPath();
          ctx.ellipse(x,307-height*f,51,16,0,0,tau);
          if (j===count) {
            ctx.fillStyle='#124bc7b8';
            ctx.fill();
            stroke(ink,2,1,8);
          } else stroke(ink,1.6,.16+.68*f);
        }
        nodes.push([x,265-height]);
      }
      const top=nodes[2][1]-22;
      const route=[[61,237],nodes[0],[227,nodes[0][1]+9],nodes[1],[347,nodes[1][1]+12],nodes[2],[463,top]];
      line(route,ink,3.5,1,11);
      line([[425,top-4],[463,top],[445,top+34]],ink,3.5,1,9);
      for (const [x,y] of nodes) dot(x,y,5);
      const u=(t*1.7)%7, i=Math.floor(u), f=u-i;
      if (i<6) dot(...route[i].map((v,k)=>v+(route[i+1][k]-v)*f),4);
    }

    function book(t) {
      ctx.translate(300,190+4*sin(t*1.25));
      ctx.rotate(-.122);
      ctx.translate(-300,-190);
      // A lombada permanece fixa. A borda livre se curva durante a virada.
      function page(angle,bend,active=false,bright=false) {
        const edge=cos(angle), height=sin(angle);
        ctx.beginPath();
        ctx.moveTo(300,151);
        ctx.quadraticCurveTo(300+edge*83+bend,106-87*height,300+218*edge,139-111*height);
        ctx.lineTo(300+205*edge,284-111*height);
        ctx.quadraticCurveTo(300+edge*83+bend,230-87*height,300,298);
        ctx.closePath();
        if (active) {
          ctx.fillStyle='#0a46ac88';
          ctx.fill();
        }
        if (active||bright) stroke(ink,2.8,1,10);
        else stroke(ink,1.1,.56);
      }
      const start=.81+.05*sin(1.7*t);
      for (let i=0;i<=24;i++) {
        const a=i*start/24;
        page(a,0,false,i===24||!i);
        page(PI-a,0,false,i===24||!i);
      }
      const f=(t/3.6)%1;
      const turn=f*f*(3-2*f);
      page(start+(PI-2*start)*turn,42*sin(tau*turn),true);
      line([[300,151],[300,298]],'#97eaff',3);
    }
    const draw={site:code,vendas:sales,livro:book}[kind];
    return t=>{
      ctx.setTransform(canvas.width/600,0,0,canvas.height/360,0,0);
      ctx.clearRect(0,0,600,360);
      ctx.save();
      ctx.lineJoin=ctx.lineCap='round';
      ctx.shadowColor='#297aff';
      halo(t);
      draw(t);
      ctx.restore();
    };
  }

  const button=document.querySelector('.motion');
  const dialog=document.querySelector('#imagem');
  if (!button || !window.IntersectionObserver || !window.ResizeObserver) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const key='joao:pausar';
  let paused=reduced.matches;
  try { paused ||= localStorage.getItem(key)==='sim'; } catch {}
  let frame=0, last=0;
  const items=new Map();

  function fallback(item) {
    item.canvas.remove();
    item.box.classList.remove('animated-art');
    item.failed=true;
    item.draw=null;
  }

  function prepare(item) {
    const {canvas,box}=item;
    const size=Math.round(min(920,box.clientWidth*min(2,devicePixelRatio*1.4)));
    if (!size) return;
    if (canvas.width!==size || !item.draw) {
      canvas.width=size;
      canvas.height=Math.round(size*.6);
    }
    if (!item.draw) {
      item.draw=illustration(canvas,box.querySelector('img').className);
      if (!item.draw) return fallback(item);
      box.append(canvas);
    }
    item.dirty=false;
  }

  function schedule() {
    if (paused || document.hidden || dialog.open || ![...items.values()].some(i=>i.visible&&!i.failed)) {
      cancelAnimationFrame(frame);
      frame=last=0;
    } else if (!frame) frame=requestAnimationFrame(render);
  }

  function render(now) {
    frame=0;
    // Limita o custo em telas de alta frequência e não recupera o tempo em pausa.
    const interval=31;
    if (!last || now-last>=interval) {
      const dt=last?min(.075,(now-last)/1000):0;
      last=now;
      for (const item of items.values()) {
        if (!item.visible || item.failed) continue;
        try {
          if (item.dirty) prepare(item);
          if (!item.draw) continue;
          item.time+=dt;
          item.draw(item.time);
          item.box.classList.add('animated-art');
        } catch (error) {
          fallback(item);
          console.warn('Mantida a arte estática.',error);
        }
      }
    }
    schedule();
  }

  const visibility=new IntersectionObserver(entries=>{
    for (const entry of entries) items.get(entry.target).visible=entry.isIntersecting;
    schedule();
  });
  const resize=new ResizeObserver(entries=>{
    for (const entry of entries) items.get(entry.target).dirty=true;
  });

  for (const box of document.querySelectorAll('.figure')) {
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const item={box,canvas,time:0,visible:false,dirty:true};
    items.set(box,item);
    visibility.observe(box);
    resize.observe(box);
  }

  function update() {
    document.documentElement.classList.toggle("paused",paused);
    button.title=paused?'Ativar animações':'Pausar animações';
    button.setAttribute('aria-label',button.title);
    button.classList.toggle('paused',paused);
    schedule();
  }
  button.addEventListener('click',()=>{
    paused=!paused;
    try {
      if (paused) localStorage.setItem(key,'sim');
      else localStorage.removeItem(key);
    } catch {}
    update();
  });
  reduced.addEventListener('change',event=>{
    if (event.matches) {paused=true;update();}
  });
  new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',schedule);
  button.hidden=false;
  update();
})();

