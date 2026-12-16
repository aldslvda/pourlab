import type { QualityLevel, SimulationSnapshot } from '../../core/types';
import { V60_GEOMETRY } from '../../equipment/v60/v60';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'steam' | 'bubble' | 'drip';
}

export interface CanvasOverlayOptions {
  /** Whether pointer is touch (renders finger-offset reticle above finger) */
  isTouch: boolean;
  /** Pointer screen coordinates normalized inside canvas 0..1 */
  pointerCanvasX: number;
  pointerCanvasY: number;
  pointerActive: boolean;
  /** Show subtle live thermal/extraction tint inside the cone bed */
  showBedXray: boolean;
  targetWaterG: number;
  hideScaleWeight?: boolean;
}

/**
 * High-craft 2D Canvas renderer for the V60 pour-over experience:
 * - Side-view atmospheric V60 glass dripper + paper filter + coffee bed + rising/falling slurry + glass server + amber coffee + digital scale base
 * - Integrated top-down interactive Pour Target Ring (so players can aim center / concentric spiral / avoid paper wall bypass accurately on both PC & mobile!)
 * - Animated gooseneck kettle spout + parabolic water stream + CO2 bloom foam bubbles + steam + droplets
 * - Quality levels ('high' | 'medium' | 'low') scale DPR & particle budgets without affecting physics
 */
