/* canaireview — interactive figures
 *
 * Top row (cohort trends): L1 distance + Correlation, both line charts
 * over model release date. Two lineages (Opus, GPT). Hover shows model
 * name, release date, and value. The dropdown can highlight one point.
 *
 * Bottom row (per-model detail): Score histogram + per-paper scatter.
 * Both react to the dropdown. Default selection is "all-model average".
 */

// ============================================================
// Data
// ============================================================

// Trend data. l1 = L1 distributional distance to pooled human reference.
// corr = Pearson r between AI score and a single randomly chosen human
// reviewer (one paper contributes both (ai, h1) and (ai, h2) rows).
// corr_lo / corr_hi = 95% paper-clustered bootstrap CI. For the thirteen
// models in the paper they are the paper's intervals (2,000 draws,
// claude_code/website_ci_from_paper_20261128.py); for the website-only
// models (Opus 5.5 and the Gemini models) 1,000 draws, seed 20260906.
// Every row was rebuilt on 2026-11-27 by
// claude_code/rebuild_website_20261127.py. The point estimates equal
// code/analysis/compute_ai_vs_single_human_raw.py's on the raw
// 2-reviewer sample (no pure-fit comment classifier
// applied — consistent with the website's "no written comment" claim).
// n ranges from 1,863 to 1,940 papers depending on the model.
// Release dates verified via vendor announcements (Nov 2025 - Nov 2026).
// pred_top, pred_mid = |β_H|/|β_AI| in the top-tail and middle score
// regions, computed from each model's Poisson PML citation regression.
// Top values > 1 (humans dominate top tail). Middle values < 1 (AI
// dominates middle). Plotting both on a log scale makes the symmetry
// visible: as AI improves, top decreases toward 1 from above and
// middle decreases away from 1 below.
// pred_top / pred_mid / pred_bot are |β_AI| / |β_H| — the AI score's
// Poisson coefficient over the human score's, in that region. Higher
// = AI predicts citations better than humans (above 1 = AI dominant;
// below 1 = humans dominant).
// L1 values match the paper's Table 2 (computed against the full
// cleaned_master_*.dta human reference, N=4,573 paper-reviewer scores).
const TREND_DATA = {
  opus: [
    { key: "opus-4.5", name: "Opus 4.5", date: "2025-11-24", l1: 0.837, corr: 0.186, corr_lo: 0.152, corr_hi: 0.222, pred_top: 0.366, pred_mid: 1.642, pred_bot: 0.648 },
    { key: "opus-4.6", name: "Opus 4.6", date: "2026-02-05", l1: 0.667, corr: 0.207, corr_lo: 0.173, corr_hi: 0.242, pred_top: 0.250, pred_mid: 3.925, pred_bot: 0.599 },
    { key: "opus-4.7", name: "Opus 4.7", date: "2026-04-16", l1: 0.433, corr: 0.255, corr_lo: 0.224, corr_hi: 0.287, pred_top: 0.760, pred_mid: 9.906, pred_bot: 0.374 },
    { key: "opus-4.8", name: "Opus 4.8", date: "2026-05-28", l1: 0.463, corr: 0.231, corr_lo: 0.199, corr_hi: 0.264, pred_top: 0.551, pred_mid: 15.197, pred_bot: 0.401 },
    { key: "fable-5",  name: "Fable 5",  date: "2026-06-09", l1: 0.327, corr: 0.291, corr_lo: 0.259, corr_hi: 0.324, pred_top: 0.388, pred_mid: 24.123, pred_bot: 1.043 },
    { key: "fable-5.1",  name: "Fable 5.1",  date: "2026-09-01", l1: 0.531, corr: 0.268, corr_lo: 0.237, corr_hi: 0.299, pred_top: 0.844, pred_mid: 12.347, pred_bot: 0.935 },
    { key: "opus-5.5",  name: "Opus 5.5",  date: "2026-09-22", l1: 0.572, corr: 0.257, corr_lo: 0.224, corr_hi: 0.288, pred_top: 0.425, pred_mid: 8.280, pred_bot: 0.896 },
    { key: "fable-5.2",  name: "Fable 5.2",  date: "2026-11-09", l1: 0.471, corr: 0.290, corr_lo: 0.259, corr_hi: 0.322, pred_top: 0.658, pred_mid: 4.965, pred_bot: 0.787 },
  ],
  gpt: [
    { key: "gpt-5.1",  name: "GPT-5.1",  date: "2025-11-12", l1: 0.938, corr: 0.111, corr_lo: 0.074, corr_hi: 0.147, pred_top: 0.151, pred_mid: 1.442, pred_bot: 0.612 },
    { key: "gpt-5.4",  name: "GPT-5.4",  date: "2026-03-05", l1: 0.753, corr: 0.165, corr_lo: 0.131, corr_hi: 0.200, pred_top: 0.028, pred_mid: 1.431, pred_bot: 1.147 },
    { key: "gpt-5.5",  name: "GPT-5.5",  date: "2026-04-23", l1: 0.467, corr: 0.175, corr_lo: 0.141, corr_hi: 0.211, pred_top: 0.155, pred_mid: 10.246, pred_bot: 0.562 },
    { key: "gpt-5.6-sol",  name: "GPT-5.6 Sol",  date: "2026-07-09", l1: 0.498, corr: 0.174, corr_lo: 0.140, corr_hi: 0.206, pred_top: 0.248, pred_mid: 14.059, pred_bot: 0.415 },
    { key: "gpt-6-astra",  name: "GPT-6 Astra",  date: "2026-09-03", l1: 0.915, corr: 0.174, corr_lo: 0.141, corr_hi: 0.207, pred_top: 0.476, pred_mid: 31.806, pred_bot: 0.719 },
    { key: "gpt-6.2-astra",  name: "GPT-6.2 Astra",  date: "2026-11-17", l1: 0.320, corr: 0.201, corr_lo: 0.167, corr_hi: 0.235, pred_top: 0.414, pred_mid: 15.049, pred_bot: 0.907 },
  ],
  gemini: [
    { key: "gemini-4-argon",  name: "Gemini 4 Argon",  date: "2026-10-13", l1: 0.251, corr: 0.264, corr_lo: 0.230, corr_hi: 0.298, pred_top: 0.279, pred_mid: 21.879, pred_bot: 0.463 },
    { key: "gemini-4-carbon",  name: "Gemini 4 Carbon",  date: "2026-11-10", l1: 0.443, corr: 0.248, corr_lo: 0.215, corr_hi: 0.281, pred_top: 0.336, pred_mid: 1688.042, pred_bot: 0.701 },
  ],
};

// Active score region for Fig 6 (predictive-edge chart). Declared up
// here so the chart's legend.generateLabels callback can reference it.
// Middle is the default because it shows the cleanest "AI improving"
// signal (large rise above parity), while top and bottom regions are
// noisier or counter-trending.
let currentPredRegion = "mid";

// Field name in TREND_DATA for a region's pre-computed ratio.
function predMetric(region) {
  return region === "top" ? "pred_top"
       : region === "mid" ? "pred_mid"
       : "pred_bot";
}

// Build the data array for one vendor's line in one region. Same x's
// across all regions (the model release dates don't change), only the
// y-values move — which is what makes the region-switch animation
// look like the lines sliding vertically.
// The ratio axis of Figure 6 ends at PRED_AXIS_MAX. A ratio above it comes
// from a human coefficient that is almost exactly zero (Gemini 4 Carbon in
// the middle region: 1,688), so the point is drawn just below the top edge
// (PRED_DRAW_MAX) and the tooltip reports the estimate itself (`est`).
const PRED_AXIS_MAX = 50;
const PRED_DRAW_MAX = 44;
function predDataFor(vendor, region) {
  const metric = predMetric(region);
  return TREND_DATA[vendor].map((m) => ({ x: m.date, y: Math.min(m[metric], PRED_DRAW_MAX), est: m[metric] }));
}

// Human-to-human Pearson r reference line for the correlation chart.
// 0.189 = correlation between two random human reviewers on the same
// paper (n = 2,029 papers with two raw reviews; 95% paper-clustered
// bootstrap CI [0.145, 0.231]). See
// code/analysis/compute_human_inter_reviewer_correlation_raw.py.
const H2H_R    = 0.189;
const H2H_R_LO = 0.145;
const H2H_R_HI = 0.231;

// Theoretical maximum for r(AI, single human) under the variance-
// components model: an oracle AI that perfectly recovers true paper
// quality would correlate with a randomly chosen single human at exactly
// sqrt(H2H_R), because each human's score is paper signal + reviewer-
// specific noise and only the paper part is predictable.
const R_THEORETICAL_MAX = Math.sqrt(H2H_R);

// Visual styling for the human-to-human reference and its CI band.
// RGB / alpha kept as separate constants so the toggle-animation helper
// can interpolate alpha without re-parsing the rgba string.
const H2H_BAND_RGB   = "120, 120, 120";
const H2H_BAND_ALPHA = 0.14;
const H2H_BAND_FILL  = `rgba(${H2H_BAND_RGB}, ${H2H_BAND_ALPHA})`;
const H2H_LINE_COLOR = "#666";

// Legend-toggle animation duration. Matches the chart's default 600ms
// transition (set in buildLineChart options) so the custom band fade
// finishes at the same moment as Chart.js's built-in line fade.
const TOGGLE_ANIM_MS = 600;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Per-model histograms and 5x5 heatmaps. The human_hist row is the
// pooled human reference distribution from cleaned_master_*.dta
// (N=4,573 paper-reviewer scores across 2,591 papers), matching the
// paper's Table 2.
const FIG_DATA = {
  human_hist: [11.4586, 25.3444, 31.0956, 24.2510, 7.8504],
  models: {
    "all":  { hist: [0.45, 22.25, 53.91, 22.16, 1.23],
                    heatmap: [
                      [0.21, 4.38, 5.83, 1.24, 0.05],
                      [0.18, 7.76, 13.49, 4.0, 0.13],
                      [0.08, 5.78, 18.05, 7.19, 0.28],
                      [0.05, 3.56, 12.97, 7.04, 0.34],
                      [0.0, 0.75, 3.35, 2.81, 0.49],
                    ] },
    "fable-5":   { hist: [4.69, 39.79, 33.0, 20.62, 1.89],
                    heatmap: [
                      [1.39, 6.69, 2.35, 1.19, 0.05],
                      [1.58, 12.76, 7.72, 3.31, 0.21],
                      [0.8, 11.98, 11.6, 6.61, 0.39],
                      [0.7, 7.1, 8.91, 6.61, 0.65],
                      [0.18, 1.7, 2.17, 2.69, 0.67],
                    ] },
    "fable-5.1":  { hist: [0.9, 14.63, 39.42, 42.5, 2.55],
                    heatmap: [
                      [0.34, 2.97, 5.47, 2.86, 0.08],
                      [0.31, 5.54, 11.04, 8.33, 0.34],
                      [0.21, 3.64, 12.4, 14.57, 0.57],
                      [0.15, 2.17, 8.02, 12.69, 0.93],
                      [0.03, 0.49, 2.11, 3.95, 0.83],
                    ] },
    "opus-5.5":  { hist: [1.11, 10.15, 32.68, 51.25, 4.81],
                    heatmap: [
                      [0.44, 2.14, 4.9, 4.07, 0.15],
                      [0.44, 3.74, 9.67, 11.06, 0.64],
                      [0.15, 2.42, 10.11, 17.46, 1.24],
                      [0.15, 1.57, 6.27, 14.6, 1.37],
                      [0.0, 0.34, 1.6, 4.28, 1.19],
                    ] },
    "fable-5.2":  { hist: [1.64, 16.61, 35.43, 43.49, 2.84],
                    heatmap: [
                      [0.57, 3.61, 4.59, 2.84, 0.1],
                      [0.62, 5.6, 10.65, 8.38, 0.31],
                      [0.28, 4.36, 10.96, 15.14, 0.64],
                      [0.23, 2.45, 6.73, 13.46, 1.08],
                      [0.0, 0.54, 2.09, 3.87, 0.9],
                    ] },
    "opus-4.8":  { hist: [0.21, 20.26, 47.98, 30.52, 1.03],
                    heatmap: [
                      [0.1, 3.75, 5.81, 1.96, 0.05],
                      [0.1, 7.05, 12.25, 5.99, 0.13],
                      [0.05, 5.22, 15.3, 10.67, 0.16],
                      [0.0, 3.39, 11.11, 9.17, 0.31],
                      [0.0, 0.85, 2.76, 3.31, 0.49],
                    ] },
    "opus-4.7":  { hist: [0.25, 21.43, 52.74, 23.86, 1.73],
                    heatmap: [
                      [0.1, 4.23, 6.01, 1.24, 0.13],
                      [0.15, 7.15, 13.89, 3.95, 0.39],
                      [0.05, 5.65, 17.17, 8.21, 0.31],
                      [0.0, 2.97, 12.62, 7.8, 0.59],
                      [0.0, 0.8, 3.33, 2.92, 0.34],
                    ] },
    "opus-4.6":  { hist: [1.03, 49.53, 40.24, 8.92, 0.29],
                    heatmap: [
                      [0.28, 7.22, 3.82, 0.34, 0.05],
                      [0.34, 14.54, 9.33, 1.26, 0.08],
                      [0.36, 14.78, 13.41, 2.78, 0.05],
                      [0.18, 9.13, 11.55, 3.09, 0.0],
                      [0.03, 2.6, 3.2, 1.44, 0.13],
                    ] },
    "opus-4.5":  { hist: [0.0, 67.22, 30.65, 2.06, 0.08],
                    heatmap: [
                      [0.0, 9.31, 2.32, 0.05, 0.03],
                      [0.0, 18.81, 6.53, 0.21, 0.03],
                      [0.0, 20.9, 9.8, 0.64, 0.0],
                      [0.0, 14.11, 9.29, 0.57, 0.0],
                      [0.0, 3.59, 3.07, 0.75, 0.0],
                    ] },
    "gpt-5.5":   { hist: [3.13, 47.35, 32.46, 16.45, 0.62],
                    heatmap: [
                      [0.83, 6.76, 2.79, 1.32, 0.03],
                      [1.08, 13.71, 7.54, 3.1, 0.1],
                      [0.96, 14.17, 11.07, 5.03, 0.15],
                      [0.54, 9.63, 8.93, 4.75, 0.13],
                      [0.15, 2.71, 2.14, 2.22, 0.15],
                    ] },
    "gpt-5.4":   { hist: [0.08, 59.56, 34.53, 5.67, 0.16],
                    heatmap: [
                      [0.03, 8.25, 3.17, 0.26, 0.0],
                      [0.03, 16.5, 7.84, 1.19, 0.0],
                      [0.05, 18.59, 11.29, 1.44, 0.0],
                      [0.0, 12.27, 10.11, 1.57, 0.0],
                      [0.0, 3.33, 2.81, 1.21, 0.05],
                    ] },
    "gpt-5.1":   { hist: [1.08, 72.25, 25.04, 1.59, 0.04],
                    heatmap: [
                      [0.16, 9.29, 2.23, 0.05, 0.03],
                      [0.43, 19.25, 5.85, 0.27, 0.0],
                      [0.27, 22.5, 8.06, 0.4, 0.03],
                      [0.32, 15.82, 7.22, 0.4, 0.0],
                      [0.11, 4.56, 2.2, 0.54, 0.0],
                    ] },
    "gpt-5.6-sol":  { hist: [0.91, 14.07, 31.48, 48.77, 4.77],
                    heatmap: [
                      [0.26, 2.66, 3.97, 4.39, 0.44],
                      [0.41, 4.54, 8.67, 10.99, 0.95],
                      [0.23, 3.82, 9.7, 16.23, 1.37],
                      [0.1, 2.58, 6.94, 13.13, 1.21],
                      [0.03, 0.49, 1.83, 4.18, 0.88],
                    ] },
    "gpt-6-astra":  { hist: [0.0, 2.71, 23.76, 70.0, 3.53],
                    heatmap: [
                      [0.0, 0.72, 3.64, 7.14, 0.21],
                      [0.0, 1.19, 7.07, 16.71, 0.59],
                      [0.0, 0.64, 7.25, 22.59, 0.9],
                      [0.0, 0.39, 4.46, 17.92, 1.19],
                      [0.0, 0.1, 0.95, 5.62, 0.72],
                    ] },
    "gpt-6.2-astra":  { hist: [1.27, 25.44, 44.72, 26.51, 2.06],
                    heatmap: [
                      [0.46, 4.41, 4.56, 2.14, 0.13],
                      [0.44, 8.28, 11.14, 5.39, 0.31],
                      [0.23, 7.25, 15.06, 8.33, 0.52],
                      [0.28, 4.54, 10.83, 7.79, 0.52],
                      [0.08, 0.95, 3.12, 2.66, 0.59],
                    ] },
    "gemini-4-argon":  { hist: [13.73, 33.58, 23.22, 26.3, 3.16],
                    heatmap: [
                      [3.25, 4.82, 1.6, 1.88, 0.15],
                      [4.59, 10.29, 5.29, 5.0, 0.39],
                      [3.07, 10.44, 8.25, 8.87, 0.75],
                      [2.24, 6.45, 6.16, 8.07, 1.03],
                      [0.46, 1.62, 1.7, 2.73, 0.88],
                    ] },
    "gemini-4-carbon":  { hist: [4.81, 21.5, 21.75, 46.38, 5.55],
                    heatmap: [
                      [1.24, 3.84, 2.71, 3.66, 0.23],
                      [1.78, 6.99, 5.7, 10.29, 0.77],
                      [1.16, 5.88, 7.22, 15.51, 1.63],
                      [0.62, 3.79, 4.93, 12.98, 1.65],
                      [0.05, 1.01, 0.95, 4.15, 1.24],
                    ] },
  },
  // for histogram x-axis: scores 1..5
  scores: [1, 2, 3, 4, 5],
};

