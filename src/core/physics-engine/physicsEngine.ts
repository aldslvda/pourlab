import type { BeanProfile, BedCell, BrewConfig, PourInput } from '../types';
import { V60_GEOMETRY, heightMmForVolume } from '../../equipment/v60/v60';

export interface PhysicsState {
  waterPouredG: number;
  slurryWaterG: number;
  retainedWaterG: number;
  beverageWeightG: number;
  bypassWaterG: number;
  dissolvedSolidsG: number;
  drawdownRateGs: number;
  slurryHeightMm: number;
  bedHeightMm: number;
  bedAvgTempC: number;
  co2RemainingPct: number;
  agitationLevel: number;
  agitationAccum: number;
  agitationSamples: number;
  finesClogging: number;
  bedProfileMm: number[];
  suspendedGrounds: number[];
  wallGroundsLeftMm: number;
  wallGroundsRightMm: number;
  swirlCount: number;
  swirlCooldownSec: number;
  swirlTimerSec: number;
  cells: BedCell[];
  gridRows: number;
  gridCols: number;
}

export function createInitialPhysicsState(config: BrewConfig, bean: BeanProfile): PhysicsState {
  const rows = V60_GEOMETRY.gridRows;
  const cols = V60_GEOMETRY.gridCols;
  const cells: BedCell[] = [];

  for (let d = 0; d < rows; d++) {
    for (let r = 0; r < cols; r++) {
      cells.push({
        r,
        d,
        moisture: 0,
        tempC: V60_GEOMETRY.ambientTempC,
        extraction: 0,
        co2: bean.co2Factor,
        flow: 0,
      });
    }
  }

  // Approximate dry bed volume: 1g grounds ~ 2.1 ml loose volume
  const bedHeightMm = heightMmForVolume(config.doseG * 2.1);

  return {
    waterPouredG: 0,
    slurryWaterG: 0,
    retainedWaterG: 0,
    beverageWeightG: 0,
    bypassWaterG: 0,
    dissolvedSolidsG: 0,
    drawdownRateGs: 0,
    slurryHeightMm: 0,
    bedHeightMm,
    bedAvgTempC: V60_GEOMETRY.ambientTempC,
    co2RemainingPct: Math.round(bean.co2Factor * 100),
    agitationLevel: 0,
    agitationAccum: 0,
    agitationSamples: 0,
    finesClogging: 0,
    bedProfileMm: Array(cols).fill(bedHeightMm),
    suspendedGrounds: Array(cols).fill(0),
    wallGroundsLeftMm: 0, wallGroundsRightMm: 0,
    swirlCount: 0, swirlCooldownSec: 0, swirlTimerSec: 0,
    cells,
    gridRows: rows,
    gridCols: cols,
  };
}

const columnNormX = (col: number, cols: number) => 2 * (col + 0.5) / cols - 1;
const sum = (values: number[]) => values.reduce((a,b) => a+b, 0);

export function computeBedFlatness(s: PhysicsState) {
  const rms = Math.sqrt(sum(s.bedProfileMm.map(h => (h / Math.max(1,s.bedHeightMm) - 1) ** 2)) / s.gridCols);
  return Math.round(Math.max(20, 100 - rms * 175 - (s.wallGroundsLeftMm + s.wallGroundsRightMm) * 1.1));
}

function level(s: PhysicsState, strength: number, returned = 0) {
  const mean = sum(s.bedProfileMm) / s.gridCols;
  s.bedProfileMm = s.bedProfileMm.map(h => h + (mean-h)*strength + returned/s.gridCols);
}

export function triggerSwirl(s: PhysicsState, config: BrewConfig): boolean {
  if (s.slurryWaterG <= 8 || s.swirlCooldownSec > 0) return false;
  s.swirlCount++;
  s.swirlCooldownSec = 1.6;
  s.swirlTimerSec = 1.1;
  level(s, 0.58, 0.75 * (s.wallGroundsLeftMm + s.wallGroundsRightMm));
  s.wallGroundsLeftMm *= 0.25;
  s.wallGroundsRightMm *= 0.25;
  const fines = Math.max(0.5,700/config.grindMicrons);
  s.finesClogging = Math.min(0.55, s.finesClogging + fines * (s.swirlCount <= 2 ? 0.018 : 0.07));
  return true;
}

