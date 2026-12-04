/**
 * The three project objects, built from points and lines (no models, no textures).
 *
 * How it works, in plain English:
 * - Each object fits in a box from -1 to 1, so the scene can place and size it over any
 *   empty spot on the page. The scene moves, scales and (when the visitor drags it)
 *   rotates the outer `group`; the object animates its own `inner` group.
 * - Mizan has three designs it can switch between: 15 rising trend lines (rates spread
 *   across the 0.24 to 0.49 °C per decade range in CONTENT.md, order illustrative), the
 *   step-vs-trend check (one illustrative record with a straight line in front and two levels
 *   jumping at 2001 behind), and a 20 x 20 grid of tests where 5% light up (a fair test's false alarms).
 *   Hovering its project row straightens the trend lines.
 * - The eye: an even shell of points (the white of the eye) around a hidden solid ball, so only
 *   the near side shows, never the back through the front. The iris is made of fine radial
 *   fibres with a crisp pupil edge and a ring at its rim, recomputed from the pupil size, so
 *   the pupil can widen or narrow a little (about ±30%). A small light reflection sits on the
 *   iris. The scene sets where it looks; the eye's shape never changes.
 * - Beyond the Streak has three designs: two bars (users +23%, bookings +8%), a stacked
 *   column of the three plan parts ($81M, $16M, $23M), and two lines that drift apart
 *   (+23% vs +8%). Hovering its row raises the bars.
 * - VeriSight AI (computers only) has three designs: a chest X-ray as a 3D ribcage (each rib an
 *   arc that curves round from the spine, with faint lungs inside and one small bright patch
 *   of suspected evidence), the model's 32 x 32 evidence map as a grid lifted where the
 *   evidence is strongest, and the recovery network's 520-64-32-10 layers as blocks of dots
 *   (one dot per unit). Hovering its row makes the ribcage take a breath.
 * - `setOpacity` lets the scene fade an object when it sits over text.
 * - Themes: every colour is written for the dark page. `setSceneTheme('frost')` cools every
 *   colour slightly toward ice blue (the hidden ball behind the eye keeps the page colour). The iris texture keeps its own colours.
 */

export type { EyeObject, SceneObject, SceneTheme } from './shapes/common';
export { setSceneTheme } from './shapes/common';
export { makeTrend } from './shapes/trend';
export { makeEye } from './shapes/eye';
export { makeBars } from './shapes/bars';
export { makeXray } from './shapes/xray';
