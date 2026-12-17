export const presets = ['Low', 'Medium', 'High', 'Ultra'];
export const qualityIndex = (name: string) => Math.max(0, presets.indexOf(name));

// Limit total fragment work as well as DPR on tall phones and tablets.
export function pixelRatio(w: number, h: number, dpr: number, level: number, scale = 1) {
  const budget = [580000, 1200000, 2150000, 3500000][level]!;
  const limit = [1, 1.65, 2.25, 3][level]!;
  return Math.min(dpr, limit, Math.sqrt(budget / Math.max(1, w * h))) * scale;
}

// React to sustained pressure, not the first frame after compiling shaders.
// Recovery takes longer to avoid oscillating around a GPU's limit.
export class FrameBudget {
  scale = 1;
  private elapsed = 0;
  private count = 0;
  private fast = 0;
  sample(dt: number) {
    if (dt <= 0 || dt > 0.5) return false;
    this.elapsed += dt;
    this.count++;
    if (this.elapsed < 2) return false;
    const mean = this.elapsed / this.count;
    this.count = this.elapsed = 0;
    const previous = this.scale;
    this.fast = mean < 0.021 ? this.fast + 1 : 0;
    if (mean > 0.035) this.scale = Math.max(0.64, this.scale - 0.12);
    else if (this.fast >= 3) {
      this.scale = Math.min(1, this.scale + 0.06);
      this.fast = 0;
    }
    return this.scale !== previous;
  }
}