// All reservoirs use equivalent column height, including suspended and wall deposits.
function moveGrounds(s: PhysicsState, x: number, flow: number, dt: number) {
  s.swirlCooldownSec = Math.max(0,s.swirlCooldownSec-dt);
  s.swirlTimerSec = Math.max(0,s.swirlTimerSec-dt);
  if (s.swirlTimerSec > 0) level(s,0.45*dt);
  const h=s.bedProfileMm, n=h.length, base=s.bedHeightMm;
  const min=base*0.28, max=base*1.65;
  const delta = new Array<number>(n).fill(0);
  if (flow > 0) {
    const cushion = 1 - 0.38*Math.min(1,Math.max(0,(s.slurryHeightMm-base)/38));
    const power = Math.pow(flow/5.5,1.8)*cushion;
    for(let i=0;i<n;i++) {
      const dx=columnNormX(i,n)-x;
      const lifted=Math.min(Math.max(0,h[i]-min),Math.exp(-18*dx*dx)*power*2.6*dt);
      delta[i]-=lifted;
      s.suspendedGrounds[i]+=0.1*lifted;
      if(i>0) delta[i-1]+=0.45*lifted;
      else s.wallGroundsLeftMm+=0.45*lifted;
      if(i<n-1) delta[i+1]+=0.45*lifted;
      else s.wallGroundsRightMm+=0.45*lifted;
    }
    const splash=s.slurryHeightMm>base*1.15 ? 0.45*Math.max(0,s.agitationLevel-0.5)*dt : 0;
    // Overflow and gentle edge washes return to the adjacent column.
    for(const side of [-1,1]) {
      const i=side<0?0:n-1;
      const key=side<0?'wallGroundsLeftMm':'wallGroundsRightMm';
      const spray=splash*(1+side*x)/2;
      const wash=side*x>0.6 && flow<=7 ? 3.5*dt : 0;
      const deposit=Math.min(22,Math.max(0,s[key]+spray-wash));
      delta[i]+=s[key]-deposit;
      s[key]=deposit;
    }
  }
  for(let i=0;i<n;i++) {
    const settle=flow<=7 ? s.suspendedGrounds[i]*Math.min(1,1.4*dt) : 0;
    s.suspendedGrounds[i]-=settle;
    h[i]+=delta[i]+settle;
  }
  // Simultaneous transfers avoid a preferred left-to-right direction.
  delta.fill(0);
  for(let i=1;i<n;i++) {
    const slope=h[i-1]-h[i];
    if(Math.abs(slope)>base*0.14) {
      const slip=slope*0.42*dt;
      delta[i-1]-=slip;
      delta[i]+=slip;
    }
  }
  const total=base*n-s.wallGroundsLeftMm-s.wallGroundsRightMm-sum(s.suspendedGrounds);
  for(let i=0;i<n;i++) h[i]=Math.max(min,Math.min(max,h[i]+delta[i]));
  // Redistribute only clipping error; never manufacture a second copy of wall grounds.
  const error=total-sum(h);
  if(Math.abs(error)>1e-9) {
    const room=h.map(v=>error>0?max-v:v-min);
    const available=sum(room);
    if(available>0) for(let i=0;i<n;i++) h[i]+=room[i]*Math.max(-1,Math.min(1,error/available));
  }
}

/**
 * Deterministic fixed-timestep physics & extraction update (dt in seconds, typically 0.05s).
 * Independent of rendering quality or frame rate.
 */
