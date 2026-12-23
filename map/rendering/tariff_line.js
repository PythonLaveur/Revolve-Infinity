const rgba = (color) => color;

/** Draws a two-color, striped boundary gate in arena coordinates. */
export function drawTariffLine(context, start, end, visual = {}, { invalid = false, time = performance.now() } = {}) {
  if (!start || !end) return;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;

  const tangentX = dx / length;
  const tangentY = dy / length;
  const normalX = -tangentY;
  const normalY = tangentX;
  const gateWidth = visual.gateWidth || 18;
  const stripeSpacing = visual.stripeSpacing || 22;
  const lineWidth = visual.lineWidth || 5;
  const startColor = invalid ? '#ff667b' : (visual.startColor || '#65e9ff');
  const endColor = invalid ? '#ff667b' : (visual.endColor || '#ff655b');
  const stroke = invalid ? '#ffd5da' : (visual.stroke || '#fff2bd');
  const pulse = 0.88 + 0.12 * Math.sin(time / 180);
  const c = context;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Soft colored field behind the precise boundary.
  c.globalAlpha = invalid ? 0.36 : 0.24 * pulse;
  c.lineWidth = gateWidth * 1.8;
  c.strokeStyle = visual.glow || '#ffc34f';
  c.shadowColor = visual.glow || '#ffc34f';
  c.shadowBlur = visual.glowBlur || 18;
  c.beginPath();
  c.moveTo(start.x, start.y);
  c.lineTo(end.x, end.y);
  c.stroke();

  // Dark translucent body gives the colored rails contrast over the arena art.
  c.shadowBlur = 0;
  c.globalAlpha = invalid ? 0.8 : 0.72;
  c.lineWidth = gateWidth;
  c.strokeStyle = '#101823';
  c.beginPath();
  c.moveTo(start.x, start.y);
  c.lineTo(end.x, end.y);
  c.stroke();

  const gradient = c.createLinearGradient(start.x, start.y, end.x, end.y);
  gradient.addColorStop(0, rgba(startColor));
  gradient.addColorStop(1, rgba(endColor));
  c.globalAlpha = invalid ? 0.95 : 0.88;
  c.lineWidth = Math.max(2, gateWidth * 0.48);
  c.strokeStyle = gradient;
  c.beginPath();
  c.moveTo(start.x, start.y);
  c.lineTo(end.x, end.y);
  c.stroke();

  // Repeated luminous customs bars make the line read as a traversable gate.
  c.globalAlpha = invalid ? 0.95 : 0.9 * pulse;
  c.lineWidth = lineWidth;
  c.strokeStyle = stroke;
  const phase = (time / 90) % stripeSpacing;
  for (let distance = phase; distance <= length; distance += stripeSpacing) {
    const x = start.x + tangentX * distance;
    const y = start.y + tangentY * distance;
    c.beginPath();
    c.moveTo(x - normalX * gateWidth * 0.43, y - normalY * gateWidth * 0.43);
    c.lineTo(x + normalX * gateWidth * 0.43, y + normalY * gateWidth * 0.43);
    c.stroke();
  }

  for (const [point, color] of [[start, startColor], [end, endColor]]) {
    c.globalAlpha = 0.96;
    c.fillStyle = '#111a24';
    c.strokeStyle = color;
    c.lineWidth = lineWidth;
    c.shadowColor = color;
    c.shadowBlur = visual.glowBlur || 18;
    c.beginPath();
    c.arc(point.x, point.y, gateWidth * 0.72, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = stroke;
    c.beginPath();
    c.arc(point.x, point.y, Math.max(2, gateWidth * 0.2), 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
