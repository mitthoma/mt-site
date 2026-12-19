// Which piece each song gets. A song not listed here gets Sentient's.

import type { Piece } from '../kit';
import { deathsEnd } from './deaths-end';
import { neocortex } from './neocortex';
import { sentient } from './sentient';
import { terminal } from './terminal';

const PIECES: Record<string, () => Piece> = {
  Sentient: sentient,
  Neocortex: neocortex,
  Terminal: terminal,
  "Death's End": deathsEnd,
};

export function pieceFor(title: string): Piece {
  return (PIECES[title] ?? sentient)();
}
