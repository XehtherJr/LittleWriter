/* Shared room geometry now lives in the domain layer so behavior and rendering
 * cannot drift apart. This module remains the scene-facing import surface. */
export {
  ROOMS,
  HOME,
  roomAnchors,
  activityStations,
  travel,
  journey,
  restJourney,
  sceneJourney,
} from '../../core/rooms.js';