const MODEL_LABELS = {
  "all":      "All-model average",
  "fable-5.2": "Anthropic Fable 5.2",
  "opus-5.5": "Anthropic Opus 5.5",
  "fable-5.1": "Anthropic Fable 5.1",
  "fable-5":  "Anthropic Fable 5",
  "opus-4.8": "Anthropic Opus 4.8",
  "opus-4.7": "Anthropic Opus 4.7",
  "opus-4.6": "Anthropic Opus 4.6",
  "opus-4.5": "Anthropic Opus 4.5",
  "gpt-6.2-astra": "OpenAI GPT-6.2 Astra",
  "gpt-6-astra": "OpenAI GPT-6 Astra",
  "gpt-5.6-sol": "OpenAI GPT-5.6 Sol",
  "gpt-5.5":  "OpenAI GPT-5.5",
  "gpt-5.4":  "OpenAI GPT-5.4",
  "gpt-5.1":  "OpenAI GPT-5.1",
  "gemini-4-carbon": "Google Gemini 4 Carbon",
  "gemini-4-argon": "Google Gemini 4 Argon",
};

// Release + run dates surfaced in the static-snapshot eyebrow when a
// specific model is locked. Single source of truth — update here when
// a new frontier release is added or an existing model is re-run.
const MODEL_RELEASE_DATES = {
  "fable-5.2": "2026-11-09",
  "opus-5.5": "2026-09-22",
  "fable-5.1": "2026-09-01",
  "fable-5":  "2026-06-09",
  "opus-4.8": "2026-05-28",
  "opus-4.7": "2026-04-16",
  "opus-4.6": "2026-02-05",
  "opus-4.5": "2025-11-24",
  "gpt-6.2-astra": "2026-11-17",
  "gpt-6-astra": "2026-09-03",
  "gpt-5.6-sol": "2026-07-09",
  "gpt-5.5":  "2026-04-23",
  "gpt-5.4":  "2026-03-05",
  "gpt-5.1":  "2025-11-12",
  "gemini-4-carbon": "2026-11-10",
  "gemini-4-argon": "2026-10-13",
};

const MODEL_RUN_DATES = {
  "fable-5.2": "2026-11-09",
  "opus-5.5": "2026-11-01",
  "fable-5.1": "2026-09-06",
  "fable-5":  "2026-06-11",
  "opus-4.8": "2026-05-28",
  "opus-4.7": "2026-05-02",
  "opus-4.6": "2026-05-02",
  "opus-4.5": "2026-05-02",
  "gpt-6.2-astra": "2026-11-26",
  "gpt-6-astra": "2026-09-06",
  "gpt-5.6-sol": "2026-07-10",
  "gpt-5.5":  "2026-05-02",
  "gpt-5.4":  "2026-05-02",
  "gpt-5.1":  "2026-05-02",
  "gemini-4-carbon": "2026-11-10",
  "gemini-4-argon": "2026-11-01",
};

// ============================================================
// Style constants
// ============================================================

// Modern, editorial palette: warm terracotta vs cool ocean blue, plus a
// muted teal-green for Google (added 2026-11-01; its colorblind
// separation from terracotta, the closest pair, is deutan ΔE 8.1 in the
// dataviz palette validator).
// Each vendor has a "dark" variant used for the highlighted state.
const COLORS = {
  opus:       "#c2553d",
  opusDark:   "#7e2d1c",
  gpt:        "#34618d",
  gptDark:    "#1f3f5e",
  gemini:     "#2e9a7a",
  geminiDark: "#1d634e",
  human:      "#7c7565",
};

// Legend and tooltip names of the vendor lineages.
const VENDOR_LABELS = { opus: "Anthropic", gpt: "OpenAI", gemini: "Google" };

// Distinct shapes for the three vendor lineages.
// Squares and triangles read visually smaller than circles at the same
// nominal radius, so we scale their markers up so they feel evenly
// weighted against Opus.
const SHAPES = {
  opus:   "circle",
  gpt:    "rect",
  gemini: "triangle",
};
const SHAPE_SCALE = {
  opus:   1.0,
  gpt:    1.3,
  gemini: 1.5,
};

// Pre-render legend markers as SVG-backed Image elements at matched
// visible sizes. Chart.js's default usePointStyle legend computes the
// marker radius from `boxWidth` and then draws circles at diameter =
// 2·radius but rects at side = √2·radius (~71% of the circle's
// diameter), so at the same boxWidth a circle renders noticeably
// larger than a rect. There's no per-item radius override in the
// legend API, but when the pointStyle is an Image / Canvas, Chart.js
// bypasses that math entirely and draws the image at its natural
// width × height. SVG (rather than canvas) keeps the markers crisp on
// HiDPI displays.
function makeLegendMarker(shape, color) {
  const size = 11;
  const stroke = 1.4;
  let body;
  if (shape === "circle") {
    body = `<circle cx="${size/2}" cy="${size/2}" r="${(size-stroke)/2}" fill="none" stroke="${color}" stroke-width="${stroke}"/>`;
  } else if (shape === "triangle") {
    const inset = stroke / 2;
    body = `<polygon points="${size/2},${inset} ${size-inset},${size-inset} ${inset},${size-inset}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linejoin="round"/>`;
  } else {
    const inset = stroke / 2;
    body = `<rect x="${inset}" y="${inset}" width="${size-stroke}" height="${size-stroke}" fill="none" stroke="${color}" stroke-width="${stroke}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`;
  const img = new Image(size, size);
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  return img;
}

const OPUS_LEGEND_MARKER = makeLegendMarker("circle", COLORS.opus);
const GPT_LEGEND_MARKER  = makeLegendMarker("rect",   COLORS.gpt);
const GEMINI_LEGEND_MARKER = makeLegendMarker("triangle", COLORS.gemini);
const BASE_RADIUS  = 6;
const HIGH_RADIUS  = 10;
const HOVER_RADIUS = 9;

// ---------- Responsive sizing for markers / lines ----------
// Scriptable Chart.js options (functions that receive a context with
// ctx.chart.width) re-evaluate on every render — including on resize
// — so marker radii and line widths shrink/grow with the chart's
// actual rendered width instead of being pinned to one set of pixel
// values that look correct at one width and chunky at others.
function responsiveBaseRadius(chartWidth) {
  // Linear scale clamped: ~2.5 at 250 px, ~3.5 at 380 px, ~5 at 600 px.
  return Math.max(2.4, Math.min(5.0, chartWidth * 0.0078));
}
function responsiveLineWidth(chartWidth) {
  // ~1.3 at 250 px, ~1.7 at 380 px, ~2.1 at 600 px.
  return Math.max(1.2, Math.min(2.2, chartWidth * 0.0035 + 0.5));
}

// Helpers for the dataset-tagged __vendor key. Datasets in
// buildLineChart and predDataset stash their vendor here so the
// scriptable functions below can identify the series at render time.
function ctxVendor(ctx) {
  return ctx && ctx.dataset && ctx.dataset.__vendor;
}
function ctxIsFocus(ctx) {
  const vendor = ctxVendor(ctx);
  if (!vendor) return false;
  const m = TREND_DATA[vendor][ctx.dataIndex];
  if (!m) return false;
  return isFocus(vendor, m, currentSelection);
}

// Scriptable point properties — each reads chart width + current
// selection state and returns a per-point value.
function scriptablePointRadius(ctx) {
  const vendor = ctxVendor(ctx);
  if (!vendor) return 0;
  const base = responsiveBaseRadius(ctx.chart.width) * SHAPE_SCALE[vendor];
  return ctxIsFocus(ctx) ? base * 1.6 : base;
}
function scriptablePointHoverRadius(ctx) {
  // Hover lands at the same visual size as a focused (selected) point
  // so the rendered marker grows on hover without ever shrinking
  // below an already-focused point's size.
  return scriptablePointRadius(ctx) * 1.05;
}
function scriptablePointBorderWidth(ctx) {
  if (ctxIsFocus(ctx)) return 0;
  // Outline scales with marker radius so the proportion stays right.
  return Math.max(1, responsiveBaseRadius(ctx.chart.width) * 0.32);
}
function scriptablePointBackgroundColor(ctx) {
  const vendor = ctxVendor(ctx);
  if (!vendor) return "#fff";
  const base = COLORS[vendor];
  return ctxIsFocus(ctx) ? base : "#fff";
}
function scriptablePointBorderColor(ctx) {
  const vendor = ctxVendor(ctx);
  if (!vendor) return "#888";
  return COLORS[vendor];
}
function scriptableLineBorderWidth(ctx) {
  return responsiveLineWidth(ctx.chart.width);
}

Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = "#444";

if (window["chartjs-plugin-annotation"]) {
  Chart.register(window["chartjs-plugin-annotation"]);
}

// Default point look: outlined (white fill, colored border) for
// unfocused points; vendor-color fill, no outline, larger radius for
// the focused/selected point. All sizes scale with chart width via
// the scriptable functions above so the markers + line shrink with
// the figure when the viewport narrows.
const POINT_BASE = {
  pointRadius: scriptablePointRadius,
  pointHoverRadius: scriptablePointHoverRadius,
  pointBorderWidth: scriptablePointBorderWidth,
  pointBorderColor: scriptablePointBorderColor,
  pointBackgroundColor: scriptablePointBackgroundColor,
  borderWidth: scriptableLineBorderWidth,
  tension: 0.22,    // gentle bezier-like curve between releases
};

// ============================================================
// X-axis: only Nov 2025 and Sep 2026 labeled
// ============================================================
// Two anchor labels bracket the data: the first releases (Nov 2025)
// and the latest (Nov 2026). Intermediate months are left unlabeled
// because at the trend charts' narrow width adjacent month labels
// collide (several releases are only ~5 weeks apart).

const X_MIN = "2025-10-15";
const X_MAX = "2026-11-30";

// Custom: only labeled ticks, positioned at ~2/3 of each month so
// the labels sit visually close to where the data lives, not at the
// month boundary.
const TICK_NOV = new Date(2025, 10, 20).getTime();
const TICK_LAST = new Date(2026, 10, 9).getTime();  // Nov 2026 (Fable 5.2, 2026-11-09)

const X_AXIS_TIME = {
  type: "time",
  min: X_MIN,
  max: X_MAX,
  time: { unit: "month", tooltipFormat: "MMM d, yyyy" },
  afterBuildTicks: function (scale) {
    scale.ticks = [
      { value: TICK_NOV, major: true },
      { value: TICK_LAST, major: true },
    ];
  },
  ticks: {
    autoSkip: false,
    maxRotation: 0,
    color: "#666",
    font: { size: 10 },
    callback: function (value) {
      if (value === TICK_NOV) return "Nov 2025";
      if (value === TICK_LAST) return "Nov 2026";
      return "";
    },
  },
  grid: { display: false },
  border: { color: "#bbb" },
};

// Y-axis with two numeric ticks (at min and max) AND semantic-pole
// annotations inside the chart corners. The numeric ticks keep the
// scale legible; the corner annotations explain what the poles mean.
// The corner labels are drawn INSIDE the chart by cornerLabelsPlugin
// (defined below) so they don't eat horizontal margin on the left.
function makeYAxisConfig({ min, max, topLabel, bottomLabel, tickDecimals = 0 }) {
  return {
    axis: {
      min, max,
      afterBuildTicks: function (scale) {
        scale.ticks = [{ value: min }, { value: max }];
      },
      // Force a consistent y-axis box across charts in the trend row
      // so wider tick labels (e.g. "0.435") don't shrink the plot
      // area relative to charts with narrow labels (e.g. "2"). The
      // width has to accommodate the widest label across all charts
      // in the row plus the tick padding.
      afterFit: function (scale) {
        scale.width = 44;
      },
      ticks: {
        autoSkip: false,
        padding: 6,
        color: "#666",
        font: { size: 10 },
        maxRotation: 0,
        callback: (v) => {
          if (Math.abs(v - max) < 1e-6) return max.toFixed(tickDecimals);
          if (Math.abs(v - min) < 1e-6) return min.toFixed(0);
          return "";
        },
      },
      grid: { display: false },
      border: { color: "#bbb" },
    },
    corner: { topLabel, bottomLabel },
  };
}

const Y_CFG_L1 = makeYAxisConfig({
  min: 0,
  max: 2,
  // Interpretation cue ("lower = closer to humans") lives in the
  // figure subtitle in the HTML instead of as floating in-chart
  // corner labels — same content, but framing the chart rather than
  // decorating it.
  topLabel: "",
  bottomLabel: "",
  tickDecimals: 0,
});

// For Fig 5, we use conventional ticks on the y-axis (0, 0.1, ..., 0.4)
// and surface the two reference values — human-to-human correlation
// (0.189) and theoretical max correlation (0.435) — as dashed
// reference lines with labels, rather than as a single non-round
// max tick. Both corner labels are dropped.
const Y_CFG_CORR = makeYAxisConfig({
  min: 0,
  // A hair past R_THEORETICAL_MAX (~0.435) so the dashed theoretical-
  // max reference line has breathing room and isn't pinned to the
  // top edge of the plot.
  max: 0.48,
  topLabel: "",
  bottomLabel: "",
  tickDecimals: 1,
});
Y_CFG_CORR.axis.afterBuildTicks = function (scale) {
  scale.ticks = [0, 0.1, 0.2, 0.3, 0.4].map((v) => ({ value: v }));
};
Y_CFG_CORR.axis.ticks.callback = (v) => v.toFixed(1);

// Predictive-edge chart (Figure 6). Y is the ratio |β_H| / |β_AI| in
// the TOP TAIL score region (mean ≤ 1.5) on a LOG scale, which is
// the natural scale for a ratio of two estimates and which gracefully
// handles outliers (GPT-5.4's β_AI was nearly zero, blowing up its
// point estimate). Values above 1 = humans dominate; values closer
// to 1 = AI is closing the gap. Reference at y=1 = parity.
const Y_CFG_PRED = {
  axis: {
    type: "logarithmic",
    // Ratio is |β_AI|/|β_H|: above 1 = AI dominant, below 1 = humans
    // dominant. Range covers all regions: middle values reach ~10
    // (AI strongly dominant in middle), top tail values reach ~0.03
    // (humans strongly dominant on the very best papers — gpt-5.4 is
    // the extreme low end at 0.035).
    min: 0.02, max: PRED_AXIS_MAX,
    afterFit: (scale) => { scale.width = 44; },
    afterBuildTicks: (scale) => {
      scale.ticks = [
        { value: 0.1 }, { value: 1 }, { value: 10 },
      ];
    },
    ticks: {
      autoSkip: false,
      padding: 6,
      color: "#666",
      font: { size: 10 },
      maxRotation: 0,
      callback: (v) => {
        if (v === 1)  return "1";
        if (v === 10) return "10";
        if (Math.abs(v - 0.1) < 1e-6) return "0.1";
        return "";
      },
    },
    grid: { display: false },
    border: { color: "#bbb" },
  },
  corner: {
    topLabel: "AI predicts citations better",
    bottomLabel: "humans predict citations better",
  },
};

// Plugin: draws the top and bottom semantic-pole labels in the corners
// of the chart's plot area, hugging the left edge. Uses italic gray text
// so it reads as an annotation, not a data label.
const cornerLabelsPlugin = {
  id: "cornerLabels",
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins.cornerLabels;
    if (!cfg) return;
    const yScale = chart.scales.y;
    const xScale = chart.scales.x;
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = "italic 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";
    ctx.fillStyle = "#888";
    if (cfg.topLabel) {
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(cfg.topLabel, xScale.left + 4, yScale.top + 2);
    }
    if (cfg.bottomLabel) {
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(cfg.bottomLabel, xScale.left + 4, yScale.bottom - 2);
    }
    ctx.restore();
  },
};
Chart.register(cornerLabelsPlugin);

