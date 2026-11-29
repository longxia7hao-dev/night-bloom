// Points and slop are in CSS pixels, independent of stage scaling.
export function classifyPauseTap({ downPoint, upPoint, lampSpeedAtDown, tuning, swatOnControl, overControl = true }) {
  if (lampSpeedAtDown > tuning.swat.maxLampSpeed) return 'tooFast';
  if (!overControl || Math.hypot(upPoint.x - downPoint.x, upPoint.y - downPoint.y) > tuning.pause.tapSlopPx || swatOnControl) return 'swat';
  return 'pause';
}
