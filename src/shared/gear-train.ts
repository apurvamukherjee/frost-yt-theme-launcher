const TAU = Math.PI * 2;

/** How far wheel B has turned when A is at `turn`, with B standing at `way` from A and a tooth of each in a gap of the other. */
const meshed = (turn: number, a: number, b: number, way: number): number => way + Math.PI + Math.PI / b - ((turn - way) * a) / b;

/** Where the wheels stand around each other. */
export const WAY = { barrel: -1.02, third: 2.95, fourth: 1.75, escape: 0.55, balance: -0.2 };

/** How far each wheel has turned, `t` seconds into the day. */
export function train(t: number): { barrel: number; centre: number; third: number; fourth: number; escape: number } {
  const centre = (t / 3600) * TAU;
  const third = meshed(centre, 64, 8, WAY.third);
  const fourth = meshed(third, 60, 8, WAY.fourth);
  return { barrel: meshed(centre, 12, 72, WAY.barrel), centre, third, fourth, escape: meshed(fourth, 70, 7, WAY.escape) };
}