// Plugin: draws italic gray text anchored to a specific y-value in the
// data space, used for Tufte-style direct labeling of reference lines
// (e.g., the human-to-human correlation dashed line on the trend
// chart). Each label: { y, text, align?, offset? }.
const yAnchoredLabelPlugin = {
  id: "yAnchoredLabel",
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins.yAnchoredLabel;
    if (!cfg || !cfg.labels || !cfg.labels.length) return;
    const yScale = chart.scales.y;
    const xScale = chart.scales.x;
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = "italic 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";
    ctx.fillStyle = "#888";
    for (const label of cfg.labels) {
      if (label.y == null || !label.text) continue;
      const yPx = yScale.getPixelForValue(label.y);
      const align = label.align === "right" ? "right" : "left";
      ctx.textAlign = align;
      ctx.textBaseline = "bottom";   // text sits just above the line
      const x = align === "right" ? xScale.right - 4 : xScale.left + 4;
      const offsetY = (label.offset != null) ? label.offset : -3;
      ctx.fillText(label.text, x, yPx + offsetY);
    }
    ctx.restore();
  },
};
Chart.register(yAnchoredLabelPlugin);

// Plugin: callout — italic gray label positioned anywhere in the
// plot area, with a thin leader line + small arrowhead pointing to
// a specific (anchorX, anchorY) target. Used when a feature being
// labeled sits in a region too crowded with data to host the text
// itself (e.g., the dashed h-to-h reference line on the trend chart,
// which is surrounded by both vendors' error bars).
const calloutPlugin = {
  id: "callout",
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins.callout;
    if (!cfg || !cfg.items || !cfg.items.length) return;
    const yScale = chart.scales.y;
    const xScale = chart.scales.x;
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = "italic 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";

    for (const item of cfg.items) {
      ctx.fillStyle = "#888";
      ctx.strokeStyle = "#888";
      ctx.lineWidth = 0.8;

      // Text in italic gray, top-left aligned to a data-space y.
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const textX = xScale.left + 6;
      const textY = yScale.getPixelForValue(item.textY);
      ctx.fillText(item.text, textX, textY);

      // Leader: short vertical line + arrowhead pointing AT the
      // anchor line, automatically flipping its start side and
      // arrow direction based on whether the anchor is above or
      // below the text. Default x sits just inside the plot's left
      // edge — the empty Oct/early-Nov zone before any data point.
      const textHeight = 10;
      const fromX = (item.leaderX != null)
        ? item.leaderX
        : xScale.left + 8;
      const textTopPx = textY;
      const textBottomPx = textY + textHeight;
      const toY = yScale.getPixelForValue(item.anchorY);
      const anchorAbove = toY < textTopPx;
      const fromY = anchorAbove ? textTopPx - 2 : textBottomPx + 2;
      const toX = fromX;

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      // Small arrowhead — V shape opens away from the line so it
      // visually points AT the line, regardless of direction.
      const ah = 3.2;
      const ay = anchorAbove ? toY + ah : toY - ah;
      ctx.beginPath();
      ctx.moveTo(toX - ah, ay);
      ctx.lineTo(toX, toY);
      ctx.lineTo(toX + ah, ay);
      ctx.stroke();
    }
    ctx.restore();
  },
};
Chart.register(calloutPlugin);

// Plugin: draws multi-line italic annotation blocks in the upper
// corners of the plot area. Used by the scatter chart for an inside-
// the-chart "legend" — actual model's OLS on the left (tinted in the
// line color) and the theoretical ceiling on the right (in gray to
// match the dashed reference line). Each block: { align, color,
// lines: [...] }.
const olsAnnotationPlugin = {
  id: "olsAnnotation",
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins.olsAnnotation;
    if (!cfg || !cfg.blocks || !cfg.blocks.length) return;
    const yScale = chart.scales.y;
    const xScale = chart.scales.x;
    const ctx = chart.ctx;
    ctx.save();
    ctx.font = "italic 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";

    const measureBlockWidth = (lines) => {
      let max = 0;
      for (const line of lines) {
        const w = ctx.measureText(line).width;
        if (w > max) max = w;
      }
      return max;
    };

    const plotLeft  = xScale.left + 8;
    const plotRight = xScale.right - 8;
    const plotWidth = plotRight - plotLeft;
    const LINE_H = 14;

    // Overlap is per-row: blocks in the top row can collide with each
    // other; blocks in the bottom row live in their own row and don't
    // compete with the top row. The right-side block is hidden when
    // its row's left + right widths would overlap.
    const rowOverlap = (vRow) => {
      const blocks = cfg.blocks.filter((b) => (b.vAlign || "top") === vRow);
      const lW = blocks.filter((b) => b.align !== "right")
        .reduce((m, b) => Math.max(m, measureBlockWidth(b.lines || [])), 0);
      const rW = blocks.filter((b) => b.align === "right")
        .reduce((m, b) => Math.max(m, measureBlockWidth(b.lines || [])), 0);
      return lW + rW + 24 > plotWidth;
    };
    const topOverlap    = rowOverlap("top");
    const bottomOverlap = rowOverlap("bottom");

    for (const block of cfg.blocks) {
      const lines = block.lines || [];
      if (!lines.length) continue;
      const align  = block.align  === "right"  ? "right"  : "left";
      const vAlign = block.vAlign === "bottom" ? "bottom" : "top";
      // Suppress a right-side block when its row can't fit both.
      if (align === "right" && (
        (vAlign === "top"    && topOverlap) ||
        (vAlign === "bottom" && bottomOverlap)
      )) continue;

      ctx.textAlign = align;
      ctx.fillStyle = block.color || "#777";
      const x = align === "right" ? plotRight : plotLeft;

      if (vAlign === "top") {
        ctx.textBaseline = "top";
        let y = yScale.top + 4;
        for (const line of lines) {
          ctx.fillText(line, x, y);
          y += LINE_H;
        }
      } else {
        // Bottom row: anchor the last line just above the x-axis and
        // stack earlier lines upward, so reading order is preserved.
        ctx.textBaseline = "bottom";
        const n = lines.length;
        for (let i = 0; i < n; i++) {
          const yi = yScale.bottom - 4 - (n - 1 - i) * LINE_H;
          ctx.fillText(lines[i], x, yi);
        }
      }
    }
    ctx.restore();
  },
};
Chart.register(olsAnnotationPlugin);

// Per-chart, per-vendor whisker opacity. Lives outside Chart.js so the
// errorBarsPlugin can multiply it into the stroke alpha each frame; the
// fadeWhiskers helper interpolates it on legend toggles.
const whiskerOpacityState = new WeakMap();

function getWhiskerOpacity(chart, vendorIdx) {
  const map = whiskerOpacityState.get(chart);
  if (!map || map[vendorIdx] === undefined) return 1.0;
  return map[vendorIdx];
}

function setWhiskerOpacity(chart, vendorIdx, alpha) {
  let map = whiskerOpacityState.get(chart);
  if (!map) {
    map = {};
    whiskerOpacityState.set(chart, map);
  }
  map[vendorIdx] = alpha;
}

// Combine a "#rrggbb" base color with an alpha into a usable rgba string.
function colorWithAlpha(hex, alpha) {
  if (!hex || !hex.startsWith("#") || hex.length !== 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Parse the alpha out of a color string. Hex / plain rgb → 1 (fully
// opaque). `transparent` → 0. `rgba(...)` → the parsed alpha. Used by
// the errorBars plugin to sync whisker opacity to the line's
// current animated alpha during show/hide transitions.
function parseColorAlpha(color) {
  if (typeof color !== "string") return 1;
  if (color === "transparent") return 0;
  const match = color.match(/rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)/);
  if (match) return Math.max(0, Math.min(1, parseFloat(match[1])));
  return 1;
}

// Plugin: draws per-marker uncertainty whiskers — a thin vertical line
// at each release point spanning [lo, hi]. Honest about CI being
// measured only at discrete release dates (vs. a continuous band that
// silently interpolates between them). No horizontal caps — modern
// editorial style: the endpoints are where the line stops, no extra
// ink needed to mark them. Stroke width scales with chart width via
// responsiveLineWidth so the whiskers don't look chunky on narrow
// figures. Visibility tracks the main vendor dataset: when the legend
// hides the line, the whiskers vanish too.
const errorBarsPlugin = {
  id: "errorBars",
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins.errorBars;
    if (!cfg || !cfg.series) return;
    const yScale = chart.scales.y;
    const ctx = chart.ctx;
    const lineW = Math.max(1.0, responsiveLineWidth(chart.width) * 0.7);
    cfg.series.forEach(({ points, color, mainDatasetIndex }) => {
      if (mainDatasetIndex === undefined) return;
      // Read the marker's pixel position from Chart.js's resolved
      // metadata — using point.x directly avoids the 1-2 px drift
      // we'd otherwise get from re-parsing the date string via
      // `new Date(...)` (browser parses ISO dates as UTC, Chart.js
      // resolves them differently, and the diff is ~0.5 px at this
      // chart width).
      const meta = chart.getDatasetMeta(mainDatasetIndex);
      // Sync whisker opacity to a hand-driven fade that's started in
      // lockstep with chart.show/hide from the legend onClick handler
      // (via fadeWhiskers). Tried reading the animated alpha out of
      // meta.dataset.options.borderColor directly, but Chart.js's
      // animation engine doesn't always mutate that string on every
      // frame — so the manual fade is more reliable.
      const opacity = getWhiskerOpacity(chart, mainDatasetIndex);
      if (opacity < 0.005) return;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.lineCap = "round";
      points.forEach((p, idx) => {
        const point = meta.data[idx];
        if (!point) return;
        const x = point.x;
        const yMarker = point.y;
        const radius = (point.options && point.options.radius) || 0;
        const pointStyle = (point.options && point.options.pointStyle) || "circle";
        // Visual half-height of the marker in pixels: a "circle" of
        // radius R spans 2R vertically; a "rect" of radius R spans
        // sqrt(2)·R per side (Chart.js draws rects at side =
        // SQRT1_2 · 2R, so the half-height is R · SQRT1_2).
        const halfH = pointStyle === "rect" ? radius * Math.SQRT1_2 : radius;
        const yLo = yScale.getPixelForValue(p.lo);
        const yHi = yScale.getPixelForValue(p.hi);
        // Draw the whisker as two segments that stop at the marker's
        // top/bottom edges instead of one line passing through the
        // marker. Cleaner than relying on the marker's white fill to
        // mask the middle, and works correctly regardless of marker
        // shape or fill state.
        if (yHi < yMarker - halfH) {
          ctx.beginPath();
          ctx.moveTo(x, yHi);
          ctx.lineTo(x, yMarker - halfH);
          ctx.stroke();
        }
        if (yLo > yMarker + halfH) {
          ctx.beginPath();
          ctx.moveTo(x, yMarker + halfH);
          ctx.lineTo(x, yLo);
          ctx.stroke();
        }
      });
      ctx.restore();
    });
  },
};
Chart.register(errorBarsPlugin);

// Helper: dense points along a horizontal flat line at y=value across
// the chart's full x-range. Used to give the reference line enough
// hit-points that hovering anywhere along it fires a tooltip — even
// though the line is drawn pointless.
function flatLinePoints(y, n, extras = {}) {
  const startTime = new Date(X_MIN).getTime();
  const endTime = new Date(X_MAX).getTime();
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = startTime + (endTime - startTime) * (i / n);
    const dateStr = new Date(t).toISOString().slice(0, 10);
    out.push({ x: dateStr, y, ...extras });
  }
  return out;
}

