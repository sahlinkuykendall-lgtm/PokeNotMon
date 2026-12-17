export function drawBadge(canvas, sheet) {
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/512,canvas.height/512);
  const sky=ctx.createLinearGradient(0,0,330,520);
  sky.addColorStop(0,'#265180'); sky.addColorStop(1,'#101938');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,512,512);
  ctx.strokeStyle='#ffc357';ctx.lineWidth=12;
  ctx.beginPath();ctx.arc(256,256,185,0,Math.PI*2);ctx.stroke();
  ctx.drawImage(sheet,0,0,152,144,56,77,400,379);
  for(const [x,y,size] of [[146,105,44],[379,93,26],[419,318,32]]) {
    ctx.fillStyle='#fff0a3';
    ctx.beginPath();
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4, r=i%2?size*.32:size;
      ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
    }
    ctx.closePath();ctx.fill();
  }
}
