import { tuning } from './tuning.js';
// Collision anchor: centre of the pot in the 512×768 art, bottom aligned to SPEC §5.2.
export function getLayout(orientation) {
  const potBottom = orientation === 'landscape' ? 690 : 1210;
  const plantScale = orientation === 'landscape' ? tuning.presentation.plantScaleLandscape : tuning.presentation.plantScalePortrait;
  return { anchor: { x: orientation === 'landscape' ? 640 : 360, y: potBottom - 140 * plantScale }, potBottom, plantScale }; 
}