// ============================================================
// Helpers
// ============================================================

const fmtDate = (d) => {
  const dt = (d instanceof Date) ? d : new Date(d);
  return dt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

function pointsFor(vendor, metric) {
  return TREND_DATA[vendor].map((m) => {
    const point = { x: m.date, y: m[metric], name: m.name, key: m.key };
    // Include CI on each point if the metric has _lo / _hi values
    // defined in TREND_DATA. Currently only `corr` has CIs.
    if (m[`${metric}_lo`] !== undefined) {
      point.ciLo = m[`${metric}_lo`];
      point.ciHi = m[`${metric}_hi`];
    }
    return point;
  });
}

function tooltipCallbacks(metricLabel) {
  return {
    title: (items) => {
      if (!items.length) return "";
      const r = items[0].raw;
      if (r && r.isRef) return "Human-to-human correlation";
      return r && r.name ? r.name : "";
    },
    // Returning an array breaks the tooltip across multiple lines —
    // a single concatenated string was running off the right edge of
    // the chart on narrow viewports.
    label: (item) => {
      const r = item.raw;
      if (r.isRef) {
        return [
          `${metricLabel} = ${r.y.toFixed(3)}`,
          `95% CI [${r.ciLo.toFixed(3)}, ${r.ciHi.toFixed(3)}]`,
        ];
      }
      if (r.ciLo !== undefined && r.ciHi !== undefined) {
        return [
          `${metricLabel} = ${r.y.toFixed(3)} (released ${fmtDate(r.x)})`,
          `95% CI [${r.ciLo.toFixed(3)}, ${r.ciHi.toFixed(3)}]`,
        ];
      }
      return `${metricLabel} = ${r.y.toFixed(3)} (released ${fmtDate(r.x)})`;
    },
  };
}

// Per-point styling. Two emphasis paths:
//   (1) When a model is picked via the dropdown, that point gets filled
//       solid in the vendor color and bumped up in radius.
//   (2) When NO model is picked, the LATEST release of each vendor is
//       softly emphasized (filled, larger) so the eye lands on "where
//       we are now" while the older releases stay outlined as context.
function latestKeyOf(vendor) {
  const arr = TREND_DATA[vendor];
  return arr[arr.length - 1].key;
}
function isFocus(vendor, modelEntry, selectedKey) {
  if (selectedKey) return modelEntry.key === selectedKey;
  return modelEntry.key === latestKeyOf(vendor);
}
function pointRadii(vendor, selectedKey) {
  const s = SHAPE_SCALE[vendor];
  return TREND_DATA[vendor].map(m =>
    isFocus(vendor, m, selectedKey) ? HIGH_RADIUS * s : BASE_RADIUS * s
  );
}
function pointBorderWidths(vendor, selectedKey) {
  return TREND_DATA[vendor].map(m =>
    isFocus(vendor, m, selectedKey) ? 0 : 2.4
  );
}
function pointFillColors(vendor, selectedKey) {
  const base = COLORS[vendor];
  return TREND_DATA[vendor].map(m =>
    isFocus(vendor, m, selectedKey) ? base : "#fff"
  );
}
function pointBorderColors(vendor, selectedKey) {
  const base = COLORS[vendor];
  return TREND_DATA[vendor].map(_ => base);  // border is always the base color
}

// ============================================================
// Selection state
// ============================================================
// Tracks the dropdown's current value; legend click handlers consult this
// to decide whether to allow hiding a vendor series (we lock the vendor
// whose model is currently highlighted).
let currentSelection = "all";

function vendorOfKey(key) {
  if (!key || key === "all") return null;
  // "opus" here means the Anthropic lineage; Fable (Mythos-class) joins it.
  if (key.startsWith("gemini")) return "gemini";
  return (key.startsWith("opus") || key.startsWith("fable") || key.startsWith("mythos"))
    ? "opus" : "gpt";
}

// In-flight requestAnimationFrame ids — one per chart for the h2h set,
// one per (chart, vendor) for the whiskers. Used to cancel a previous
// fade when a rapid second click comes in.
const h2hAnimFrames = new WeakMap();
const whiskerAnimFrames = new WeakMap();

// Logical visibility intent for the h2h reference set. Needed because
// the line dataset stays "visible" during a hide animation (we delay the
// real meta.hidden flip until the fade completes); if we read the dataset
// state directly, a click mid-fade would not know the right direction to
// flip. Defaults to true (visible on first load).
const h2hIntendedVisible = new WeakMap();

function getH2HIntent(chart) {
  const v = h2hIntendedVisible.get(chart);
  return v === undefined ? true : v;
}

// Animate per-vendor whisker opacity. Runs in parallel with Chart.js's
// own line-fade for the corresponding vendor dataset, on the same 600ms
// ease-out curve, so the whiskers finish vanishing at the exact moment
// the marker + line do.
//
// IMPORTANT: this tick does NOT call chart.update(). Chart.js's own
// show/hide animation on the line dataset already redraws the chart at
// 60 fps, and the errorBarsPlugin reads the latest whisker opacity on
// every redraw. Calling chart.update("none") from here would cancel
// Chart.js's animation each frame and the line would just snap.
function fadeWhiskers(chart, vendorIdx, willBeVisible) {
  let animMap = whiskerAnimFrames.get(chart);
  if (!animMap) {
    animMap = {};
    whiskerAnimFrames.set(chart, animMap);
  }
  if (animMap[vendorIdx]) cancelAnimationFrame(animMap[vendorIdx]);

  const fromAlpha = getWhiskerOpacity(chart, vendorIdx);
  const toAlpha   = willBeVisible ? 1 : 0;
  const startTime = performance.now();

  function tick(now) {
    const t = Math.min(1, (now - startTime) / TOGGLE_ANIM_MS);
    const eased = easeOutCubic(t);
    const alpha = fromAlpha + (toAlpha - fromAlpha) * eased;
    setWhiskerOpacity(chart, vendorIdx, alpha);
    if (t < 1) {
      animMap[vendorIdx] = requestAnimationFrame(tick);
    } else {
      delete animMap[vendorIdx];
      // Single final redraw to lock the end state in, in case Chart.js's
      // own line animation finished a hair earlier (no animation = no
      // auto-redraw, and we'd otherwise be stuck on the second-to-last
      // opacity value).
      chart.update("none");
    }
  }
  animMap[vendorIdx] = requestAnimationFrame(tick);
}

// Animate the h2h reference set (dashed line + shaded CI band) end-to-end
// by hand. Chart.js's chart.hide() flips the dataset hidden flag right
// away and stops drawing, so a dashed line "doesn't fade — it just blinks
// out." Instead we keep the dataset visible throughout the animation,
// drive borderColor / backgroundColor alpha externally, and only flip
// the real visibility flag at the very end (so the legend strikethrough
// settles a hair after the fade — close enough to feel synchronized).
function toggleH2HSet(chart, willBeVisible) {
  const prev = h2hAnimFrames.get(chart);
  if (prev) cancelAnimationFrame(prev);

  const lineIdx = chart.data.datasets.findIndex(
    (ds) => ds.label && ds.label.startsWith("Human-to-human")
  );
  const bandUpperIdx = chart.data.datasets.findIndex(
    (ds) => ds.label === "_h2h_band_upper"
  );
  const bandLowerIdx = chart.data.datasets.findIndex(
    (ds) => ds.label === "_h2h_band_lower"
  );
  if (lineIdx === -1) return;

  h2hIntendedVisible.set(chart, willBeVisible);

  // On show: bring datasets into visibility immediately so subsequent
  // draws actually run, but start their colors at zero alpha so the
  // fade-in has somewhere to come from.
  if (willBeVisible) {
    chart.setDatasetVisibility(lineIdx, true);
    if (bandUpperIdx !== -1) chart.setDatasetVisibility(bandUpperIdx, true);
    if (bandLowerIdx !== -1) chart.setDatasetVisibility(bandLowerIdx, true);
    chart.data.datasets[lineIdx].borderColor = "rgba(102, 102, 102, 0)";
    if (bandUpperIdx !== -1) {
      chart.data.datasets[bandUpperIdx].backgroundColor =
        `rgba(${H2H_BAND_RGB}, 0)`;
    }
  }

  // Read CURRENT alpha out of the dataset (handles mid-animation cancel
  // cleanly — pick up where we left off rather than snapping back to 0/1).
  const currentLineRgba = chart.data.datasets[lineIdx].borderColor;
  const currentBandRgba = bandUpperIdx !== -1
    ? chart.data.datasets[bandUpperIdx].backgroundColor
    : null;
  const fromLineAlpha = alphaFromRgba(currentLineRgba, 1);
  const fromBandAlpha = alphaFromRgba(currentBandRgba, H2H_BAND_ALPHA);
  const toLineAlpha   = willBeVisible ? 1 : 0;
  const toBandAlpha   = willBeVisible ? H2H_BAND_ALPHA : 0;
  const startTime = performance.now();

  function tick(now) {
    const t = Math.min(1, (now - startTime) / TOGGLE_ANIM_MS);
    const eased = easeOutCubic(t);
    const lineAlpha = fromLineAlpha + (toLineAlpha - fromLineAlpha) * eased;
    const bandAlpha = fromBandAlpha + (toBandAlpha - fromBandAlpha) * eased;
    chart.data.datasets[lineIdx].borderColor =
      `rgba(102, 102, 102, ${lineAlpha})`;
    if (bandUpperIdx !== -1) {
      chart.data.datasets[bandUpperIdx].backgroundColor =
        `rgba(${H2H_BAND_RGB}, ${bandAlpha})`;
    }
    chart.update("none");
    if (t < 1) {
      h2hAnimFrames.set(chart, requestAnimationFrame(tick));
    } else {
      // Reset to canonical colors so a future show starts cleanly.
      chart.data.datasets[lineIdx].borderColor = H2H_LINE_COLOR;
      if (bandUpperIdx !== -1) {
        chart.data.datasets[bandUpperIdx].backgroundColor = H2H_BAND_FILL;
      }
      if (!willBeVisible) {
        chart.setDatasetVisibility(lineIdx, false);
        if (bandUpperIdx !== -1) chart.setDatasetVisibility(bandUpperIdx, false);
        if (bandLowerIdx !== -1) chart.setDatasetVisibility(bandLowerIdx, false);
      }
      chart.update("none");
      h2hAnimFrames.delete(chart);
    }
  }
  h2hAnimFrames.set(chart, requestAnimationFrame(tick));
}

// Extract the alpha channel out of an "rgba(r, g, b, a)" string. Used so
// mid-animation cancels can resume from the current displayed alpha
// instead of snapping back to the canonical start value.
function alphaFromRgba(rgba, fallback) {
  if (typeof rgba !== "string") return fallback;
  const m = rgba.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
  if (m) return parseFloat(m[1]);
  return fallback;
}

// Custom legend onClick. Three responsibilities:
//   (1) Vendor lock: block hiding Opus / GPT if the dropdown is currently
//       highlighting a model from that vendor.
//   (2) For the vendor series (idx 0-2): use Chart.js's normal show/hide
//       for line + markers, then fade the whiskers in parallel.
//   (3) For the h2h line (idx 4): fully manual fade for both the dashed
//       line and the CI band, because Chart.js's dataset hide is too
//       abrupt for a stroke-only / fill-only dataset.
function lockedLegendOnClick(e, legendItem, legend) {
  const idx = legendItem.datasetIndex;
  const chart = legend.chart;
  const vendor = chart.data.datasets[idx].__vendor;
  if (vendor && vendorOfKey(currentSelection) === vendor) {
    return;
  }
  const mainLabel = chart.data.datasets[idx].label || "";

  if (mainLabel.startsWith("Human-to-human")) {
    const willBeVisible = !getH2HIntent(chart);
    legendItem.hidden = !willBeVisible;
    toggleH2HSet(chart, willBeVisible);
    return;
  }

  const willBeVisible = !chart.isDatasetVisible(idx);
  if (willBeVisible) chart.show(idx);
  else chart.hide(idx);
  legendItem.hidden = !willBeVisible;
  // Drive a parallel whisker-opacity fade on the same easeOutCubic
  // curve and duration as Chart.js's show/hide, so the whiskers
  // disappear/reappear smoothly together with the line + markers.
  if (vendor) {
    fadeWhiskers(chart, idx, willBeVisible);
  }
}

// ============================================================
// Top row: line charts (L1, correlation)
// ============================================================

function buildLineChart(canvasId, metric, metricLabel, yCfg) {
  return new Chart(document.getElementById(canvasId), {
    type: "line",
    data: {
      datasets: [
        {
          label: "Anthropic",
          data: pointsFor("opus", metric),
          borderColor: COLORS.opus,
          pointStyle: SHAPES.opus,
          __vendor: "opus",
          ...POINT_BASE,
          order: 3,
        },
        {
          label: "OpenAI",
          data: pointsFor("gpt", metric),
          borderColor: COLORS.gpt,
          pointStyle: SHAPES.gpt,
          __vendor: "gpt",
          ...POINT_BASE,
          order: 3,
        },
        {
          label: "Google",
          data: pointsFor("gemini", metric),
          borderColor: COLORS.gemini,
          pointStyle: SHAPES.gemini,
          __vendor: "gemini",
          ...POINT_BASE,
          order: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: true },
      layout: { padding: { top: 8, right: 18, bottom: 4, left: 4 } },
      animation: { duration: 600, easing: "easeOutCubic" },
      plugins: {
        legend: {
          position: "top", align: "end",
          // Conditional: hide-on-click is allowed UNLESS this vendor is
          // the one currently highlighted via the dropdown.
          onClick: lockedLegendOnClick,
          labels: {
            usePointStyle: true,
            boxWidth: 8, boxHeight: 8, padding: 14,
            font: { size: 11 }, color: "#333",
            // Custom legend items so the circle (Opus) and square (GPT)
            // markers render at matched visual sizes — Chart.js's
            // default usePointStyle math makes circles ~40% larger
            // than rects at the same boxWidth. Using image-based
            // pointStyle bypasses that math.
            generateLabels: (chart) => [
              { text: "Anthropic",
                pointStyle: OPUS_LEGEND_MARKER,
                hidden: !chart.isDatasetVisible(0),
                datasetIndex: 0 },
              { text: "OpenAI",
                pointStyle: GPT_LEGEND_MARKER,
                hidden: !chart.isDatasetVisible(1),
                datasetIndex: 1 },
              { text: "Google",
                pointStyle: GEMINI_LEGEND_MARKER,
                hidden: !chart.isDatasetVisible(2),
                datasetIndex: 2 },
            ],
          },
        },
        tooltip: {
          backgroundColor: "rgba(20,20,20,0.84)",
          padding: 10,
          titleFont: { weight: "600", size: 12 },
          bodyFont: { size: 12 },
          callbacks: tooltipCallbacks(metricLabel),
          // Same filter as the legend — bands have no `name` on their
          // points and would render an empty tooltip row.
          filter: (item) => !item.dataset.label.startsWith("_"),
        },
        cornerLabels: yCfg.corner,
      },
      scales: { x: X_AXIS_TIME, y: yCfg.axis },
    },
  });
}

const chartL1   = buildLineChart("chart-l1",   "l1",   "L₁", Y_CFG_L1);
const chartCorr = buildLineChart("chart-corr", "corr", "r",  Y_CFG_CORR);

// Figure 6's chart has 4 series instead of 2 — top-tail and middle
// regions for each vendor — so it doesn't fit buildLineChart's
// 2-vendor template. Build it explicitly.
function predDataset(vendor, region) {
  const base = COLORS[vendor];
  return {
    label: VENDOR_LABELS[vendor],
    data: predDataFor(vendor, region),
    borderColor: base,
    borderDash: [],
    pointStyle: SHAPES[vendor],
    __vendor: vendor,
    pointRadius: scriptablePointRadius,
    pointHoverRadius: scriptablePointHoverRadius,
    pointBorderWidth: scriptablePointBorderWidth,
    pointBorderColor: scriptablePointBorderColor,
    pointBackgroundColor: scriptablePointBackgroundColor,
    borderWidth: scriptableLineBorderWidth,
    tension: 0.22,
    order: 2,
  };
}

const chartPred = new Chart(document.getElementById("chart-pred"), {
  type: "line",
  data: {
    // Just one line per vendor; the region picker swaps the dataset's
    // .data on click and Chart.js animates the y-values from old to
    // new, producing a "slide" between regions instead of fading
    // separate datasets in/out.
    datasets: [
      predDataset("opus", currentPredRegion),  // index 0
      predDataset("gpt",  currentPredRegion),  // index 1
      predDataset("gemini", currentPredRegion),  // index 2
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "nearest", intersect: true },
    layout: { padding: { top: 8, right: 18, bottom: 4, left: 4 } },
    animation: { duration: 600, easing: "easeOutCubic" },
    plugins: {
      legend: {
        position: "top", align: "end",
        labels: {
          usePointStyle: true,
          // Match the Fig 4/5 legend dimensions so the marker swatch
          // sizes are visually consistent across the trend row. Equal
          // boxWidth/boxHeight keeps the circle (Opus) and square
          // (GPT) at the same rendered size — previously 14×10 made
          // the square wider than the circle.
          boxWidth: 8, boxHeight: 8, padding: 14,
          font: { size: 11 }, color: "#333",
          // Compact 2-item vendor legend. The region (top tail vs
          // middle) is no longer encoded here — the picker under the
          // title controls which region is shown.
          generateLabels: (chart) => [
            { text: "Anthropic",
              pointStyle: OPUS_LEGEND_MARKER,
              hidden: !chart.isDatasetVisible(0),
              datasetIndex: 0 },
            { text: "OpenAI",
              pointStyle: GPT_LEGEND_MARKER,
              hidden: !chart.isDatasetVisible(1),
              datasetIndex: 1 },
            { text: "Google",
              pointStyle: GEMINI_LEGEND_MARKER,
              hidden: !chart.isDatasetVisible(2),
              datasetIndex: 2 },
          ],
        },
        // Vendor-lock: if the model picker has that vendor selected,
        // refuse to hide it via the legend. Use chart.show()/hide()
        // (not setDatasetVisibility) so the line + markers fade over
        // the chart's 600 ms easeOutCubic animation curve instead of
        // snapping in or out.
        onClick: (e, legendItem, legend) => {
          const chart = legend.chart;
          const dsIdx = legendItem.datasetIndex;
          const vendor = chart.data.datasets[dsIdx].__vendor;
          if (vendorOfKey(currentSelection) === vendor) return;
          const willBeVisible = !chart.isDatasetVisible(dsIdx);
          if (willBeVisible) chart.show(dsIdx);
          else chart.hide(dsIdx);
          legendItem.hidden = !willBeVisible;
        },
      },
      tooltip: {
        backgroundColor: "rgba(20,20,20,0.84)",
        padding: 10,
        titleFont: { weight: "600", size: 12 },
        bodyFont: { size: 12 },
        callbacks: {
          title: (items) => {
            if (!items.length) return "";
            const ds = items[0].dataset;
            return ds.label;
          },
          label: (item) => {
            const est = item.raw && item.raw.est !== undefined ? Number(item.raw.est) : Number(item.parsed.y);
            const line = `|β_AI| / |β_H| = ${est >= 100 ? Math.round(est).toLocaleString("en-US") : est.toFixed(2)}  (released ${fmtDate(item.parsed.x)})`;
            return est > PRED_AXIS_MAX
              ? [line, "above the axis: the human coefficient is close to zero"]
              : line;
          },
        },
        filter: (item) => !item.dataset.label.startsWith("_"),
      },
      cornerLabels: Y_CFG_PRED.corner,
    },
    scales: { x: X_AXIS_TIME, y: Y_CFG_PRED.axis },
  },
});

// Post-build setup for chart-corr:
//   (i) per-vendor CI as whiskers (custom plugin reads visibility flags
//       on the main vendor datasets, so toggling auto-syncs)
//   (ii) human-to-human CI as a shaded band (a constant, so a continuous
//       band IS the right representation here)
//   (iii) human-to-human reference line, densified with hit-points so
//        hovering anywhere along it fires a tooltip

// Per-vendor CI is drawn as per-marker whiskers — a thin vertical
// line at each release point spanning [corr_lo, corr_hi]. Honest
// about CI being measured only at discrete release dates (no smooth
// interpolation between them like a band would imply). Configured
// here, drawn by errorBarsPlugin after datasets render.
chartCorr.options.plugins.errorBars = {
  series: [
    {
      points: TREND_DATA.opus.map((m) => ({ x: m.date, lo: m.corr_lo, hi: m.corr_hi })),
      color: COLORS.opus,
      mainDatasetIndex: 0,
    },
    {
      points: TREND_DATA.gpt.map((m) => ({ x: m.date, lo: m.corr_lo, hi: m.corr_hi })),
      color: COLORS.gpt,
      mainDatasetIndex: 1,
    },
    {
      points: TREND_DATA.gemini.map((m) => ({ x: m.date, lo: m.corr_lo, hi: m.corr_hi })),
      color: COLORS.gemini,
      mainDatasetIndex: 2,
    },
  ],
};

chartCorr.data.datasets.push(
  // ----- Human-to-human reference band (95% CI). Order 0 = deepest back. -----
  {
    label: "_h2h_band_upper",
    data: [{ x: X_MIN, y: H2H_R_HI }, { x: X_MAX, y: H2H_R_HI }],
    borderColor: "transparent",
    backgroundColor: H2H_BAND_FILL,
    fill: "+1",
    pointRadius: 0,
    pointHoverRadius: 0,
    order: 0,
  },
  {
    label: "_h2h_band_lower",
    data: [{ x: X_MIN, y: H2H_R_LO }, { x: X_MAX, y: H2H_R_LO }],
    borderColor: "transparent",
    pointRadius: 0,
    pointHoverRadius: 0,
    order: 0,
  },
  // ----- Human-to-human reference line (visible, dashed). Order 2. -----
  // Dense data points along the line give Chart.js something to detect
  // hover against, so the tooltip fires when the user mouses near the
  // line — the points themselves render at radius 0.
  {
    label: `Human-to-human correlation (${H2H_R.toFixed(3)})`,
    data: flatLinePoints(H2H_R, 40, {
      isRef: true, ciLo: H2H_R_LO, ciHi: H2H_R_HI,
    }),
    borderColor: H2H_LINE_COLOR,
    borderDash: [5, 4],
    borderWidth: 1.2,
    pointRadius: 0,
    pointHoverRadius: 0,
    // pointHitRadius 0: don't catch hover events. The reference value
    // is labeled inline (callout in upper-left), and a hover tooltip
    // here would compete with the marker tooltips when the line and
    // markers overlap.
    pointHitRadius: 0,
    pointStyle: "line",
    fill: false,
    spanGaps: true,
    order: 2,
  },
  // ----- Theoretical max correlation reference line (dashed). Order 2. -----
  {
    label: `_theoretical_max_ref`,
    data: [{ x: X_MIN, y: R_THEORETICAL_MAX }, { x: X_MAX, y: R_THEORETICAL_MAX }],
    borderColor: H2H_LINE_COLOR,
    borderDash: [5, 4],
    borderWidth: 1.2,
    pointRadius: 0,
    pointHoverRadius: 0,
    pointStyle: "line",
    fill: false,
    order: 2,
  },
);
// Callout for the dashed H2H reference line — text floats in the
// upper-left region with a thin leader line + arrowhead pointing down
// to the line at y=0.189. Avoids overlap with both vendors' error
// bars that cluster around the reference line in the middle of the
// chart.
chartCorr.options.plugins.callout = {
  items: [
    {
      text: `human-to-human correlation = ${H2H_R.toFixed(3)}`,
      textY: 0.33,   // text sits at this y (upper-left region)
      anchorY: H2H_R, // leader arrow points to the dashed line
    },
  ],
};
// Tufte-style direct label on the theoretical-max dashed line. Sits
// at the right end of the line, italic gray, just above the line.
chartCorr.options.plugins.yAnchoredLabel = {
  labels: [
    {
      text: `theoretical max correlation = ${R_THEORETICAL_MAX.toFixed(3)}`,
      y: R_THEORETICAL_MAX,
      align: "right",
      offset: -3,
    },
  ],
};
chartCorr.update();

// ----- Figure 6: predictive-edge chart -----
// Dashed reference line at y=1 (parity). Top-tail lines sit above
// it (humans dominate); middle lines sit below (AI dominates). The
// log axis makes the symmetry around this line visible.
chartPred.data.datasets.push({
  label: "_parity_ref",
  data: [{ x: X_MIN, y: 1 }, { x: X_MAX, y: 1 }],
  borderColor: H2H_LINE_COLOR,
  borderDash: [5, 4],
  borderWidth: 1.4,
  pointRadius: 0,
  pointHoverRadius: 0,
  pointStyle: "line",
  fill: false,
  order: 1,
});

// Tufte-style direct label for the parity reference line — italic
// gray text sits just above the dashed line at the right end of the
// chart. Stable across region switches: at the right end, top-region
// data sits at y<0.75, bottom-region at y<0.5, middle-region at y>~9,
// so the band just above y=1 is empty in every region. No arrow
// needed; the proximity to the line carries the labeling.
chartPred.options.plugins.yAnchoredLabel = {
  labels: [
    {
      text: "AI = humans here",
      y: 1,
      align: "right",
      offset: -4,
    },
  ],
};
// First update flushes Chart.js's lazy option resolver.
chartPred.update();

// ----- Region picker for Fig 6 -----
// Datasets 0-5: opus_top, gpt_top, opus_mid, gpt_mid, opus_bot, gpt_bot.
// Only one region's vendor pair is visible at a time; the picker under
// the title toggles between them. `currentPredRegion` is declared
// earlier in the file (alongside TREND_DATA) so the chart's legend
// callback can read it at construction time.
function applyPredRegion(region) {
  currentPredRegion = region;
  // Swap data in-place. Chart.js's default animation interpolates
  // each point's y between its old and new value (600 ms easeOutCubic
  // from the chart's animation config), so the lines slide vertically
  // from one region to the next rather than fading on/off. The parity
  // label is at a fixed position now (yAnchoredLabel above y=1 at the
  // right end), so it doesn't need to reposition per region.
  chartPred.data.datasets[0].data = predDataFor("opus", region);
  chartPred.data.datasets[1].data = predDataFor("gpt",  region);
  chartPred.data.datasets[2].data = predDataFor("gemini", region);
  chartPred.update();
  document.querySelectorAll(".region-toggle").forEach((btn) => {
    const active = btn.dataset.region === region;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-checked", String(active));
  });
}
document.querySelectorAll(".region-toggle").forEach((btn) => {
  btn.addEventListener("click", () => applyPredRegion(btn.dataset.region));
});
// Initialize with the same region the dataset was constructed with —
// no data change, just syncs the picker pills' is-active class.
applyPredRegion(currentPredRegion);

// ============================================================
// Highlight selected model in top charts
// ============================================================

function applyHighlight(_modelKey) {
  // Point sizes / colors / line widths are computed via scriptable
  // Chart.js options that read `currentSelection` at render time, so
  // a single chart.update() is enough to repaint the selection state
  // — no need to mutate per-point arrays here.
  for (const chart of [chartL1, chartCorr, chartPred]) {
    chart.update();
  }
}

// ============================================================
// Bottom-left: histogram
//   AI bars (single dataset) + custom-drawn human reference rules.
//   The human distribution is static, so we render it as horizontal
//   line segments that sit ON TOP of the AI bars at their respective
//   percentages, each labeled. This keeps the human anchor always
//   visible regardless of which model the user picks.
// ============================================================

const SCORE_LABELS = ["1 (best)", "2", "3", "4", "5 (worst)"];
const HUMAN_HIST = FIG_DATA.human_hist;
const HUMAN_REF_COLOR = "#1f1f1f";   // strong but not pure black
const HUMAN_REF_WIDTH = 2.0;
const HUMAN_LABEL_COLOR = "#1f1f1f";
const HUMAN_LABEL_FONT = "600 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', sans-serif";

// Ink for a human-reference label drawn on top of an AI bar: white when it
// has at least 3:1 WCAG contrast with the bar's fill (terracotta 4.5,
// blue 6.5, teal-green 3.5), HUMAN_LABEL_COLOR otherwise (the gray
// all-model bars, 2.8). A translucent fill is blended over white.
function labelInkOver(fill) {
  let r, g, b, a = 1;
  const s = String(fill || "").trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  const rgba = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, "$&$&") : hex[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else if (rgba) {
    [r, g, b] = [1, 2, 3].map((i) => Number(rgba[i]));
    if (rgba[4] !== undefined) a = Number(rgba[4]);
  } else {
    return HUMAN_LABEL_COLOR;
  }
  const lin = (c) => {
    c = (a * c + (1 - a) * 255) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (L + 0.05) >= 3 ? "#ffffff" : HUMAN_LABEL_COLOR;
}

// Custom Chart.js plugin: draws a horizontal rule across each AI bar
// at the human percentage for that score, with the percentage label
// tucked just above the line.
const humanRefPlugin = {
  id: "humanRef",
  afterDatasetsDraw(chart) {
    const data = chart.options.plugins.humanRef?.data;
    if (!Array.isArray(data)) return;
    // Use the AI dataset's bar geometry for exact alignment
    const meta = chart.getDatasetMeta(0);
    if (!meta || !meta.data || !meta.data.length) return;
    const yScale = chart.scales.y;
    const ctx = chart.ctx;
    ctx.save();
    ctx.strokeStyle = HUMAN_REF_COLOR;
    ctx.lineWidth = HUMAN_REF_WIDTH;
    ctx.lineCap = "round";
    ctx.font = HUMAN_LABEL_FONT;
    ctx.fillStyle = HUMAN_LABEL_COLOR;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";

    for (let i = 0; i < data.length; i++) {
      const bar = meta.data[i];
      if (!bar) continue;
      const value = data[i];
      const w = bar.width ?? 0;
      // Slightly extend the rule beyond the bar edges for an elegant
      // overhang; about 6% on each side.
      const overhang = w * 0.06;
      const xLeft  = bar.x - w / 2 - overhang;
      const xRight = bar.x + w / 2 + overhang;
      const y = yScale.getPixelForValue(value);

      ctx.beginPath();
      ctx.moveTo(xLeft, y);
      ctx.lineTo(xRight, y);
      ctx.stroke();

      // Label tucked above the line, with no background box: a box hid the
      // top of any AI bar that reached past the line and made the bar look
      // shorter than it is (fixed 2026-11-01). Three cases, so the text
      // never straddles the top of a bar:
      //   - the bar ends below the label: dark ink above the line;
      //   - the bar reaches past the whole label: same spot, in the ink
      //     that reads on the bar (labelInkOver);
      //   - the bar ends inside the label: the label moves up to sit just
      //     above the bar, in dark ink.
      const text = `${value.toFixed(1)}%`;
      const lift = 4;           // gap between rule and text baseline
      const textH = ctx.measureText(text).actualBoundingBoxAscent || 10;
      const barTop = Math.min(bar.y, bar.base);
      let ty = y - lift;
      let ink = HUMAN_LABEL_COLOR;
      if (barTop < ty - textH - 2) {
        ink = labelInkOver(bar.options && bar.options.backgroundColor);
      } else if (barTop < ty) {
        ty = barTop - 3;
      }
      ctx.fillStyle = ink;
      ctx.fillText(text, bar.x, ty);
    }
    ctx.restore();
  },
};
Chart.register(humanRefPlugin);

// Custom interaction mode for the histogram: hover only when the
// cursor is over the bar itself, with one exception — bars shorter
// than MIN_HIT_HEIGHT (~24 px, roughly <6% of the chart) get their
// hit rect extended upward to that minimum so the near-zero bars
// remain reachable. Tall bars use their drawn rect, no expansion.
Chart.Interaction.modes.barWithMinHit = function (chart, event, options, useFinalPosition) {
  const position = Chart.helpers.getRelativePosition(event, chart);
  const items = [];
  const MIN_HIT_HEIGHT = 24;
  chart.data.datasets.forEach((_, datasetIndex) => {
    const meta = chart.getDatasetMeta(datasetIndex);
    if (!meta || meta.hidden) return;
    meta.data.forEach((element, index) => {
      if (!element || element.skip) return;
      const { x, y, base, width } = element.getProps(
        ["x", "y", "base", "width"], useFinalPosition
      );
      const half = width / 2;
      const top = Math.min(y, base);
      const bottom = Math.max(y, base);
      const hitTop = Math.min(top, bottom - MIN_HIT_HEIGHT);
      if (
        position.x >= x - half && position.x <= x + half &&
        position.y >= hitTop && position.y <= bottom
      ) {
        items.push({ datasetIndex, index, element });
      }
    });
  });
  return items;
};

const chartHist = new Chart(document.getElementById("chart-hist"), {
  type: "bar",
  data: {
    labels: SCORE_LABELS,
    datasets: [
      {
        label: "AI: All-model average",
        data: FIG_DATA.models.all.hist,
        backgroundColor: COLORS.opus,
        borderColor: COLORS.opus,
        borderWidth: 0,
        borderRadius: 2,
        categoryPercentage: 0.85,
        barPercentage: 0.92,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 14, right: 12, bottom: 4, left: 4 } },
    animation: { duration: 600, easing: "easeOutCubic" },
    // Custom mode: hover the bar itself, but bars shorter than
    // ~24 px (≈6% of chart) get their hit rect extended up from the
    // baseline so the near-zero bars stay reachable.
    interaction: { mode: "barWithMinHit", intersect: true },
    plugins: {
      // Per-chart options for the custom human-reference plugin
      humanRef: { data: HUMAN_HIST },
      legend: {
        position: "top", align: "end",
        // Synthesize a two-item legend: AI bar + Human reference rule
        labels: {
          padding: 14,
          font: { size: 11 },
          color: "#333",
          usePointStyle: true,
          generateLabels: (chart) => {
            const aiDs = chart.data.datasets[0];
            return [
              {
                text: aiDs.label,
                fillStyle: aiDs.backgroundColor,
                strokeStyle: aiDs.backgroundColor,
                lineWidth: 0,
                pointStyle: "rect",
                hidden: !chart.isDatasetVisible(0),
                datasetIndex: 0,
              },
              {
                text: "Human reference",
                fillStyle: "transparent",
                strokeStyle: HUMAN_REF_COLOR,
                lineWidth: HUMAN_REF_WIDTH,
                pointStyle: "line",
                hidden: false,
                datasetIndex: -1,
              },
            ];
          },
        },
        // Click does nothing — these series aren't user-toggleable.
        onClick: () => {},
      },
      tooltip: {
        backgroundColor: "rgba(20,20,20,0.84)",
        padding: 10,
        callbacks: {
          label: (item) => `${item.dataset.label}: ${item.parsed.y.toFixed(1)}%`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: "#bbb" },
        ticks: {
          color: "#444",
          font: { size: 11 },
          // Keep labels horizontal — never rotate. At narrow widths
          // drop the middle labels ("2", "3", "4") so the endpoints
          // "1 (best)" and "5 (worst)" stay readable and horizontal
          // without overlap.
          maxRotation: 0,
          autoSkip: false,
          callback: function (value, index) {
            if (this.chart.width < 340 && index >= 1 && index <= 3) {
              return "";
            }
            return this.getLabelForValue(value);
          },
        },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 80,
        ticks: {
          color: "#444",
          callback: (v) => v + "%",
          stepSize: 20,
        },
        grid: { color: "#eee" },
        border: { display: false },
      },
    },
  },
});

// ============================================================
// Bottom-right: per-paper scatter (mean human score vs AI score)
//   Data is loaded async from scatter_data.json (~340 KB) — too big to
//   inline. Until the fetch resolves, the scatter is empty; once loaded,
//   applyModelSelection populates it.
// ============================================================

let SCATTER_DATA = null;          // populated after fetch
let SCATTER_JITTERED = {};        // cached jittered points per model key

// Reproducible-ish jitter so points stay put across re-renders
function seededRandom(seed) {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) / 0xffffffff - 0.5);  // -0.5..0.5
  };
}

