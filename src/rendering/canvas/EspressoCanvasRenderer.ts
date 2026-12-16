import type { EspressoSnapshot } from '../../core/espresso-engine/espressoEngine';
import type { QualityLevel } from '../../core/types';

interface SprayParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface EspressoRenderOpts {
  showPuckXray: boolean;
  targetYieldG: number;
  isDraggingLever: boolean;
  pullLabel?: string;
  minimalGauge?: boolean;
  hideScaleWeight?: boolean;
}

/**
 * Canvas 2D renderer for a Flair 58 / La Pavoni style manual direct-lever espresso press:
 * - Matte-black & copper frame + walnut lever arm pivoting dynamically with pressure (0-11 Bar)
 * - Live analog pressure gauge with pre-infusion (amber), 8-9.5 Bar sweet spot (emerald), & overpressure (red)
 * - 58mm brew cylinder + descending piston + naked/bottomless portafilter with tiger-striping cone or channeling sprays
 * - Toggleable Puck X-Ray overlay + espresso glass cup with rising Crema layer + digital scale
 */
export class EspressoCanvasRenderer {
  private particles: SprayParticle[] = [];
  private animTime = 0;

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    snapshot: EspressoSnapshot,
    quality: QualityLevel,
    dt: number,
    opts: EspressoRenderOpts
  ): void {
    this.animTime += dt;
    ctx.clearRect(0, 0, width, height);

    // Rich dark espresso bar vignette
    const bgGrad = ctx.createRadialGradient(
      width * 0.48,
      height * 0.38,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    bgGrad.addColorStop(0, '#2a1d17');
    bgGrad.addColorStop(0.58, '#17100c');
    bgGrad.addColorStop(1, '#0e0907');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const compact = width < 440 || height < 390;
    const cx = width * (compact ? 0.48 : 0.44);
    const scaleY = compact ? height - 34 : height * 0.83;
    const cupBotY = scaleY - (compact ? 8 : 10);
    const cupH = compact ? Math.min(height * 0.22, 58) : Math.min(height * 0.21, 96);
    const cupTopY = cupBotY - cupH;

    const pfY = cupTopY - (compact ? 28 : 52);
    const pfHalfW = compact ? Math.min(width * 0.125, 44) : Math.min(width * 0.145, 56);
    const cylH = compact ? Math.max(54, Math.min(height * 0.23, 66)) : Math.min(height * 0.22, 100);
    const cylTopY = pfY - cylH;

    // 1. Draw Lever Machine Stand Frame (rear upright column & base)
    this.drawMachineFrame(ctx, cx, cylTopY, pfY, scaleY, pfHalfW, compact);

    // 2. Draw Pivoting Lever Arm & Walnut Handle (right side)
    this.drawLeverArm(ctx, cx, cylTopY, pfHalfW, width, snapshot, opts.isDraggingLever, compact, opts.pullLabel);

    // 3. Draw Digital Scale at bottom
    this.drawScale(ctx, cx, scaleY, Math.min(width * 0.58, 220), snapshot, opts.targetYieldG, opts.hideScaleWeight);

    // 4. Draw Espresso Glass Cup + Espresso Body + Golden Crema
    this.drawEspressoCup(ctx, cx, cupTopY, cupBotY, pfHalfW * 0.78, snapshot, opts.targetYieldG);

    // 5. Draw Extraction Stream (tiger-striping mouse-tail cone + channeling sprays)
    this.drawEspressoStream(ctx, cx, pfY + 14, cupBotY - 8, pfHalfW * 0.72, snapshot, quality, dt);

    // 6. Draw 58mm Brew Cylinder, Piston & Naked Portafilter (plus optional Puck X-Ray)
    this.drawBrewHeadAndPortafilter(ctx, cx, cylTopY, pfY, pfHalfW, snapshot, opts.targetYieldG, opts.showPuckXray);

    // 7. Draw Analog Pressure Gauge (0 - 12 Bar) mounted upper-left
    const gaugeR = compact ? 30 : 44;
    const gaugeX = Math.max(gaugeR + 10, cx - pfHalfW - (compact ? 42 : 68));
    const gaugeY = Math.max(gaugeR + 10, cylTopY + cylH * 0.28);
    this.drawPressureGauge(ctx, gaugeX, gaugeY, gaugeR, snapshot, opts.minimalGauge);

    // 8. Draw spray/steam particles
    this.updateAndDrawParticles(ctx, dt);
  }

  private drawMachineFrame(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cylTopY: number,
    pfY: number,
    scaleY: number,
    pfHalfW: number,
    compact: boolean
  ): void {
    ctx.save();
    const postX = cx - pfHalfW - (compact ? 20 : 34);
    const pivotOffset = compact ? 20 : 28;
    // Heavy matte-black steel base plate under scale
    ctx.fillStyle = '#1d1714';
    ctx.strokeStyle = 'rgba(212,180,140,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(postX - 14, scaleY + 16, (cx - postX) * 2 + 24, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Curved rear support stanchion
    ctx.strokeStyle = '#2d241f';
    ctx.lineWidth = compact ? 10 : 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(postX, scaleY + 18);
    ctx.lineTo(postX, cylTopY - (compact ? 8 : 12));
    ctx.quadraticCurveTo(postX, cylTopY - pivotOffset, cx, cylTopY - pivotOffset);
    ctx.stroke();

    // Subtle metallic edge highlight
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(postX + 4, scaleY + 12);
    ctx.lineTo(postX + 4, cylTopY - (compact ? 8 : 12));
    ctx.stroke();

    // Group head collar supporting the portafilter
    ctx.fillStyle = '#261e1a';
    ctx.fillRect(postX, pfY - 12, cx - postX + pfHalfW + 8, 12);
    ctx.restore();
  }

  private drawLeverArm(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cylTopY: number,
    pfHalfW: number,
    canvasW: number,
    snapshot: EspressoSnapshot,
    isDragging: boolean,
    compact: boolean,
    pullLabel?: string
  ): void {
    ctx.save();
    const pivotX = cx;
    const pivotOffset = compact ? 20 : 28;
    const pivotY = cylTopY - pivotOffset;
    const barFrac = Math.max(0, Math.min(1, snapshot.actualPressureBar / 11));
    const armLen = Math.min(canvasW - pivotX - (compact ? 24 : 44), compact ? 88 : 165);
    // Reserve clearance for the pulsing halo on short canvases.
    const maxRise = Math.max(12, pivotY - 24);
    const minAngleRad = -Math.asin(Math.min(0.95, maxRise / Math.max(40, armLen)));
    const startRad = Math.max((compact ? -20 : -36) * (Math.PI / 180), minAngleRad);
    const endRad = (compact ? 30 : 32) * (Math.PI / 180);
    const angle = startRad + barFrac * (endRad - startRad);
    const endX = pivotX + Math.cos(angle) * armLen;
    const endY = pivotY + Math.sin(angle) * armLen;

    // Subtle guide arc showing pull-down motion
    ctx.strokeStyle = isDragging ? 'rgba(251, 191, 36, 0.35)' : 'rgba(212, 180, 140, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, armLen * 0.88, startRad, endRad);
    ctx.stroke();
    ctx.setLineDash([]);

    // Plunger linkage rod connecting lever to piston
    const linkX = pivotX + Math.cos(angle) * (pfHalfW * 0.35);
    const linkY = pivotY + Math.sin(angle) * (pfHalfW * 0.35);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(linkX, linkY);
    ctx.lineTo(cx, cylTopY + 14 + barFrac * 16);
    ctx.stroke();

    // Steel lever shaft
    ctx.strokeStyle = '#473c35';
    ctx.lineWidth = compact ? 7 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivotX - 10, pivotY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Copper pivot bolt
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#120d0a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Walnut ergonomic grip handle at lever end
    const gripStartX = pivotX + Math.cos(angle) * (armLen * 0.64);
    const gripStartY = pivotY + Math.sin(angle) * (armLen * 0.64);
    ctx.strokeStyle = isDragging ? '#b45309' : '#78350f';
    ctx.lineWidth = compact ? 13 : 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gripStartX, gripStartY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Specular walnut highlight
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gripStartX, gripStartY - 2);
    ctx.lineTo(endX, endY - 2);
    ctx.stroke();

    // Interactive pull halo when idle or dragging
    if (snapshot.phase === 'idle' || isDragging) {
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 4.5);
      ctx.strokeStyle = isDragging
        ? 'rgba(251, 191, 36, 0.9)'
        : `rgba(251, 191, 36, ${(0.35 + pulse * 0.4).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(endX, endY, 13 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      if (snapshot.phase === 'idle') {
        ctx.fillStyle = '#fde68a';
        ctx.font = '600 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`↓ ${pullLabel || '下拉压杆'}`, endX, endY + 24);
      }
    }

    ctx.restore();
  }

  private drawBrewHeadAndPortafilter(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cylTopY: number,
    pfY: number,
    pfHalfW: number,
    snapshot: EspressoSnapshot,
    targetYieldG: number,
    showPuckXray: boolean
  ): void {
    ctx.save();
    const cylH = pfY - cylTopY;
    const cylW = pfHalfW * 1.48;

    // 58mm Brew Cylinder outer wall
    const cylGrad = ctx.createLinearGradient(cx - cylW / 2, cylTopY, cx + cylW / 2, cylTopY);
    cylGrad.addColorStop(0, '#3a2f29');
    cylGrad.addColorStop(0.35, '#261e1a');
    cylGrad.addColorStop(0.7, '#1b1512');
    cylGrad.addColorStop(1, '#332822');
    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.roundRect(cx - cylW / 2, cylTopY, cylW, cylH, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,180,140,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hot water chamber + descending piston inside cylinder
    const pistonProgress = Math.min(0.75, snapshot.yieldG / Math.max(30, targetYieldG * 1.25));
    const pistonY = cylTopY + 12 + pistonProgress * (cylH * 0.45);
    const puckTopY = pfY - 22;

    // Hot pressurized water glow between piston and puck
    const pressureGlow = Math.min(1, snapshot.actualPressureBar / 9);
    ctx.fillStyle = `rgba(217, 119, 6, ${(0.12 + pressureGlow * 0.25).toFixed(2)})`;
    ctx.fillRect(cx - cylW / 2 + 5, pistonY + 6, cylW - 10, Math.max(4, puckTopY - pistonY - 6));

    // Brass piston head
    ctx.fillStyle = '#c08c54';
    ctx.fillRect(cx - cylW / 2 + 4, pistonY, cylW - 8, 7);

    // 58mm Coffee Puck inside basket
    const puckW = pfHalfW * 1.38;
    const puckH = 26;
    if (showPuckXray && snapshot.cells.length > 0) {
      const rows = snapshot.gridRows;
      const cols = snapshot.gridCols;
      for (const cell of snapshot.cells) {
        const y0 = puckTopY + (cell.d / rows) * puckH;
        const hCell = puckH / rows;
        const r0 = (cell.r / cols) * (puckW / 2);
        const wCell = (puckW / 2) / cols;

        let color = '#4a2b17';
        if (cell.channeling > 0.32) {
          color = '#ef4444'; // Red channeling crack!
        } else if (cell.saturation < 0.2) {
          color = '#523c30';
        } else {
          const ey = cell.extraction * 100;
          if (ey < 15) color = '#0284c7';
          else if (ey <= 22) color = '#10b981';
          else color = '#f59e0b';
        }
        ctx.fillStyle = color;
        ctx.fillRect(cx + r0, y0, wCell + 0.5, hCell + 0.5);
        ctx.fillRect(cx - r0 - wCell, y0, wCell + 0.5, hCell + 0.5);
      }
    } else {
      // Dark rich espresso puck getting darker as saturated
      const sat = snapshot.puckSaturationPct / 100;
      ctx.fillStyle = sat > 0.2 ? '#361c0e' : '#5e371f';
      ctx.fillRect(cx - puckW / 2, puckTopY, puckW, puckH);
    }

    // Bottomless (Naked) Portafilter ring & wooden handle pointing left
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - pfHalfW, pfY - 4, pfHalfW * 2, 18, 6);
    ctx.stroke();

    // Basket stainless steel perforated bottom rim
    ctx.fillStyle = '#57534e';
    ctx.fillRect(cx - puckW / 2, pfY + 9, puckW, 4);

    // Portafilter handle stub extending left
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - pfHalfW - 4, pfY + 5);
    ctx.lineTo(cx - pfHalfW - 36, pfY + 10);
    ctx.stroke();

    ctx.restore();
  }

  private drawEspressoStream(
    ctx: CanvasRenderingContext2D,
    cx: number,
    startY: number,
    endY: number,
    basketHalfW: number,
    snapshot: EspressoSnapshot,
    quality: QualityLevel,
    dt: number
  ): void {
    const flow = snapshot.flowRateGs;
    if (flow < 0.04) return;

    ctx.save();
    const chan = snapshot.channelingPct / 100;

    // Classic bottomless "mouse-tail" honey cone at center
    const topW = Math.min(basketHalfW * 0.85, 6 + flow * 9);
    const midW = Math.max(2, Math.min(7, 1.8 + flow * 2.2));
    const sway = Math.sin(this.animTime * 11) * (0.8 + chan * 5.5);

    const grad = ctx.createLinearGradient(cx, startY, cx, endY);
    // Early shot -> dark syrupy tiger-striping; late shot -> blonding lighter amber
    const blonding = Math.min(1, snapshot.yieldG / 45);
    grad.addColorStop(0, blonding > 0.7 ? '#d97706' : '#5c280e');
    grad.addColorStop(0.45, blonding > 0.7 ? '#f59e0b' : '#b45309');
    grad.addColorStop(1, '#78350f');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.5, startY);
    ctx.quadraticCurveTo(cx - midW, startY + 18, cx - midW * 0.5 + sway, endY);
    ctx.lineTo(cx + midW * 0.5 + sway, endY);
    ctx.quadraticCurveTo(cx + midW, startY + 18, cx + topW * 0.5, startY);
    ctx.closePath();
    ctx.fill();

    // Golden tiger-stripe highlight lines inside stream
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 1, startY + 2);
    ctx.lineTo(cx + sway, endY);
    ctx.stroke();

    // Channeling wild spurts / micro-sprays!
    if (chan > 0.22 && quality !== 'low' && Math.random() < chan * dt * 28) {
      const side = Math.random() > 0.5 ? 1 : -1;
      this.particles.push({
        x: cx + side * (basketHalfW * (0.4 + Math.random() * 0.45)),
        y: startY + 2,
        vx: side * (35 + Math.random() * 65),
        vy: 60 + Math.random() * 80,
        life: 0,
        maxLife: 0.45,
        size: 1.8,
        color: '#d97706',
      });
    }

    ctx.restore();
  }

  private drawEspressoCup(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    botY: number,
    halfW: number,
    snapshot: EspressoSnapshot,
    targetYieldG: number
  ): void {
    ctx.save();
    const h = botY - topY;
    const topHalf = halfW * 1.05;
    const botHalf = halfW * 0.74;

    const buildCup = () => {
      ctx.beginPath();
      ctx.moveTo(cx - topHalf, topY);
      ctx.lineTo(cx - botHalf, botY - 8);
      ctx.quadraticCurveTo(cx - botHalf, botY, cx - botHalf + 8, botY);
      ctx.lineTo(cx + botHalf - 8, botY);
      ctx.quadraticCurveTo(cx + botHalf, botY, cx + botHalf, botY - 8);
      ctx.lineTo(cx + topHalf, topY);
      ctx.closePath();
    };

    // Clip and fill dark espresso + thick golden crema
    ctx.save();
    buildCup();
    ctx.clip();

    const fillRatio = Math.min(0.86, snapshot.yieldG / Math.max(32, targetYieldG * 1.15));
    if (fillRatio > 0.01) {
      const liqTopY = botY - h * fillRatio;
      const cremaPx = Math.min(h * fillRatio * 0.42, snapshot.cremaMm * 2.4);

      // Dark espresso body
      const bodyGrad = ctx.createLinearGradient(cx, liqTopY + cremaPx, cx, botY);
      bodyGrad.addColorStop(0, '#451a03');
      bodyGrad.addColorStop(1, '#1c0a02');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(cx - topHalf - 4, liqTopY + cremaPx, topHalf * 2 + 8, botY - liqTopY);

      // Thick hazelnut golden Crema cap
      if (cremaPx > 1) {
        const cremaGrad = ctx.createLinearGradient(cx, liqTopY, cx, liqTopY + cremaPx);
        cremaGrad.addColorStop(0, '#eab308');
        cremaGrad.addColorStop(0.55, '#c2782e');
        cremaGrad.addColorStop(1, '#7c3a14');
        ctx.fillStyle = cremaGrad;
        ctx.fillRect(cx - topHalf - 4, liqTopY, topHalf * 2 + 8, cremaPx + 1);
      }
    }
    ctx.restore();

    // Double-walled glass cup outline
    buildCup();
    ctx.strokeStyle = 'rgba(245, 232, 212, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cup glass reflection
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - topHalf * 0.78, topY + 10);
    ctx.lineTo(cx - botHalf * 0.72, botY - 12);
    ctx.stroke();

    ctx.restore();
  }

  private drawPressureGauge(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    r: number,
    snapshot: EspressoSnapshot,
    minimalGauge = false
  ): void {
    ctx.save();
    // Gauge dial face
    ctx.fillStyle = '#140f0c';
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 180, 140, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const startA = Math.PI * 0.78;
    const sweepA = Math.PI * 1.44;
    const angleForBar = (b: number) => startA + (Math.max(0, Math.min(12, b)) / 12) * sweepA;

    // Color zone arcs: Pre-infusion (1.5-3.5 amber), Ideal (7.5-9.5 emerald), Danger (10-12 red)
    const drawArc = (b0: number, b1: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gx, gy, r - 6, angleForBar(b0), angleForBar(b1));
      ctx.stroke();
    };
    drawArc(0, 12, 'rgba(212,180,140,0.12)');
    if (!minimalGauge) {
      drawArc(1.5, 3.5, 'rgba(251, 191, 36, 0.65)');
      drawArc(7.5, 9.5, 'rgba(52, 211, 153, 0.85)');
      drawArc(9.8, 12, 'rgba(248, 113, 113, 0.85)');
    }

    // Major ticks (0, 3, 6, 9, 12)
    ctx.fillStyle = '#a89078';
    ctx.font = `600 ${r < 38 ? 8 : 9}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const tick of [0, 3, 6, 9, 12]) {
      const a = angleForBar(tick);
      const tx = gx + Math.cos(a) * (r - 14);
      const ty = gy + Math.sin(a) * (r - 14);
      ctx.fillText(String(tick), tx, ty);
    }

    // Sweeping needle
    const na = angleForBar(snapshot.actualPressureBar);
    ctx.strokeStyle = !minimalGauge && snapshot.actualPressureBar > 9.8 ? '#f87171' : '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(na) * (r - 10), gy + Math.sin(na) * (r - 10));
    ctx.stroke();

    // Center hub
    ctx.fillStyle = '#d4b48c';
    ctx.beginPath();
    ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Digital readout at bottom of dial
    ctx.fillStyle = '#faf6f0';
    ctx.font = `700 ${r < 38 ? 9.5 : 11}px monospace`;
    if (!minimalGauge) ctx.fillText(`${snapshot.actualPressureBar.toFixed(1)}`, gx, gy + r * (r < 38 ? 0.42 : 0.46));
    ctx.fillStyle = '#a89078';
    ctx.font = `600 ${r < 38 ? 7 : 8}px sans-serif`;
    ctx.fillText('BAR', gx, gy + r * (r < 38 ? 0.78 : 0.76));
    ctx.restore();
  }

  private drawScale(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    w: number,
    snapshot: EspressoSnapshot,
    targetYieldG: number,
    hideScaleWeight = false
  ): void {
    const h = 24;
    ctx.save();
    const grad = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y + h);
    grad.addColorStop(0, '#2a2421');
    grad.addColorStop(1, '#120f0e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,180,140,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d4b48c';
    ctx.textAlign = 'left';
    ctx.fillText(`${snapshot.timeSec.toFixed(1)}s`, cx - w / 2 + 10, y + h / 2);

    ctx.fillStyle = hideScaleWeight ? '#786554' : '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText(hideScaleWeight ? '•••' : `${snapshot.yieldG.toFixed(1)}g / ${targetYieldG}g`, cx + w / 2 - 10, y + h / 2);
    ctx.restore();
  }

  private updateAndDrawParticles(ctx: CanvasRenderingContext2D, dt: number): void {
    ctx.save();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      const alpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
