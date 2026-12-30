'use strict';

(() => {
  const {sin, cos, PI, min, max} = Math;
  const tau = PI * 2;

  // A mesma curva da arte original, com um tubo em volta da linha central.
  // O navegador calcula orientação, profundidade e luz na placa gráfica.
  function knot(canvas) {
    const gl = canvas.getContext('webgl', {alpha:true, antialias:true, powerPreference:'low-power'});
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, source);
      gl.compileShader(part);
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 angles;
      uniform vec3 tilt;
      varying vec3 normal, side;
      varying float depth, phase;

      mat2 rotation(float a) {
        float c=cos(a), s=sin(a);
        return mat2(c,s,-s,c);
      }
      vec3 model(vec3 v) {
        v.xy = rotation(-.38) * v.xy;
        v.yz = rotation(-.46) * v.yz;
        return v;
      }
      vec3 turn(vec3 v) {
        v.yz = rotation(tilt.x) * v.yz;
        v.xz = rotation(tilt.y) * v.xz;
        v.xy = rotation(tilt.z) * v.xy;
        return v;
      }
      void main() {
        float a=angles.x, b=angles.y;
        float r=2.03+.75*cos(3.*a), dr=-2.25*sin(3.*a);
        vec2 radial=vec2(cos(2.*a),sin(2.*a));
        vec3 center=model(vec3(r*radial,1.08*sin(3.*a)));
        vec2 velocity=dr*radial+2.*r*vec2(-radial.y,radial.x);
        vec3 tangent=normalize(model(vec3(velocity,3.24*cos(3.*a))));
        vec3 u=normalize(cross(tangent,vec3(0.,0.,1.)));
        vec3 v=cross(u,tangent);
        normal=turn(cos(b)*u+sin(b)*v);
        side=turn(cos(b)*v-sin(b)*u);
        phase=84.*b+12.*a;
        vec3 pos=turn(center)+.694*normal;
        depth=pos.z;
        gl_Position=vec4(pos.x/3.68,-pos.y/3.68,-pos.z/4.,1.);
      }`);
    const derivatives=gl.getExtension('OES_standard_derivatives');
    shader(gl.FRAGMENT_SHADER, (derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`
      precision highp float;
      varying vec3 normal, side;
      varying float depth, phase;
      float band(float x,float width) {
        float u=x/width;
        return exp(-u*u);
      }
      void main() {
        // As nervuras e os reflexos seguem a superfície durante o giro.
        #ifdef GL_OES_standard_derivatives
          float detail=1.-smoothstep(1.35,3.9,fwidth(phase));
        #else
          float detail=smoothstep(.22,.95,abs(normal.z));
        #endif
        vec3 n=normalize(normal+.061*detail*sin(phase)*side);
        vec3 refl=reflect(vec3(0.,0.,-1.),n);
        float x=refl.x, y=refl.y, z=refl.z;
        float a=y+.34*x+.30+.08*z, b=x+.2*z+.63, c=y-.60+.2*z;
        float ridge=.5+.5*detail*cos(phase);
        float rim=pow(max(0.,1.-abs(n.z)),3.);
        float ambient=band(a,.23)+.7*band(b,.19)+.55*band(c,.08);
        float light=.56*band(a,.052)+.64*band(b,.041)+.83*band(c-.03,.022);
        float glow=.9*band(z-.3*x+.13,.14)+.7*band(z+.43,.048)+.48*band(x+.83,.09);
        float lit=(.51+.49*pow(max(0.,ridge),.45))*(.753+.135*depth);
        float spec=light+.65*rim+.15*pow(max(0.,ridge),6.);
        vec3 blue=vec3(12.,45.,142.)+ambient*vec3(36.,116.,217.)+glow*vec3(0.,85.,235.);
        gl_FragColor=vec4(lit*(blue+spec*vec3(232.,244.,250.))/255.,1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const rows=256, cols=48, uv=[], faces=[];
    for (let i=0;i<=rows;i++) {
      for (let j=0;j<=cols;j++) {
        uv.push(tau*i/rows,tau*j/cols);
        if (i===rows || j===cols) continue;
        const a=i*(cols+1)+j, b=a+cols+1;
        faces.push(a,b,a+1, b,a+1,b+1);
      }
    }
    function upload(target,data) {
      gl.bindBuffer(target,gl.createBuffer());
      gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    upload(gl.ARRAY_BUFFER,new Float32Array(uv));
    upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces));
    const attr=gl.getAttribLocation(program,'angles');
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    const tilt=gl.getUniformLocation(program,'tilt');
    gl.enable(gl.DEPTH_TEST);
    return (t,x,y) => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(tilt,.27*sin(.71*t)-.19*y,.34*sin(.49*t)+.24*x,.185*t+.07*sin(.8*t));
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    };
  }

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
  let frame=0, last=0, mouseX=0, mouseY=0, x=0, y=0;
  const items=new Map();
  const heroBox=document.querySelector('.orb');
  const coarse=matchMedia('(pointer: coarse)');

  function fallback(item) {
    item.canvas.remove();
    item.box.classList.remove('animated-art');
    item.failed=true;
    item.draw=null;
  }

  function prepare(item) {
    const {canvas,box,hero}=item;
    const size=Math.round(min(hero?1040:920,box.clientWidth*min(2,devicePixelRatio*1.4)));
    if (!size) return;
    if (canvas.width!==size || !item.draw) {
      canvas.width=size;
      canvas.height=hero?size:Math.round(size*.6);
    }
    if (!item.draw) {
      item.draw=hero?knot(canvas):illustration(canvas,box.querySelector('img').className);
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
    const interval=items.get(heroBox).visible && !coarse.matches?15:31;
    if (!last || now-last>=interval) {
      const dt=last?min(.075,(now-last)/1000):0;
      last=now;
      x+=(mouseX-x)*.12;
      y+=(mouseY-y)*.12;
      for (const item of items.values()) {
        if (!item.visible || item.failed) continue;
        try {
          if (item.dirty) prepare(item);
          if (!item.draw) continue;
          item.time+=dt;
          item.draw(item.time,x,y);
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

  for (const box of document.querySelectorAll('.orb,.figure')) {
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const item={box,canvas,time:0,hero:box.matches('.orb'),visible:false,dirty:true};
    items.set(box,item);
    if (item.hero) {
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        fallback(item);
        schedule();
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        item.failed=false;
        item.dirty=true;
        schedule();
      });
    }
    visibility.observe(box);
    resize.observe(box);
  }

  const intro=document.querySelector('.intro');
  intro.addEventListener('pointermove',event=>{
    if (paused || event.pointerType!=='mouse') return;
    const rect=intro.getBoundingClientRect();
    mouseX=2*(event.clientX-rect.left)/rect.width-1;
    mouseY=2*(event.clientY-rect.top)/rect.height-1;
  });
  intro.addEventListener('pointerleave',()=>{mouseX=mouseY=0;});

  function update() {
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