function jitteredFor(key) {
  if (SCATTER_JITTERED[key]) return SCATTER_JITTERED[key];
  if (!SCATTER_DATA || !SCATTER_DATA[key]) return [];
  const pts = SCATTER_DATA[key].points;
  const rand = seededRandom(key.charCodeAt(0) * 9973 + (key.length * 17));
  // Jitter narrow enough that an integer-score dot doesn't visually
  // bleed into the half-score region (e.g., a dot at h=2 should not
  // smear close to h=2.5). The "all" view uses the model-averaged AI
  // score which is naturally continuous, so it needs even less jitter.
  // Vertical jitter is wider than horizontal because the y-axis (AI
  // score) has more room with the taller chart aspect ratio.
  const xJ = key === "all" ? 0.04 : 0.12;
  const yJ = key === "all" ? 0.06 : 0.20;

  // Density-adaptive thinning. Bin points into 0.5x0.5 (h,a) cells,
  // then keep a larger fraction of sparse cells and a smaller fraction
  // of saturated ones. Off-diagonal disagreement dots (rare) survive
  // fully; the dense diagonal mass is thinned aggressively so the
  // binned-mean markers and trend remain readable without destroying
  // the underlying density signal entirely.
  const CELL = 0.5;
  const cellKey = (h, a) => `${Math.round(h / CELL)}_${Math.round(a / CELL)}`;
  const counts = new Map();
  for (const p of pts) {
    const k = cellKey(p.h, p.a);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  // Tiered ladder: less aggressive than a uniform thin, but still
  // monotone in density. Tuned by eye against the ~3,890-point
  // per-model cloud — the densest cells (>250) keep ~12% so the
  // dominant diagonal mass still reads as dense, just no longer flat.
  const keepFrac = (n) => {
    if (n <= 5)   return 1.00;   // preserve every dot in rare cells
    if (n <= 15)  return 0.80;
    if (n <= 40)  return 0.50;
    if (n <= 100) return 0.30;
    if (n <= 250) return 0.18;
    return 0.12;                 // most-saturated cells
  };

  const out = [];
  for (const p of pts) {
    const keep = keepFrac(counts.get(cellKey(p.h, p.a)));
    const u = rand() + 0.5;            // 0..1 from seededRandom's -0.5..0.5
    if (u > keep) continue;
    out.push({
      x: p.h + rand() * 2 * xJ,
      y: p.a + rand() * 2 * yJ,
    });
  }
  SCATTER_JITTERED[key] = out;
  return out;
}

const SCATTER_DOT = {
  base: "#999",      // gray for "all"
  baseAlpha: "rgba(140,140,140,0.20)",
  opusAlpha: "rgba(194,85,61,0.28)",     // COLORS.opus at low alpha
  gptAlpha:  "rgba(52,97,141,0.28)",     // COLORS.gpt at low alpha
  geminiAlpha: "rgba(46,154,122,0.28)",  // COLORS.gemini at low alpha
};

function scatterDotColor(modelKey) {
  if (modelKey === "all") return SCATTER_DOT.baseAlpha;
  const v = vendorOfKey(modelKey);
  return SCATTER_DOT[v + "Alpha"];
}

function scatterLineColor(modelKey) {
  if (modelKey === "all") return "#1f1f1f";
  const v = vendorOfKey(modelKey);
  return COLORS[v];
}

// Marker fill for the binned-mean dots is a darker variant of the
// trend-line color so the dot reads as a distinct point against the
// line and the dense cloud beneath it.
function scatterMarkerFillColor(modelKey) {
  if (modelKey === "all") return "#000000";
  const v = vendorOfKey(modelKey);
  return { opus: "#7a3525", gpt: "#1f3a55", gemini: "#1d634e" }[v];
}

// OLS regression of AI score on human score across all per-review
// scatter points. Returns {b, a, r}: slope, intercept, Pearson r.
// Slope b < 1 means AI compresses (less response per unit of human);
// intercept a > 0 means AI is on average more lenient than humans.
function computeScatterOLS(points) {
  const n = points.length;
  if (n < 2) return { b: NaN, a: NaN, r: NaN };
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (const p of points) {
    sx += p.h;  sy += p.a;
    sxx += p.h * p.h;  syy += p.a * p.a;  sxy += p.h * p.a;
  }
  const mx = sx / n, my = sy / n;
  const varX = sxx / n - mx * mx;
  const varY = syy / n - my * my;
  const cov  = sxy / n - mx * my;
  const b = cov / varX;
  const a = my - b * mx;
  const r = cov / Math.sqrt(varX * varY);
  return { b, a, r };
}

// Custom interaction mode for the scatter chart: only the binned-mean
// dataset (index 2) participates in hit-testing. Without this, the
// default "nearest" mode picks a cloud dot first and the tooltip
// filter silently drops it — so hovering near the marker shows
// nothing. Hit threshold is the element's own radius + hitRadius
// (same convention as Chart.js's built-in nearest mode).
Chart.Interaction.modes.binMeanOnly = function (chart, event, options, useFinalPosition) {
  const position = Chart.helpers.getRelativePosition(event, chart);
  const meta = chart.getDatasetMeta(2);
  if (!meta || meta.hidden) return [];
  let nearest = null;
  let minDist = Infinity;
  for (let i = 0; i < meta.data.length; i++) {
    const element = meta.data[i];
    if (!element || element.skip) continue;
    const center = element.getCenterPoint(useFinalPosition);
    const dx = center.x - position.x;
    const dy = center.y - position.y;
    const dist = Math.hypot(dx, dy);
    const opts = element.options || {};
    const hitR = (opts.radius || 0) + (opts.hitRadius || 0);
    if (dist <= hitR && dist < minDist) {
      minDist = dist;
      nearest = { datasetIndex: 2, index: i, element };
    }
  }
  return nearest ? [nearest] : [];
};

const chartScatter = new Chart(document.getElementById("chart-scatter"), {
  type: "scatter",
  data: {
    datasets: [
      // 0: dots (one per paper), populated on fetch
      {
        label: "Papers",
        type: "scatter",
        data: [],
        backgroundColor: SCATTER_DOT.baseAlpha,
        borderColor: "transparent",
        pointRadius: 2.6,
        pointHoverRadius: 5,
      },
      // 1: theoretical best-fit line. Represents the "variance-matched
      // oracle" — an AI that (a) achieves the maximum-possible
      // correlation with a single human (= sqrt(r_HH), since human
      // scores carry only r_HH worth of latent-quality signal) AND
      // (b) spreads its scores across the full 1-5 range the way
      // humans do (sd(AI) = sd(h)). Under both conditions, the
      // regression slope equals sqrt(r_HH); the intercept is set so
      // the line passes through (mean_h, mean_h) — i.e., a perfectly
      // calibrated oracle. Endpoints populated per-render.
      {
        label: "Theoretical best AI",
        type: "line",
        data: [],
        borderColor: "#888",
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
        showLine: true,
        fill: false,
      },
      // 2: binned conditional mean of AI given human. Filled with the
      // vendor color (set per-model in applyModelSelection) and ringed
      // with a white border so the dot reads cleanly against the dense
      // dot cloud underneath. The `order` value puts this dataset on
      // top of the scatter dots (lower `order` draws first, higher
      // draws last); a large pointHitRadius makes the tooltip activate
      // without requiring the cursor to land on the 4 px center.
      {
        label: "AI mean per human-score bin",
        type: "line",
        data: [],
        borderColor: "#1f1f1f",
        borderWidth: 2,
        pointRadius: 4.5,
        pointHoverRadius: 7,
        pointHitRadius: 18,
        pointBackgroundColor: "#000000",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        showLine: true,
        fill: false,
        tension: 0.05,
        // Force this dataset to draw last (foreground). In Chart.js v4,
        // higher `order` draws later, so this sits on top of the dot
        // cloud (order 0).
        order: 100,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600, easing: "easeOutCubic" },
    // Custom mode restricts hit-testing to the binned-mean dataset, so
    // hovering anywhere in a ~40 px area around a marker activates its
    // tooltip — cloud dots no longer compete for "nearest" and then
    // get filtered out.
    interaction: { mode: "binMeanOnly", intersect: false },
    layout: { padding: { top: 8, right: 14, bottom: 4, left: 4 } },
    plugins: {
      olsAnnotation: { blocks: [] },
      legend: {
        position: "top", align: "end",
        labels: {
          padding: 12,
          font: { size: 11 },
          usePointStyle: true,
          // Small boxHeight shrinks the "Human reviews" circle swatch
          // without truncating the line-style swatches (which use
          // boxWidth for length).
          boxWidth: 24,
          boxHeight: 5,
          generateLabels: (chart) => {
            const dotDs = chart.data.datasets[0];
            const lineDs = chart.data.datasets[2];
            return [
              {
                text: "Human reviews",
                fillStyle: dotDs.backgroundColor,
                strokeStyle: dotDs.backgroundColor,
                lineWidth: 0,
                pointStyle: "circle",
                hidden: false,
                datasetIndex: 0,
              },
              {
                text: "AI mean per bin",
                fillStyle: lineDs.borderColor,
                strokeStyle: lineDs.borderColor,
                lineWidth: 2,
                pointStyle: "line",
                hidden: false,
                datasetIndex: 2,
              },
            ];
          },
        },
        onClick: () => {},   // these aren't real toggleable series
      },
      tooltip: {
        backgroundColor: "rgba(20,20,20,0.84)",
        padding: 10,
        callbacks: {
          title: () => "",
          label: (item) => {
            if (item.datasetIndex === 2) {
              return `Bin centered at ${item.parsed.x.toFixed(2)}: AI mean = ${item.parsed.y.toFixed(2)}`;
            }
            return null;
          },
        },
        // Only show tooltips for the binned-mean line. The dots are
        // jittered for visibility, so showing per-dot coordinates would
        // be misleading. The y=x reference line also doesn't need one.
        filter: (item) => item.datasetIndex === 2,
      },
    },
    scales: {
      x: {
        type: "linear",
        min: 0.6, max: 5.4,
        // Chart.js's auto-tick generator drops 1 and 5 because they
        // sit too close to the boundary values (0.6, 5.4). Force the
        // exact tick list so all five integer labels render at every
        // chart width.
        afterBuildTicks: (axis) => {
          axis.ticks = [1, 2, 3, 4, 5].map((v) => ({ value: v }));
        },
        ticks: {
          autoSkip: false,
          callback: (v) => v,
          color: "#444",
          font: { size: 11 },
        },
        grid: { display: false },
        border: { color: "#bbb" },
        title: {
          display: true,
          text: "Human score",
          padding: 6,
          color: "#666",
          font: { size: 11 },
        },
      },
      y: {
        type: "linear",
        // Extend the upper bound past the data so the OLS annotation
        // in the top-left has clean white space and doesn't sit on
        // top of dots.
        min: 0.6, max: 6.0,
        afterBuildTicks: (axis) => {
          axis.ticks = [1, 2, 3, 4, 5].map((v) => ({ value: v }));
        },
        ticks: {
          autoSkip: false,
          callback: (v) => v,
          color: "#444",
          font: { size: 11 },
        },
        grid: { display: false },
        border: { color: "#bbb" },
        title: {
          display: true, text: "AI score", padding: 6,
          color: "#666", font: { size: 11 },
        },
      },
    },
  },
});

// Fetch scatter data, then render the initial selection
fetch("scatter_data.json")
  .then(r => r.json())
  .then(data => {
    SCATTER_DATA = data;
    applyModelSelection(currentSelection);
  })
  .catch(err => {
    console.error("Failed to load scatter_data.json:", err);
  });

// ============================================================
// Predictive-edge bar chart (paired bars by score region).
// One bar pair per region: |beta_H| (human reviewer) and |beta_AI|
// (AI score) from a Poisson PML regression of citations on both,
// fit separately within each region. Source data is
// predictive_edge_data.json. The chart reacts to the same model
// picker as the histogram and scatter.
// ============================================================

let PREDICTIVE_DATA = null;
// Side store of the current model's bin metadata, indexed by bin
// position. Kept alongside the chart so the tooltip callback can read
// signed beta + SE without putting non-numeric values into Chart.js's
// data array (which would interfere with bar rendering).
let PREDICTIVE_CURRENT_BINS = null;

const PRED_HUMAN_COLOR = "#333333";
function predAiColorFor(modelKey) {
  if (modelKey === "all") return "#9a9a9a";
  return COLORS[vendorOfKey(modelKey)];
}

const chartPredictive = new Chart(document.getElementById("chart-predictive"), {
  type: "bar",
  data: {
    labels: [
      ["Top tail", "(mean ≤ 1.5)"],
      ["Middle",   "(1.5 < mean < 4.0)"],
      ["Bottom tail", "(mean ≥ 4.0)"],
    ],
    datasets: [
      {
        label: "Human reviewer",
        data: [0, 0, 0],
        backgroundColor: PRED_HUMAN_COLOR,
        borderColor: PRED_HUMAN_COLOR,
        borderWidth: 0,
        borderRadius: 2,
        categoryPercentage: 0.72,
        barPercentage: 0.85,
      },
      {
        label: "AI",
        data: [0, 0, 0],
        backgroundColor: "#9a9a9a",
        borderColor: "#9a9a9a",
        borderWidth: 0,
        borderRadius: 2,
        categoryPercentage: 0.72,
        barPercentage: 0.85,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 600, easing: "easeOutCubic" },
    layout: { padding: { top: 12, right: 14, bottom: 4, left: 4 } },
    plugins: {
      legend: {
        position: "top", align: "end",
        labels: {
          usePointStyle: true,
          boxWidth: 10, boxHeight: 10, padding: 14,
          font: { size: 11 }, color: "#333",
        },
        // Click does nothing — these series aren't user-toggleable.
        onClick: () => {},
      },
      tooltip: {
        backgroundColor: "rgba(20,20,20,0.84)",
        padding: 10,
        callbacks: {
          title: (items) => {
            if (!items.length) return "";
            const lbl = items[0].label;
            return Array.isArray(lbl) ? lbl.join(" ") : String(lbl);
          },
          label: (item) => {
            const ds = item.dataset;
            const i  = item.dataIndex;
            const bin = PREDICTIVE_CURRENT_BINS && PREDICTIVE_CURRENT_BINS[i];
            if (!bin) {
              return `${ds.label}: |β| = ${Number(item.parsed.y).toFixed(3)}`;
            }
            const isHuman = ds.label === "Human reviewer";
            const beta = isHuman ? bin.beta_h : bin.beta_ai;
            const se   = isHuman ? bin.se_h   : bin.se_ai;
            if (beta === null || beta === undefined) {
              return `${ds.label}: not estimated`;
            }
            const sign = beta >= 0 ? "+" : "−";
            const m = Math.abs(beta).toFixed(3);
            const seStr = (se !== null && se !== undefined)
              ? `  (SE ${se.toFixed(3)})` : "";
            return `${ds.label}: β = ${sign}${m}${seStr}`;
          },
          afterBody: (items) => {
            if (!items.length) return [];
            const i = items[0].dataIndex;
            const bin = PREDICTIVE_CURRENT_BINS && PREDICTIVE_CURRENT_BINS[i];
            return bin ? [`n = ${bin.n_pap} papers`] : [];
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: "#bbb" },
        ticks: {
          color: "#666",
          font: { size: 10.5 },
          autoSkip: false,
          maxRotation: 0,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#eee", drawBorder: false },
        border: { color: "#bbb" },
        ticks: { color: "#444", font: { size: 10 } },
        title: {
          display: true,
          text: "Citation predictive power",
          padding: 8,
          color: "#666",
          font: { size: 10.5 },
        },
      },
    },
  },
});

function applyPredictiveSelection(modelKey) {
  if (!PREDICTIVE_DATA || !PREDICTIVE_DATA[modelKey]) return;
  const bins = PREDICTIVE_DATA[modelKey].bins;
  PREDICTIVE_CURRENT_BINS = bins;
  const dsH = chartPredictive.data.datasets[0];
  const dsA = chartPredictive.data.datasets[1];
  dsH.data = bins.map((b) =>
    b.beta_h === null || b.beta_h === undefined ? 0 : Math.abs(b.beta_h));
  dsA.data = bins.map((b) =>
    b.beta_ai === null || b.beta_ai === undefined ? 0 : Math.abs(b.beta_ai));
  const aiColor = predAiColorFor(modelKey);
  dsA.backgroundColor = aiColor;
  dsA.borderColor = aiColor;
  chartPredictive.update();

  const sub = document.getElementById("predictive-subtitle");
  if (sub) {
    const label = MODEL_LABELS[modelKey];
    sub.textContent = (modelKey === "all")
      ? "All-model average"
      : label;
  }
}

fetch("predictive_edge_data.json")
  .then(r => r.json())
  .then(data => {
    PREDICTIVE_DATA = data;
    applyPredictiveSelection(currentSelection);
  })
  .catch(err => {
    console.error("Failed to load predictive_edge_data.json:", err);
  });

// ============================================================
// Belt-and-suspenders: re-size every chart on window resize.
// Chart.js v4 already uses ResizeObserver, but breakpoint changes that
// move figures between 1- and 2-column layouts can leave a chart at the
// previous (larger) buffer size. A debounced resize() forces a redraw
// at the current container dimensions.
// ============================================================
let _resizeDebounce;
window.addEventListener("resize", () => {
  clearTimeout(_resizeDebounce);
  _resizeDebounce = setTimeout(() => {
    const charts = [chartL1, chartCorr, chartPred, chartHist, chartScatter, chartPredictive];
    for (const c of charts) {
      if (c && typeof c.resize === "function") {
        try { c.resize(); } catch (_) { /* noop */ }
      }
    }
  }, 120);
});

// ============================================================
// Dropdown wiring
// ============================================================

function vendorOf(modelKey) {
  // "opus" = the Anthropic lineage; Fable (Mythos-class) joins it.
  if (modelKey.startsWith("opus"))   return "opus";
  if (modelKey.startsWith("fable"))  return "opus";
  if (modelKey.startsWith("mythos")) return "opus";
  if (modelKey.startsWith("gpt"))    return "gpt";
  if (modelKey.startsWith("gemini")) return "gemini";
  return null;
}

function aiBarColorFor(modelKey) {
  if (modelKey === "all") return COLORS.opus;  // arbitrary; "average" is gray-ish
  const v = vendorOf(modelKey);
  return COLORS[v];
}

function applyModelSelection(modelKey) {
  const label = MODEL_LABELS[modelKey];
  currentSelection = modelKey;

  // If a specific vendor is now selected, make sure that vendor's
  // series is visible everywhere (un-hide if it had been toggled off
  // via the legend). All three trend charts now have a uniform 3-
  // dataset layout (opus=0, gpt=1, gemini=2).
  const vendor = vendorOfKey(modelKey);
  if (vendor) {
    const dsIdx = { opus: 0, gpt: 1, gemini: 2 }[vendor];
    for (const chart of [chartL1, chartCorr, chartPred]) {
      if (!chart.isDatasetVisible(dsIdx)) {
        chart.setDatasetVisibility(dsIdx, true);
      }
    }
  }

  // Top charts: highlight the selected point (smooth transition)
  applyHighlight(modelKey);

  // Histogram: single AI dataset; swap data + color to vendor's
  const histDs = chartHist.data.datasets[0];
  histDs.data = FIG_DATA.models[modelKey].hist;
  histDs.label = "AI: " + label;
  const aiColor = modelKey === "all" ? "#9a9a9a" : aiBarColorFor(modelKey);
  histDs.backgroundColor = aiColor;
  histDs.borderColor = aiColor;
  chartHist.update();

  // Scatter: swap dot cloud + binned mean for the selected model
  if (SCATTER_DATA && SCATTER_DATA[modelKey]) {
    const dotsDs   = chartScatter.data.datasets[0];
    const theoryDs = chartScatter.data.datasets[1];
    const lineDs   = chartScatter.data.datasets[2];
    const points = SCATTER_DATA[modelKey].points;
    dotsDs.data = jitteredFor(modelKey);
    dotsDs.backgroundColor = scatterDotColor(modelKey);
    lineDs.data = SCATTER_DATA[modelKey].binned.map(p => ({ x: p.h, y: p.a }));
    lineDs.borderColor = scatterLineColor(modelKey);
    lineDs.pointBackgroundColor = scatterMarkerFillColor(modelKey);

    // Theoretical best-fit line for a variance-matched oracle AI —
    // achieves max correlation sqrt(r_HH) AND spreads scores across
    // the full 1-5 range (sd(AI) = sd(h)):
    //   slope     = sqrt(r_HH)
    //   intercept = (1 - sqrt(r_HH)) * mean_h
    // Line passes through (mean_h, mean_h) — a perfectly calibrated
    // oracle. mean_h is computed from the observed h's (same across
    // models).
    const meanH = points.reduce((s, p) => s + p.h, 0) / points.length;
    const theorySlope = Math.sqrt(H2H_R);
    const theoryIntercept = (1 - theorySlope) * meanH;
    theoryDs.data = [
      { x: 1, y: theorySlope * 1 + theoryIntercept },
      { x: 5, y: theorySlope * 5 + theoryIntercept },
    ];

    // Inside-the-chart annotations: actual model's OLS at the top-left
    // (tinted in the binned-mean line color); variance-matched-oracle
    // ceiling at the bottom-right (gray, matching the dashed line).
    // Putting the two blocks in different rows means they no longer
    // compete for the same horizontal space, so the right block stays
    // visible at every chart width. The bottom-right plot region is
    // mostly empty (high human score + low AI score is rare), so the
    // annotation lands in clean space.
    const { b, a, r } = computeScatterOLS(points);
    const sign = a >= 0 ? "+" : "−";
    const theorySign = theoryIntercept >= 0 ? "+" : "−";
    chartScatter.options.plugins.olsAnnotation.blocks = [
      {
        align: "left",
        vAlign: "top",
        color: scatterLineColor(modelKey),
        lines: [
          `AI = ${b.toFixed(2)} · Human ${sign} ${Math.abs(a).toFixed(2)}`,
          `Correlation = ${r.toFixed(2)}`,
        ],
      },
      {
        align: "right",
        vAlign: "bottom",
        color: "#888",
        lines: [
          `Best possible AI = ${theorySlope.toFixed(2)} · Human ${theorySign} ${Math.abs(theoryIntercept).toFixed(2)}`,
          `Theoretical max correlation = ${theorySlope.toFixed(2)}`,
        ],
      },
    ];
    chartScatter.update();
  }

  // Predictive-edge chart: paired bars by score region
  applyPredictiveSelection(modelKey);

  // Section 1's inline eyebrow updates based on selection.
  const blockTitle = document.getElementById("drilldown-title");
  if (blockTitle) {
    if (modelKey === "all") {
      blockTitle.textContent = "Findings 1–3 · Look across all models";
    } else {
      const released = MODEL_RELEASE_DATES[modelKey];
      const run = MODEL_RUN_DATES[modelKey];
      const parts = [];
      if (released) parts.push(`released ${released}`);
      if (run) parts.push(`run ${run}`);
      const suffix = parts.length ? ` (${parts.join(", ")})` : "";
      blockTitle.textContent = `Findings 1–3 · Look inside ${label}${suffix}`;
    }
  }

  // Per-figure subtitles
  const histSub    = document.getElementById("hist-subtitle");
  const scatterSub = document.getElementById("scatter-subtitle");
  if (histSub) histSub.textContent = (modelKey === "all")
    ? "All-model average vs human reference"
    : `${label} vs human reference`;
  if (scatterSub) scatterSub.textContent = (modelKey === "all")
    ? "Each paper scored by two humans and all AI models (averaged)"
    : `Each paper scored by two humans and ${label}`;
}

// Two synced model pickers — one at the top (Section 1, Findings 1-3)
// and one with the trend block (Section 2, Finding 4). Changing either
// mirrors the value into the other and re-runs applyModelSelection.
//
// A third picker UI lives in the figures-sidebar (one row per model).
// It hovers to preview and clicks to lock/unlock; it shares
// `lockedSelection` and `selectModel` below.
const modelPickers = [
  document.getElementById("model-select"),
  document.getElementById("model-select-2"),
].filter(Boolean);

// "lockedSelection" is the user's committed choice (via dropdown or
// sidebar click). `currentSelection` (inside applyModelSelection)
// tracks the displayed model, which can temporarily diverge during a
// sidebar hover preview before reverting on mouseleave.
let lockedSelection = "all";

const sidebarList = document.querySelector(".models-side-list");
const sidebarRows = Array.from(
  document.querySelectorAll(".models-side-list li.model-row[data-model]")
);
const sidebarIndicator = document.querySelector(".model-row-indicator");

function positionSidebarIndicator(modelKey) {
  if (!sidebarIndicator || !sidebarList) return;
  const selectedRow = sidebarRows.find((r) => r.dataset.model === modelKey);
  if (!selectedRow) {
    sidebarIndicator.classList.remove("visible");
    return;
  }
  // The indicator sits inside the list and scrolls with it, so its
  // offset is measured in the list's own coordinates (+ scrollTop).
  const listRect = sidebarList.getBoundingClientRect();
  const rowRect = selectedRow.getBoundingClientRect();
  const wasVisible = sidebarIndicator.classList.contains("visible");
  // First time becoming visible: pin position without transitioning,
  // then fade in. Otherwise let CSS transition the slide.
  if (!wasVisible) {
    const prev = sidebarIndicator.style.transition;
    sidebarIndicator.style.transition = "none";
    sidebarIndicator.style.transform = `translateY(${rowRect.top - listRect.top + sidebarList.scrollTop}px)`;
    sidebarIndicator.style.height = `${rowRect.height}px`;
    // Force a reflow before re-enabling transitions.
    void sidebarIndicator.offsetHeight;
    sidebarIndicator.style.transition = prev;
    sidebarIndicator.classList.add("visible");
  } else {
    sidebarIndicator.style.transform = `translateY(${rowRect.top - listRect.top + sidebarList.scrollTop}px)`;
    sidebarIndicator.style.height = `${rowRect.height}px`;
  }
}

// On desktop the list scrolls inside the sticky sidebar when it is
// taller than the window (styles.css, "Scrollable model list"). These
// classes turn on a fade at whichever edge has more rows beyond it.
function updateSidebarScrollHints() {
  if (!sidebarList) return;
  const max = sidebarList.scrollHeight - sidebarList.clientHeight;
  sidebarList.classList.toggle("more-above", max > 1 && sidebarList.scrollTop > 1);
  sidebarList.classList.toggle("more-below", max > 1 && sidebarList.scrollTop < max - 1);
}

// A model picked from a dropdown may be scrolled out of the list.
// Scroll the list (never the page) just far enough to show its row,
// clear of the edge fade.
function revealSidebarRow(row) {
  if (!sidebarList || sidebarList.scrollHeight <= sidebarList.clientHeight + 1) return;
  const pad = 44;
  const top = row.offsetTop;
  const bottom = top + row.offsetHeight;
  let target = null;
  if (top - pad < sidebarList.scrollTop) {
    target = Math.max(0, top - pad);
  } else if (bottom + pad > sidebarList.scrollTop + sidebarList.clientHeight) {
    target = bottom + pad - sidebarList.clientHeight;
  }
  if (target !== null) sidebarList.scrollTo({ top: target, behavior: "smooth" });
}

function syncSidebarSelected(modelKey) {
  let selectedRow = null;
  for (const row of sidebarRows) {
    if (row.dataset.model === modelKey) {
      row.classList.add("selected");
      selectedRow = row;
    } else {
      row.classList.remove("selected");
    }
  }
  positionSidebarIndicator(modelKey);
  if (selectedRow) revealSidebarRow(selectedRow);
}

// Pulse a dropdown briefly so the user sees the sync rather than a
// silent text swap. Re-trigger by toggling the class off then on so
// rapid successive syncs still animate each time.
function pulsePicker(picker) {
  picker.classList.remove("just-synced");
  // Force reflow so re-adding the class restarts the animation.
  void picker.offsetWidth;
  picker.classList.add("just-synced");
}

function selectModel(value, opts) {
  opts = opts || {};
  lockedSelection = value;
  for (const p of modelPickers) {
    if (p.value !== value) {
      p.value = value;
      // The picker the user just changed doesn't need a pulse — they
      // saw their own action. Pulse only the partner picker(s).
      if (p !== opts.source) pulsePicker(p);
    } else if (opts.source && p === opts.source) {
      // Same value, originated here: no pulse needed.
    } else if (!opts.source) {
      // Triggered from outside the dropdowns (e.g. sidebar): pulse
      // every dropdown whose value would be the new value so the
      // sync is visible everywhere.
      pulsePicker(p);
    }
  }
  applyModelSelection(value);
  syncSidebarSelected(value);
}

for (const picker of modelPickers) {
  picker.addEventListener("change", (e) => {
    selectModel(e.target.value, { source: e.target });
    // Drop focus so the dropdown leaves the focus state.
    e.target.blur();
    // Also suppress :hover until the next real mousemove — see CSS
    // comment for why this is needed.
    const target = e.target;
    target.classList.add("suppress-hover");
    const clearSuppress = () => {
      target.classList.remove("suppress-hover");
      document.removeEventListener("mousemove", clearSuppress);
    };
    document.addEventListener("mousemove", clearSuppress);
  });
}

// Sidebar row interactions: hover previews the model in the charts;
// mouseleave reverts to the locked selection; click locks it (or
// unlocks if clicking the already-locked row, reverting to "all").
//
// The mouseleave-revert is deferred ~60 ms so that sweeping the mouse
// from one row to the next cancels the revert before any visible
// flash to the locked model.
let revertTimer = null;
function cancelRevert() {
  if (revertTimer !== null) {
    clearTimeout(revertTimer);
    revertTimer = null;
  }
}

for (const row of sidebarRows) {
  const model = row.dataset.model;
  row.addEventListener("mouseenter", () => {
    cancelRevert();
    if (currentSelection !== model) applyModelSelection(model);
  });
  row.addEventListener("mouseleave", () => {
    cancelRevert();
    revertTimer = setTimeout(() => {
      revertTimer = null;
      if (currentSelection !== lockedSelection) {
        applyModelSelection(lockedSelection);
      }
    }, 60);
  });
  row.addEventListener("click", () => {
    cancelRevert();
    if (lockedSelection === model) {
      selectModel("all");
    } else {
      selectModel(model);
    }
  });
}

// Initialize state
applyModelSelection("all");
syncSidebarSelected("all");
if (sidebarList) {
  sidebarList.addEventListener("scroll", updateSidebarScrollHints, { passive: true });
  window.addEventListener("load", updateSidebarScrollHints);
  // The list's height follows the window (and the fonts, and the zoom),
  // so re-check whenever its box changes size.
  if (window.ResizeObserver) {
    new ResizeObserver(updateSidebarScrollHints).observe(sidebarList);
  }
  updateSidebarScrollHints();
}

// Findings "+ details" / "− details" expand-collapse toggles. Each
// button has an aria-controls pointing at the corresponding details
// div; click flips the hidden attribute and the aria-expanded state.
document.querySelectorAll(".finding-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("aria-controls");
    const target = document.getElementById(targetId);
    if (!target) return;
    const expanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!expanded));
    target.hidden = expanded;
    btn.textContent = expanded ? "+ details" : "− details";
  });
});