export function stepPhysics(
  state: PhysicsState,
  config: BrewConfig,
  bean: BeanProfile,
  input: PourInput,
  dt: number
): void {
  const { gridRows: rows, gridCols: cols, cells } = state;
  const maxRetentionG = config.doseG * V60_GEOMETRY.retentionRatio;

  // 1. Handle incoming water pour
  const pourRadius = Math.min(1, Math.hypot(input.x, input.y));
  const actualPourGs = input.isPouring ? Math.max(0, input.flowRateGs) : 0;
  const addedWaterG = actualPourGs * dt;

  let bypassAddedG = 0;
  let slurryAddedG = addedWaterG;

  if (addedWaterG > 0) {
    state.waterPouredG += addedWaterG;

    // If pouring close to the filter paper wall, a fraction bypasses the coffee bed
    if (pourRadius > V60_GEOMETRY.bypassRadiusThreshold) {
      const edgeFraction = (pourRadius - V60_GEOMETRY.bypassRadiusThreshold) / (1 - V60_GEOMETRY.bypassRadiusThreshold);
      const bypassRatio = Math.min(0.65, 0.15 + edgeFraction * 0.5);
      bypassAddedG = addedWaterG * bypassRatio;
      slurryAddedG = addedWaterG - bypassAddedG;
      state.bypassWaterG += bypassAddedG;
      state.beverageWeightG += bypassAddedG;
    }

    // First saturate dry grounds up to retention capacity
    const remainingRetentionNeed = Math.max(0, maxRetentionG - state.retainedWaterG);
    const absorbedG = Math.min(slurryAddedG * 0.72, remainingRetentionNeed);
    state.retainedWaterG += absorbedG;
    state.slurryWaterG += slurryAddedG - absorbedG;
  }

  // Agitation dynamics (flow impact + circular pointer motion)
  const targetAgitation = input.isPouring
    ? Math.min(1, (actualPourGs / 10) * 0.65 + input.agitationSpeed * 0.45)
    : 0;
  state.agitationLevel += (targetAgitation - state.agitationLevel) * Math.min(1, dt * 4.5);

  if (state.waterPouredG > 5) {
    state.agitationAccum += state.agitationLevel * dt;
    state.agitationSamples += dt;
  }

  // Excessive agitation + fine grind gradually migrates fines to the filter tip
  if (state.agitationLevel > 0.55) {
    const fineFactor = Math.max(0.5, 700 / config.grindMicrons);
    state.finesClogging = Math.min(0.55, state.finesClogging + (state.agitationLevel - 0.55) * 0.015 * fineFactor * dt);
  }

  // 2. Compute slurry height from grounds volume + retained/free water
  const totalOccupiedMl = config.doseG * 1.45 + state.retainedWaterG * 0.45 + state.slurryWaterG;
  state.slurryHeightMm = state.waterPouredG > 0 ? heightMmForVolume(totalOccupiedMl) : 0;

  const pourX = Number.isFinite(input.x) ? Math.max(-1,Math.min(1,input.x)) : 0;
  moveGrounds(state,pourX,actualPourGs,dt);
  const factors = state.bedProfileMm.map(h => Math.max(0.45, Math.min(2.35,
    Math.pow(Math.max(1,state.bedHeightMm)/Math.max(1,h),1.15))));
  const meanFactor = sum(factors)/cols;
  const moisture = cells.map(c => c.moisture);

  // 3. Drawdown rate (Darcy's law inspired hydraulic model)
  const headRatio = Math.max(0, (state.slurryHeightMm - state.bedHeightMm * 0.25) / V60_GEOMETRY.maxHeightMm);
  const grindPerm = Math.pow(config.grindMicrons / 700, 1.82);
  const avgTempFactor = 0.72 + ((state.bedAvgTempC - 25) / 70) * 0.38; // Hot water has lower viscosity
  const avgCo2 = state.co2RemainingPct / 100;
  const co2Resistance = 1 + avgCo2 * 0.45; // Fresh CO2 slows initial drawdown
  const clogResistance = 1 + state.finesClogging * 1.4;
  const doseResistance = Math.pow(config.doseG / 15, 0.55);

  let drawdownGs = 0;
  if (state.slurryWaterG > 0.15) {
    // Tuned so 15g @ 700um, 92C, 240g finishes around 2:20 - 2:35
    const baseMaxFlow = 5.4;
    drawdownGs =
      (baseMaxFlow * Math.pow(Math.max(0.05, headRatio), 0.78) * grindPerm * avgTempFactor) /
      (V60_GEOMETRY.filterResistance * co2Resistance * clogResistance * doseResistance);
    drawdownGs = Math.min(drawdownGs, state.slurryWaterG / Math.max(dt, 0.05));
  }

  const drainedG = Math.min(state.slurryWaterG, drawdownGs * dt);
  state.slurryWaterG = Math.max(0, state.slurryWaterG - drainedG);
  state.beverageWeightG += drainedG;
  state.drawdownRateGs = drawdownGs + (bypassAddedG > 0 ? bypassAddedG / dt : 0);

  // 4. Cellular bed update (moisture, temperature, CO2 degassing, local extraction)

  const grindSurfaceFactor = Math.pow(700 / config.grindMicrons, 1.12);
  const cellMassG = config.doseG / cells.length;

  let tempSum = 0;
  let co2Sum = 0;
  let totalSolidsExtractedStepG = 0;

  // Ambient heat loss rate (real V60 slurry loses ~3-5°C over 2.5 minutes)
  const thermalMass = Math.max(35, state.slurryWaterG + state.retainedWaterG + config.doseG * 0.8);
  const coolingRate = (0.045 / (thermalMass / 80)) * dt;

  for (let d = 0; d < rows; d++) {
    for (let r = 0; r < cols; r++) {
      const idx = d * cols + r;
      const cell = cells[idx];

      const normX = columnNormX(r,cols);
      const lateralDist = Math.abs(normX-pourX);
      const pourProximity = input.isPouring ? Math.exp(-lateralDist * lateralDist * 14) : 0;
      const depthAttenuation = Math.exp(-d * 0.28);

      // Moisture propagation: top receives pour directly + capillary spread from slurry
      const slurrySubmerged = state.slurryHeightMm >= state.bedProfileMm[r] * (1 - (d+0.5)/rows);
      if (input.isPouring && addedWaterG > 0) {
        const directWet = pourProximity * depthAttenuation * (actualPourGs / 4.5) * 1.6 * dt;
        cell.moisture = Math.min(1, cell.moisture + directWet);
      }
      if (slurrySubmerged && state.slurryWaterG > 2) {
        cell.moisture = Math.min(1, cell.moisture + 0.85 * dt);
      }
      // Capillary diffusion from cell above or lateral neighbors
      if (d > 0) {
        const above = cells[(d - 1) * cols + r];
        if (above.moisture > cell.moisture) {
          cell.moisture = Math.min(1, cell.moisture + (above.moisture - cell.moisture) * 1.4 * dt);
        }
      }
      const left = r>0 ? moisture[idx-1] : 0;
      const right = r<cols-1 ? moisture[idx+1] : 0;
      cell.moisture = Math.min(1,cell.moisture + 0.7*dt*(Math.max(0,left-cell.moisture)+Math.max(0,right-cell.moisture)));

      const exposed = !slurrySubmerged && state.slurryWaterG>1 && !input.isPouring;
      const basePercolation = state.slurryWaterG>0.5
        ? (drawdownGs/3.5) * factors[r]/meanFactor * cell.moisture * (exposed ? 0.25 : 1) : 0;
      const pourFlowBoost = pourProximity * depthAttenuation * (actualPourGs / 6);
      cell.flow = Math.min(1, basePercolation * 0.6 + pourFlowBoost * 0.65);

      // Temperature dynamics: hot water heats cell quickly when wetted/submerged, slow ambient cooling
      if (cell.moisture > 0.05) {
        const heatTransfer =
          (input.isPouring ? (0.85 + pourProximity * 2.8) * (actualPourGs / 4.5) : 0.45) * dt;
        const effectiveWaterTemp = config.waterTempC - 1.5 - d * 0.25; // Slurry drop cooling
        if (state.slurryWaterG > 0.5 || input.isPouring || cell.tempC < 75) {
          cell.tempC += (effectiveWaterTemp - cell.tempC) * Math.min(1, heatTransfer);
        }
        // Wall & surface heat loss
        const wallCooling = 1 + Math.abs(normX) * 0.45 + (d === 0 ? 0.25 : 0);
        cell.tempC -= (cell.tempC - V60_GEOMETRY.ambientTempC) * coolingRate * wallCooling;
        cell.tempC = Math.max(V60_GEOMETRY.ambientTempC, Math.min(config.waterTempC, cell.tempC));
      }

      // CO2 degassing: happens once wetted, faster at higher temperature
      if (cell.moisture > 0.25 && cell.co2 > 0) {
        const degasRate = 0.075 * (cell.tempC / 85) * (1 + state.agitationLevel * 0.6) * dt;
        cell.co2 = Math.max(0, cell.co2 - degasRate);
      }

      // Extraction kinetics (Noyes-Whitney style)
      if (cell.moisture > 0.2 && (state.slurryWaterG > 0.2 || state.retainedWaterG > 2)) {
        const normTemp = Math.max(0.1, (cell.tempC - 55) / 36);
        const tempRate = Math.max(0.3, Math.pow(normTemp, 1.25));
        const co2Inhibition = 1 - cell.co2 * 0.42;
        const flowBoost = 0.55 + cell.flow * 0.85 + state.agitationLevel * 0.35;
        const remainingSoluble = Math.max(0, bean.maxExtractable - cell.extraction);

        // Calibrated so 15g @ 650-700um, 92-93C, 240g in ~140-155s yields ~19.5 - 21.0% EY & ~1.30% TDS
        const k = 0.01655 * bean.solubility * grindSurfaceFactor * tempRate * co2Inhibition * flowBoost;
        const deltaExtraction = Math.min(remainingSoluble, remainingSoluble * k * dt);

        if (Number.isFinite(deltaExtraction) && deltaExtraction > 0) {
          cell.extraction += deltaExtraction;
          totalSolidsExtractedStepG += deltaExtraction * cellMassG;
        }
      }

      tempSum += cell.tempC;
      co2Sum += cell.co2;
    }
  }

  state.dissolvedSolidsG += totalSolidsExtractedStepG;
  state.bedAvgTempC = tempSum / cells.length;
  state.co2RemainingPct = Math.round((co2Sum / cells.length) * 100);
}
