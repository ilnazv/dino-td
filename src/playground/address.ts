/** Where the Playground's camera is. Angles are in degrees. */
export interface CameraState {
  /** Around the model, or null for the game's angle. */
  readonly angle: { readonly turn: number; readonly tilt: number } | null;
  readonly zoom: number;
}

export interface Address {
  /** The id of the model on show. */
  readonly show: string | null;
  readonly camera: CameraState;
  /** Whether the model moves, if it can. */
  readonly moving: boolean;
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
    camera: {
      angle: turn === null || tilt === null ? null : { turn, tilt },
      zoom: number('zoom') ?? 1,
    },
    moving: params.get('move') === '1',
  };
}

export function writeAddress({ show, camera: { angle, zoom }, moving }: Address): string {
  const params = new URLSearchParams();
  if (show) params.set('show', show);
  if (angle) {
    params.set('turn', angle.turn.toFixed(1));
    params.set('tilt', angle.tilt.toFixed(1));
  }
  params.set('zoom', zoom.toFixed(2));
  if (moving) params.set('move', '1');
  return `?${params}`;
}