// Measure-then-position each finding's tools so all three layout rules
// hold simultaneously: (1) claim text uses the full container width;
// (2) tools are flush against the right edge; (3) tools sit on the
// claim's last line unless that line is too full to fit them, in
// which case they drop to a new line below — still right-aligned.
function positionLeadTools(lead) {
  const claim = lead.querySelector(".finding-claim");
  const tools = lead.querySelector(".lead-tools");
  if (!claim || !tools) return;

  // Step 0: reset to natural inline state so we can measure cleanly.
  tools.style.position = "";
  tools.style.right = "";
  tools.style.top = "";
  tools.style.display = "";
  lead.style.paddingBottom = "";
  void lead.offsetHeight;

  // Step 1: measure the tools' natural inline-flex box.
  const toolsRect = tools.getBoundingClientRect();
  const toolsWidth = toolsRect.width;
  const toolsHeight = toolsRect.height;

  // Step 2: hide the tools and measure the claim's natural last line
  // (with no inline element competing for space on that line).
  tools.style.display = "none";
  void lead.offsetHeight;
  const claimRects = claim.getClientRects();
  if (claimRects.length === 0) {
    tools.style.display = "";
    return;
  }
  const lastLine = claimRects[claimRects.length - 1];
  const leadRect = lead.getBoundingClientRect();
  const spaceAfter = leadRect.right - lastLine.right;

  // Step 3: position tools absolutely, either at right of last line
  // or right-aligned on a new line below the claim.
  tools.style.display = "";
  tools.style.position = "absolute";
  tools.style.right = "0";

  // Visual breathing room between the claim's last word and the tools
  // when they share a line. A small margin keeps them from touching.
  const sameLineMargin = 14;
  if (spaceAfter >= toolsWidth + sameLineMargin) {
    // Fits on the claim's last line.
    tools.style.top = `${lastLine.top - leadRect.top}px`;
  } else {
    // No room — drop tools to a new line below the claim, right-aligned.
    tools.style.top = `${lastLine.bottom - leadRect.top}px`;
    lead.style.paddingBottom = `${toolsHeight}px`;
  }
}

