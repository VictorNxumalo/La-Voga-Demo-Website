export type ReservationWindow = {
  start: Date;
  end: Date;
};

export function overlaps(a: ReservationWindow, b: ReservationWindow) {
  return a.start < b.end && b.start < a.end;
}
