/** Where the Playground's camera is. Angles are in degrees. */
export interface CameraState {
  /** Around the model, or null for the game's angle. */
  readonly angle: { readonly turn: number; readonly tilt: number } | null;
  readonly zoom: number;
}

export interface Address {
  /** The id of the model on show. */
  readonly show: string | null;
  /** The name of its look, unless that is the first one. */
  readonly look: string | null;
  readonly camera: CameraState;
  /** The name of what the model is doing, or null when it stands still. */
  readonly action: string | null;
}

/** Reads what to show from the page's query string. Anything missing or broken gets a default. */
export function readAddress(query: string): Address {
  const params = new URLSearchParams(query);
  const number = (name: string): number | null => {
    const value = Number.parseFloat(params.get(name) ?? '');
    return Number.isFinite(value) ? value : null;
  };
  const turn = number('turn');
  const tilt = number('tilt');
  return {
    show: params.get('show'),
    look: params.get('look'),
    camera: {
      angle: turn === null || tilt === null ? null : { turn, tilt },
      zoom: number('zoom') ?? 1,
    },
    action: params.get('move'),
  };
}

export function writeAddress({ show, look, camera: { angle, zoom }, action }: Address): string {
  const params = new URLSearchParams();
  if (show) params.set('show', show);
  if (look) params.set('look', look);
  if (angle) {
    params.set('turn', angle.turn.toFixed(1));
    params.set('tilt', angle.tilt.toFixed(1));
  }
  params.set('zoom', zoom.toFixed(2));
  if (action) params.set('move', action);
  return `?${params}`;
}
