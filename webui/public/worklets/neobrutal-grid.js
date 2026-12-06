class NeobrutalGridPainter {
  static get inputProperties() {
    return ['--grid-size', '--grid-color'];
  }

  paint(ctx, geom, properties) {
    const size = parseInt(properties.get('--grid-size').toString(), 10) || 28;
    const color = properties.get('--grid-color').toString().trim() || 'rgba(0,0,0,0.08)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let x = 0; x < geom.width; x += size) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, geom.height);
      ctx.stroke();
    }
    for (let y = 0; y < geom.height; y += size) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(geom.width, y);
      ctx.stroke();
    }
  }
}

registerPaint('neobrutalGrid', NeobrutalGridPainter);