export class V60CanvasRenderer {
  private particles: Particle[] = [];
  private animTime = 0;

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    snapshot: SimulationSnapshot,
    quality: QualityLevel,
    dt: number,
    opts: CanvasOverlayOptions
  ): void {
    this.animTime += dt;
    ctx.clearRect(0, 0, width, height);

    // Background warm espresso studio vignette
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.35,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    bgGrad.addColorStop(0, '#2a1d16');
    bgGrad.addColorStop(0.55, '#19110d');
    bgGrad.addColorStop(1, '#100a07');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const isCompact = width < 440;
    // Layout geometry
    const centerX = width * 0.5;
    const scaleY = height * 0.88;
    const serverBottomY = scaleY - 12;
    const serverHeight = Math.min(height * 0.25, 130);
    const serverTopY = serverBottomY - serverHeight;
    const coneBottomY = serverTopY + 12;
    const coneHeight = Math.min(height * 0.33, 175);
    const coneTopY = coneBottomY - coneHeight;
    const coneTopHalfW = coneHeight * 0.68;
    const coneBotHalfW = coneTopHalfW * 0.17;

    // 1. Draw digital coffee scale at bottom
    this.drawScale(ctx, centerX, scaleY, Math.min(width * 0.68, 260), snapshot, opts.targetWaterG, opts.hideScaleWeight);

    // 2. Draw glass server & rising amber coffee liquid
    this.drawServer(ctx, centerX, serverTopY, serverBottomY, coneTopHalfW * 0.72, snapshot, opts.targetWaterG);

    // 3. Draw falling coffee stream/droplets from V60 tip to server
    this.drawDrawdownStream(ctx, centerX, coneBottomY, serverBottomY, snapshot, quality, dt);

    // 4. Draw V60 dripper cone, paper filter, coffee bed, slurry, and optional X-ray heatmap
    this.drawV60Cone(
      ctx,
      centerX,
      coneTopY,
      coneBottomY,
      coneTopHalfW,
      coneBotHalfW,
      snapshot,
      quality,
      opts.showBedXray
    );

    // 5. Draw interactive top-down Pour Target Ring (elliptical perspective opening at top of V60)
    const rimRy = Math.max(18, coneTopHalfW * 0.24);
    this.drawPourTargetRim(ctx, centerX, coneTopY, coneTopHalfW, rimRy, snapshot);

    // 6. Draw gooseneck kettle spout & parabolic water stream
    const pourTargetX = centerX + snapshot.pourX * coneTopHalfW * 0.88;
    const pourTargetY = coneTopY + snapshot.pourY * rimRy * 0.88;
    this.drawKettleAndStream(ctx, width, coneTopY, pourTargetX, pourTargetY, snapshot, isCompact);

    // 7. Update & draw steam and bloom bubbles
    this.updateAndDrawParticles(ctx, centerX, coneTopY, coneTopHalfW, snapshot, quality, dt);

    // 8. Touch finger-offset reticle so mobile users can see exact pour spot above their finger
    if (opts.isTouch && opts.pointerActive) {
      this.drawTouchReticle(ctx, pourTargetX, pourTargetY, snapshot.pourRadius > V60_GEOMETRY.bypassRadiusThreshold);
    }
  }

  private drawScale(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    w: number,
    snapshot: SimulationSnapshot,
    targetWaterG: number,
    hideScaleWeight = false
  ): void {
    const h = 26;
    ctx.save();
    // Soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, y + h - 2, w * 0.56, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scale body
    const grad = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y + h);
    grad.addColorStop(0, '#2a2421');
    grad.addColorStop(0.5, '#1b1715');
    grad.addColorStop(1, '#120f0e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,180,140,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Scale LED readout
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    const mins = Math.floor(snapshot.timeSec / 60);
    const secs = Math.floor(snapshot.timeSec % 60);
    const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

    ctx.fillStyle = '#d4b48c';
    ctx.textAlign = 'left';
    ctx.fillText(timeStr, cx - w / 2 + 12, y + h / 2);

    ctx.fillStyle = hideScaleWeight ? '#786554' : '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText(hideScaleWeight ? '•••' : `${snapshot.waterPouredG.toFixed(1)}g / ${targetWaterG}g`, cx + w / 2 - 12, y + h / 2);
    ctx.restore();
  }

  private drawServer(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    botY: number,
    halfW: number,
    snapshot: SimulationSnapshot,
    targetWaterG: number
  ): void {
    ctx.save();
    const neckHalfW = halfW * 0.62;
    const baseHalfW = halfW * 1.12;
    const h = botY - topY;

    // Server glass outline path
    const buildServerPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - neckHalfW, topY);
      ctx.bezierCurveTo(cx - neckHalfW * 1.05, topY + h * 0.35, cx - baseHalfW, topY + h * 0.62, cx - baseHalfW * 0.92, botY - 8);
      ctx.quadraticCurveTo(cx - baseHalfW * 0.9, botY, cx - baseHalfW * 0.72, botY);
      ctx.lineTo(cx + baseHalfW * 0.72, botY);
      ctx.quadraticCurveTo(cx + baseHalfW * 0.9, botY, cx + baseHalfW * 0.92, botY - 8);
      ctx.bezierCurveTo(cx + baseHalfW, topY + h * 0.62, cx + neckHalfW * 1.05, topY + h * 0.35, cx + neckHalfW, topY);
      ctx.closePath();
    };

    // Clip and draw liquid coffee inside server
    ctx.save();
    buildServerPath();
    ctx.clip();

    const fillRatio = Math.min(0.84, snapshot.beverageWeightG / Math.max(150, targetWaterG * 0.95));
    if (fillRatio > 0.005) {
      const liquidY = botY - h * fillRatio;
      // Richness of color depends on TDS%
      const safeTds = Number.isFinite(snapshot.tdsPct) ? snapshot.tdsPct : 0;
      const darkness = Math.max(0, Math.min(1, safeTds / 1.6));
      const liqGrad = ctx.createLinearGradient(cx, liquidY, cx, botY);
      liqGrad.addColorStop(0, `rgba(${Math.round(165 - darkness * 65)}, ${Math.round(78 - darkness * 42)}, ${Math.round(28 - darkness * 18)}, 0.88)`);
      liqGrad.addColorStop(1, `rgba(${Math.round(62 - darkness * 34)}, ${Math.round(26 - darkness * 16)}, ${Math.round(12 - darkness * 8)}, 0.96)`);
      ctx.fillStyle = liqGrad;

      // Subtle ripple surface when dripping
      const ripple = snapshot.drawdownRateGs > 0.2 ? Math.sin(this.animTime * 9) * 1.8 : 0;
      ctx.beginPath();
      ctx.moveTo(cx - baseHalfW * 1.2, liquidY);
      ctx.quadraticCurveTo(cx, liquidY + ripple, cx + baseHalfW * 1.2, liquidY);
      ctx.lineTo(cx + baseHalfW * 1.2, botY + 4);
      ctx.lineTo(cx - baseHalfW * 1.2, botY + 4);
      ctx.closePath();
      ctx.fill();

      // Surface specular highlight
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - baseHalfW * 0.7, liquidY + 1);
      ctx.quadraticCurveTo(cx, liquidY + 1 + ripple, cx + baseHalfW * 0.7, liquidY + 1);
      ctx.stroke();
    }
    ctx.restore();

    // Server glass stroke & glossy reflections
    buildServerPath();
    ctx.strokeStyle = 'rgba(245, 235, 220, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Glass handle on right
    ctx.beginPath();
    ctx.moveTo(cx + neckHalfW * 0.96, topY + h * 0.18);
    ctx.bezierCurveTo(
      cx + baseHalfW * 1.48,
      topY + h * 0.16,
      cx + baseHalfW * 1.48,
      topY + h * 0.78,
      cx + baseHalfW * 0.92,
      topY + h * 0.78
    );
    ctx.strokeStyle = 'rgba(245, 235, 220, 0.24)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Left glass highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - neckHalfW * 0.78, topY + h * 0.2);
    ctx.quadraticCurveTo(cx - baseHalfW * 0.78, topY + h * 0.58, cx - baseHalfW * 0.7, botY - 14);
    ctx.stroke();

    ctx.restore();
  }

  private drawDrawdownStream(
    ctx: CanvasRenderingContext2D,
    cx: number,
    coneBotY: number,
    serverBotY: number,
    snapshot: SimulationSnapshot,
    quality: QualityLevel,
    dt: number
  ): void {
    const rate = snapshot.drawdownRateGs;
    if (rate < 0.08) return;

    ctx.save();
    const targetY = serverBotY - 12;
    if (rate > 1.2) {
      // Continuous thin amber stream
      const streamW = Math.min(3.5, 1 + rate * 0.45);
      const grad = ctx.createLinearGradient(cx, coneBotY, cx, targetY);
      grad.addColorStop(0, 'rgba(180, 92, 32, 0.9)');
      grad.addColorStop(1, 'rgba(120, 53, 15, 0.65)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = streamW;
      ctx.beginPath();
      ctx.moveTo(cx, coneBotY);
      ctx.lineTo(cx + Math.sin(this.animTime * 14) * 0.8, targetY);
      ctx.stroke();
    } else if (quality !== 'low' || Math.random() < 0.5) {
      // Individual droplets
      if (Math.random() < rate * dt * 8) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 2,
          y: coneBotY,
          vx: 0,
          vy: 145 + Math.random() * 45,
          life: 0,
          maxLife: 0.7,
          size: 2.3,
          kind: 'drip',
        });
      }
    }
    ctx.restore();
  }

  private drawV60Cone(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    botY: number,
    topHalfW: number,
    botHalfW: number,
    snapshot: SimulationSnapshot,
    quality: QualityLevel,
    showBedXray: boolean
  ): void {
    const h = botY - topY;
    ctx.save();

    const swirl = snapshot.swirlAnimPhase;
    if (swirl > 0.01) ctx.translate(Math.sin(swirl * Math.PI * 5) * 3.5 * swirl, 0);
    // Cone clip path
    const buildConePath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - topHalfW, topY);
      ctx.lineTo(cx + topHalfW, topY);
      ctx.lineTo(cx + botHalfW, botY);
      ctx.lineTo(cx - botHalfW, botY);
      ctx.closePath();
    };

    // Paper filter slight white-cream backdrop
    buildConePath();
    ctx.fillStyle = 'rgba(245, 236, 222, 0.08)';
    ctx.fill();

    // Clip interior contents (coffee bed + slurry + X-ray cells)
    ctx.save();
    buildConePath();
    ctx.clip();

    const bedFrac = Math.min(0.65, snapshot.bedHeightMm / V60_GEOMETRY.maxHeightMm);
    const slurryFrac = Math.min(0.92, snapshot.slurryHeightMm / V60_GEOMETRY.maxHeightMm);
    const bedTopY = botY - h * bedFrac;
    const slurryTopY = botY - h * Math.max(bedFrac, slurryFrac);

    // Draw slurry water above/around coffee bed
    if (snapshot.waterPouredG > 0.5) {
      const slurryGrad = ctx.createLinearGradient(cx, slurryTopY, cx, botY);
      slurryGrad.addColorStop(0, 'rgba(186, 112, 52, 0.65)');
      slurryGrad.addColorStop(0.5, 'rgba(118, 62, 26, 0.85)');
      slurryGrad.addColorStop(1, 'rgba(66, 32, 14, 0.95)');
      ctx.fillStyle = slurryGrad;
      ctx.fillRect(cx - topHalfW, slurryTopY, topHalfW * 2, botY - slurryTopY);

      // Slurry surface wave + golden crema foam ring
      const wave = Math.sin(this.animTime * 6) * (1.2 + snapshot.agitationLevel * 2.5);
      ctx.fillStyle = 'rgba(232, 180, 118, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, slurryTopY + wave * 0.4, topHalfW * (0.2 + 0.8 * Math.max(bedFrac, slurryFrac)), 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const profile = snapshot.bedProfileMm.length ? snapshot.bedProfileMm : Array<number>(snapshot.gridCols).fill(snapshot.bedHeightMm);
    const n = profile.length;
    const swell = snapshot.phase === 'bloom' && snapshot.waterPouredG > 5 ? 6 * snapshot.co2RemainingPct/100 : 0;
    const halfWidth = (y:number) => botHalfW + (topHalfW-botHalfW)*(botY-y)/h;
    // Shared boundaries interpolate column centers so adjacent cells have no gaps.
    const surface = Array.from({length:n+1},(_,i)=>{
      const x=2*i/n-1;
      const height=(profile[Math.max(0,i-1)]+profile[Math.min(n-1,i)])/2;
      return botY-h*Math.min(0.75,height/V60_GEOMETRY.maxHeightMm)-swell*(1-x*x);
    });
    const vertex=(i:number,d:number):[number,number]=>{
      const y=surface[i]+(botY-surface[i])*d/snapshot.gridRows;
      return [cx+(2*i/n-1)*halfWidth(y),y];
    };
    if(swirl>0.01) {
      ctx.strokeStyle=`rgba(255,216,151,${swirl*0.9})`;
      ctx.lineWidth=2;
      for(let i=0;i<2;i++) {
        const a=swirl*12+i*Math.PI;
        ctx.beginPath();ctx.ellipse(cx,slurryTopY,halfWidth(slurryTopY)*0.85,5,0,a,a+2.3);ctx.stroke();
      }
    }
    if(quality!=='low' && (snapshot.agitationLevel>0.25 || swirl>0.05)) {
      ctx.fillStyle='#59331f';
      for(let i=0;i<(quality==='high'?36:16);i++) {
        const angle=i*7.7+this.animTime*(2+swirl*6);
        const y=slurryTopY+(bedTopY-slurryTopY)*(0.5+0.48*Math.cos(angle*1.3));
        ctx.fillRect(cx+halfWidth(y)*Math.sin(angle)*0.9,y,1.8,1.8);
      }
    }
    for(const side of [-1,1]) {
      const deposit=side<0?snapshot.wallGroundsLeftMm:snapshot.wallGroundsRightMm;
      if(deposit<=0.8) continue;
      const y=surface[side<0?0:n], end=y-h*deposit/V60_GEOMETRY.maxHeightMm;
      ctx.strokeStyle='#59331e';ctx.lineWidth=5;
      ctx.beginPath();ctx.moveTo(cx+side*(halfWidth(y)-2),y+1);
      ctx.lineTo(cx+side*(halfWidth(end)-2),end);ctx.stroke();
    }
    const bed = new Path2D();
    bed.moveTo(...vertex(0,0));
    for(let i=1;i<=n;i++) bed.lineTo(...vertex(i,0));
    bed.lineTo(cx+botHalfW,botY);bed.lineTo(cx-botHalfW,botY);bed.closePath();
    const gradient=ctx.createLinearGradient(cx,Math.min(...surface),cx,botY);
    gradient.addColorStop(0,snapshot.waterPouredG>2?'#854925':'#99603a');
    gradient.addColorStop(1,'#30170c');
    ctx.fillStyle=gradient;ctx.fill(bed);
    ctx.save();ctx.clip(bed);
    if(showBedXray && snapshot.waterPouredG>1) {
      ctx.globalAlpha=0.86;
      for(const {r,d,extraction,moisture} of snapshot.cells) {
        const ey=extraction*100;
        ctx.fillStyle=moisture<0.1?'#29201b':ey<16?'#0284c7':ey<18?'#14b8a6':ey<=22?'#10b981':ey<=24.5?'#f59e0b':'#ef4444';
        ctx.beginPath();ctx.moveTo(...vertex(r,d));ctx.lineTo(...vertex(r+1,d));
        ctx.lineTo(...vertex(r+1,d+1));ctx.lineTo(...vertex(r,d+1));ctx.closePath();ctx.fill();
      }
    } else if(quality!=='low') {
      ctx.fillStyle='rgba(24,12,6,0.45)';
      for(let i=0;i<65;i++) ctx.fillRect(cx+Math.sin(i*19.3)*topHalfW*0.55,Math.min(...surface)+(i*37.7)%(botY-Math.min(...surface)),2,2);
    }
    ctx.restore();
    ctx.strokeStyle='#e1a566';ctx.lineWidth=1.5;ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(...vertex(0,0));
    for(let i=1;i<=n;i++) ctx.lineTo(...vertex(i,0));
    ctx.stroke();

    ctx.restore(); // end cone clip

    // V60 spiral ribs (iconic Hario visual cue)
    ctx.strokeStyle = 'rgba(255, 245, 232, 0.16)';
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      const topX = cx + i * (topHalfW * 0.34);
      const botX = cx + i * (botHalfW * 0.32);
      ctx.beginPath();
      ctx.moveTo(topX, topY + 6);
      ctx.quadraticCurveTo((topX + botX) * 0.5 + 14, (topY + botY) * 0.5, botX, botY - 2);
      ctx.stroke();
    }

    // V60 outer glass rim & base flange
    buildConePath();
    ctx.strokeStyle = 'rgba(245, 232, 212, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Base collar resting on server
    ctx.strokeStyle = 'rgba(212, 180, 140, 0.45)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW * 0.54, botY - 8);
    ctx.lineTo(cx + topHalfW * 0.54, botY - 8);
    ctx.stroke();

    ctx.restore();
  }

  private drawPourTargetRim(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    rx: number,
    ry: number,
    snapshot: SimulationSnapshot
  ): void {
    ctx.save();
    // Top rim ellipse
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(32, 20, 14, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 232, 212, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bypass danger zone ring (outer 22%)
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx * V60_GEOMETRY.bypassRadiusThreshold, ry * V60_GEOMETRY.bypassRadiusThreshold, 0, 0, Math.PI * 2);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle =
      snapshot.isPouring && snapshot.pourRadius > V60_GEOMETRY.bypassRadiusThreshold
        ? 'rgba(248, 113, 113, 0.85)'
        : 'rgba(217, 119, 6, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner sweet-spot spiral guide
    ctx.beginPath();
    ctx.ellipse(cx, topY, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw fading pour trail inside rim
    if (snapshot.pourTrail.length > 1) {
      for (let i = 1; i < snapshot.pourTrail.length; i++) {
        const p0 = snapshot.pourTrail[i - 1];
        const p1 = snapshot.pourTrail[i];
        const alpha = Math.max(0, 1 - p1.age / 2.2) * 0.65;
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx + p0.x * rx * 0.88, topY + p0.y * ry * 0.88);
        ctx.lineTo(cx + p1.x * rx * 0.88, topY + p1.y * ry * 0.88);
        ctx.stroke();
      }
    }

    // Active pour impact ripple
    const tx = cx + snapshot.pourX * rx * 0.88;
    const ty = topY + snapshot.pourY * ry * 0.88;
    if (snapshot.isPouring) {
      const pulse = (this.animTime * 3) % 1;
      ctx.strokeStyle =
        snapshot.pourRadius > V60_GEOMETRY.bypassRadiusThreshold
          ? `rgba(248, 113, 113, ${(1 - pulse) * 0.9})`
          : `rgba(254, 243, 199, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 6 + pulse * 16, (6 + pulse * 16) * (ry / rx), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Subtle aim crosshair when hovering
      ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.beginPath();
      ctx.arc(tx, ty, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawKettleAndStream(
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    coneTopY: number,
    targetX: number,
    targetY: number,
    snapshot: SimulationSnapshot,
    isCompact: boolean
  ): void {
    ctx.save();
    // Gooseneck spout tip hovers smoothly above and to the right of pour target
    const tilt = snapshot.isPouring ? Math.min(1, snapshot.pourRateGs / 9) : 0;
    const spoutX = targetX + (isCompact ? 34 : 46);
    const spoutY = Math.max(24, coneTopY - (isCompact ? 54 : 68) + tilt * 10);

    // Draw matte black gooseneck spout & kettle silhouette
    ctx.strokeStyle = '#332924';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(spoutX, spoutY);
    ctx.bezierCurveTo(spoutX + 18, spoutY + 8, spoutX + 26, spoutY + 46, spoutX + 58, spoutY + 34);
    ctx.lineTo(Math.min(canvasW + 40, spoutX + 95), spoutY + 12);
    ctx.stroke();

    // Metallic copper rim highlight on gooseneck
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spoutX, spoutY - 2);
    ctx.bezierCurveTo(spoutX + 16, spoutY + 4, spoutX + 26, spoutY + 40, spoutX + 54, spoutY + 30);
    ctx.stroke();

    // Parabolic hot water stream when pouring
    if (snapshot.isPouring && snapshot.pourRateGs > 0.1) {
      const streamW = Math.max(1.8, Math.min(5.5, snapshot.pourRateGs * 0.45));
      const grad = ctx.createLinearGradient(spoutX, spoutY, targetX, targetY);
      grad.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
      grad.addColorStop(0.5, 'rgba(219, 234, 254, 0.78)');
      grad.addColorStop(1, 'rgba(253, 230, 138, 0.85)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = streamW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spoutX - 2, spoutY + 2);
      ctx.quadraticCurveTo(targetX + 4, spoutY + 12, targetX, targetY);
      ctx.stroke();

      // Inner bright core
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = Math.max(1, streamW * 0.35);
      ctx.beginPath();
      ctx.moveTo(spoutX - 2, spoutY + 2);
      ctx.quadraticCurveTo(targetX + 4, spoutY + 12, targetX, targetY);
      ctx.stroke();
    }

    ctx.restore();
  }

  private updateAndDrawParticles(
    ctx: CanvasRenderingContext2D,
    cx: number,
    coneTopY: number,
    coneTopHalfW: number,
    snapshot: SimulationSnapshot,
    quality: QualityLevel,
    dt: number
  ): void {
    const maxParticles = quality === 'high' ? 42 : quality === 'medium' ? 20 : 8;

    // Spawn rising warm steam when water is hot
    if (snapshot.waterPouredG > 5 && snapshot.bedAvgTempC > 65 && this.particles.length < maxParticles) {
      const spawnChance = quality === 'high' ? 0.32 : quality === 'medium' ? 0.16 : 0.06;
      if (Math.random() < spawnChance) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * coneTopHalfW * 1.1,
          y: coneTopY - 4,
          vx: (Math.random() - 0.5) * 8,
          vy: -18 - Math.random() * 18,
          life: 0,
          maxLife: 1.4 + Math.random() * 1.0,
          size: 8 + Math.random() * 12,
          kind: 'steam',
        });
      }
    }

    // Spawn bloom CO2 bubbles
    if (snapshot.phase === 'bloom' && snapshot.waterPouredG > 8 && snapshot.co2RemainingPct > 20 && this.particles.length < maxParticles) {
      if (Math.random() < 0.25) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * coneTopHalfW * 0.9,
          y: coneTopY + (Math.random() - 0.5) * 14,
          vx: 0,
          vy: -4,
          life: 0,
          maxLife: 0.75,
          size: 2 + Math.random() * 2.5,
          kind: 'bubble',
        });
      }
    }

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
      const t = p.life / p.maxLife;

      if (p.kind === 'steam') {
        const alpha = Math.sin(t * Math.PI) * 0.12;
        ctx.fillStyle = `rgba(248, 239, 226, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + t * 0.9), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bubble') {
        const alpha = (1 - t) * 0.65;
        ctx.strokeStyle = `rgba(251, 211, 141, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + t * 0.7), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'drip') {
        ctx.fillStyle = 'rgba(180, 92, 32, 0.85)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawTouchReticle(ctx: CanvasRenderingContext2D, x: number, y: number, isBypass: boolean): void {
    ctx.save();
    ctx.strokeStyle = isBypass ? '#f87171' : '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isBypass ? 'rgba(248,113,113,0.9)' : 'rgba(251,191,36,0.9)';
    ctx.font = '600 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBypass ? '贴壁旁路!' : '落水点', x, y - 16);
    ctx.restore();
  }
}
