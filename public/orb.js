// Layer curved filaments inside a softly lit sphere. Input follows mic / speaker RMS.
export function drawOrb(canvas, state) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  let w, h, scale, last = 0, amount = 0, t = 0;
  const resize = () => {
    scale = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * scale; canvas.height = h * scale;
    last = 0;
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  function glow(x, y, radius, colors) {
    const grd = ctx.createRadialGradient(x, y, 0, x, y, radius);
    colors.forEach((c, i) => grd.addColorStop(i / (colors.length - 1), c));
    ctx.fillStyle = grd;
    ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
  }
  function paint(now) {
    requestAnimationFrame(paint);
    if (last && now - last < (reduced.matches ? 450 : 33)) return;
    const { mode, level } = state();
    const speed = mode === 'busy' ? 1.8 : mode === 'idle' ? 0.5 : 0.95;
    if (!reduced.matches) t += Math.min(0.08, (now - last) / 1000) * (speed + amount);
    last = now;
    amount += (Math.min(1, level * 10) - amount) * .25;
    const radius = Math.max(1, Math.min(w * .31, h * .30, 172)) * (1 + amount * .09);
    ctx.setTransform(scale,0,0,scale,w*scale/2,h*scale/2);
    ctx.clearRect(-w/2,-h/2,w,h);
    ctx.save();
    ctx.scale(radius, radius);
    ctx.globalAlpha = mode === 'muted' ? .45 : 1;
    glow(0, 0, 1.79, ['#373dff91','#5551ff4d','#3040f012','#1b1a7300']);
    // The ring follows the actual input or playback level.
    const count = 100;
    ctx.save();
    ctx.lineWidth = .008;
    for (let i=0;i<count;i++) {
      const wave=.5+.5*Math.sin(t*4+i*.34)*Math.cos(t*3-i*.13);
      const tall=amount*wave*.115;
      ctx.strokeStyle='rgba(158,175,255,'+(.13+wave*.16+amount*.32)+')';
      ctx.beginPath();
      ctx.moveTo(0,1.105);ctx.lineTo(0,1.12+tall+(i%5===0?.035:0));
      ctx.stroke();
      ctx.rotate(tau/count);
    }
    ctx.restore();
    ctx.rotate(-.25);
    ctx.beginPath();
    ctx.arc(0,0,1,0,tau);
    ctx.fillStyle = '#181849';
    ctx.fill();
    ctx.clip();
    glow(.6,.5,1.65,['#6445f8','#4433c0','#261e8c00']);
    glow(-.64,-.5,1.25,['#329fed','#274fdd','#332ece00']);
    glow(-.1,.12,.94,['#2737af','#202f9fa1','#13105c00']);
    ctx.globalCompositeOperation = 'lighter';
    for (let layer = 0; layer < 3; layer++) {
      ctx.save();
      ctx.rotate([-.12,.59,-.66][layer] + .23 * Math.sin(t*.72+layer));
      const gradient = ctx.createLinearGradient(-1,0,1,0);
      const colors = [
        ['#17f9ff','#30d5fb','#444eff','#9571ff'],
        ['#5050ff','#7097ff','#7333fe','#ff6eee'],
        ['#127aff','#33dfff','#4387ff','#955cff']
      ][layer];
      colors.forEach((c,i) => gradient.addColorStop(i/3,c));
      ctx.strokeStyle = gradient;
      for (let j = 0; j <= 60; j++) {
        const u = (j - 30) / 30;
        const phase = layer*2 + t + u * 1.4;
        const high = Math.sin(phase*.86);
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const a = -Math.PI/2 + i * Math.PI/100;
          const x = Math.sin(a);
          const wave = (.38+amount*.12) * Math.sin(x*3.9+phase) + .11 * Math.sin(6*x-t*.63+layer);
          const taper = .42 + .22 * Math.cos(x*3.2+high+layer);
          const y = Math.cos(a) * (wave + u*taper + (layer-1)*.14);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineWidth = .0044;
        ctx.globalAlpha = (.12 + Math.pow(Math.abs(u), 5)*.45) * (mode === 'muted' ? .4 : 1);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .8;
    glow(0,0,1,['#13063400','#080e5500','#0e0d5d00','#4541f026','#a8dfff9c']);
    ctx.restore();
    ctx.save();
    ctx.scale(radius, radius);
    for (let i=0; i<160; i++) {
      const r=1.1+1.12*((i*41)%157)/157, a=(i*31.73)+t*.045*(1+(i%4));
      ctx.fillStyle='rgba(153,184,255,'+(.13+.19*(1+Math.cos(i+t)))*(2.27-r)+')';
      ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,.002+.005*((i%7)/6),0,tau);ctx.fill();
    }
    ctx.restore();
  }
  requestAnimationFrame(paint);
}