function positionAllLeadTools() {
  document.querySelectorAll(".finding-lead").forEach(positionLeadTools);
}

positionAllLeadTools();

// Fonts can finish loading after the first sync, which re-wraps the
// claim text — re-run once they're ready so the position is correct.
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    positionAllLeadTools();
  });
}

window.addEventListener("resize", () => {
  positionAllLeadTools();
  // Re-anchor the sidebar indicator to the (possibly moved) selected row.
  if (lockedSelection && lockedSelection !== "all") {
    positionSidebarIndicator(lockedSelection);
  }
  updateSidebarScrollHints();
});

// DEAD CODE — CURRENTLY UNUSED (kept as fallback). The date-pill pager
// below drove the findings block until 2026-07-10, when the findings
// section moved to a two-block design (frozen core findings + an
// append-only release log in plain markup, no JS). The function guards
// on the old markup and no-ops when absent. Restore the .findings-pages
// / .finding-pills markup to reactivate.
//
// Paged, date-pill findings. The findings block holds one .findings-page
// per dated update. We generate a pill per page (so the author never
// maintains a pill list by hand), show the page named by
// .findings-pages[data-default-date] first, and swap on click. Proper
// tablist semantics: pills are role=tab, pages role=tabpanel, linked by
// id. Adding a finding = appending a .findings-page; nothing here or in
// the markup above needs editing.
(function initFindingPages() {
  const wrap = document.querySelector(".findings-pages");
  const pillRow = document.querySelector(".finding-pills");
  if (!wrap || !pillRow) return;
  const pages = Array.from(wrap.querySelectorAll(":scope > .findings-page"));
  if (!pages.length) return;

  const defaultDate = wrap.getAttribute("data-default-date");
  let current = pages.findIndex(
    (p) => p.getAttribute("data-date") === defaultDate
  );
  if (current < 0) current = 0;

  pillRow.setAttribute("role", "tablist");
  pillRow.setAttribute("aria-label", "Findings by date");

  const pills = pages.map((page, i) => {
    const label = page.getAttribute("data-date") || "";
    const iso = page.getAttribute("data-iso") || "";
    if (!page.id) page.id = `findings-page-${i}`;
    const tabId = `${page.id}-tab`;

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "finding-pill";
    pill.id = tabId;
    pill.setAttribute("role", "tab");
    pill.setAttribute("aria-controls", page.id);
    pill.innerHTML = iso ? `<time datetime="${iso}">${label}</time>` : label;
    pill.addEventListener("click", () => select(i, false));

    page.setAttribute("role", "tabpanel");
    page.setAttribute("aria-labelledby", tabId);
    page.setAttribute("tabindex", "0");

    pillRow.appendChild(pill);
    return pill;
  });

  function select(idx, focus) {
    current = idx;
    pages.forEach((page, i) => {
      const on = i === idx;
      page.hidden = !on;
      pills[i].setAttribute("aria-selected", String(on));
      pills[i].tabIndex = on ? 0 : -1;
    });
    if (focus) pills[idx].focus();
    // Lead tools were measured while their page was hidden (zero-size
    // rects), so re-run the positioner for the now-visible page.
    positionAllLeadTools();
  }

  pillRow.addEventListener("keydown", (e) => {
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown")
      next = (current + 1) % pills.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = (current - 1 + pills.length) % pills.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = pills.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  });

  wrap.classList.add("js-ready");
  select(current, false);
})();

// ============================================================
// Findings / Release-log tabs (one-block design, 2026-07-10).
// The two h2-style header labels switch the visible panel in a
// single slot, so the lede/findings grid keeps its balance (the
// earlier stacked release log left a large blank space in the
// lede column). Proper tablist semantics; arrow keys supported.
(function initFindingsTabs() {
  const tabs = Array.from(document.querySelectorAll(".findings-tab"));
  if (!tabs.length) return;
  const panels = tabs.map((t) =>
    document.getElementById(t.getAttribute("aria-controls"))
  );

  function select(idx, focus) {
    tabs.forEach((tab, i) => {
      const on = i === idx;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (panels[i]) panels[i].hidden = !on;
    });
    if (focus) tabs[idx].focus();
    // Lead tools measured while hidden have zero-size rects; re-run
    // the positioner for whichever panel is now visible.
    if (typeof positionAllLeadTools === "function") positionAllLeadTools();
  }

  tabs.forEach((tab, i) => tab.addEventListener("click", () => select(i, false)));

  document.querySelector(".findings-tabs").addEventListener("keydown", (e) => {
    const cur = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % tabs.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (cur - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  });
})();
