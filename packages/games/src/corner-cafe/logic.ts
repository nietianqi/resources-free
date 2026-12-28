import type { Random } from '@gp/game-sdk';

export const DAYS = 14;
export const RENT = 15;
export const START_CASH = 80;
export const PRICES = [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];
export const CUPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200];
export const FLYERS = [0, 1, 2, 3];
export const FLYER_COST = 12;
export type Weather = 'rain' | 'mild' | 'sun';
export type UpgradeName = 'machine' | 'terrace' | 'cake';
export const UPGRADES: Record<UpgradeName, number> = { machine: 90, terrace: 140, cake: 180 };

export interface Plan { price: number; cups: number; flyers: number }
export interface Report { weather: Weather; wanted: number; sold: number; income: number; costs: number; mood: number }
export interface State { day: number; cash: number; mood: number; forecast: Weather; owned: UpgradeName[]; plan: Plan; report: Report | null }

const draw = (random: Random): Weather => {
  const roll = random();
  return roll < 0.28 ? 'rain' : roll < 0.68 ? 'mild' : 'sun';
};
export const create = (random: Random): State => ({
  day: 1, cash: START_CASH, mood: 50, forecast: draw(random), owned: [], plan: { price: 3, cups: 30, flyers: 0 }, report: null,
});

/** What a cup costs to make. The good machine wastes less. */
export const cupCost = (state: Pick<State, 'owned'>): number => (state.owned.includes('machine') ? 0.6 : 1);
export const planCost = (state: State): number => state.plan.cups * cupCost(state) + state.plan.flyers * FLYER_COST;
export const canOpen = (state: State): boolean => state.day <= DAYS && planCost(state) <= state.cash;

/** Guests who want a cup, before chance is added. */
export function demand(state: State, weather: Weather): number {
  const { price, flyers } = state.plan;
  const sky = weather === 'sun' ? (state.owned.includes('terrace') ? 2.1 : 1.45) : weather === 'mild' ? (state.owned.includes('terrace') ? 1.2 : 1) : 0.6;
  // With cake on the counter people accept a higher price.
  const patience = state.owned.includes('cake') ? 2.9 : 2;
  return 42 * sky * (0.5 + state.mood / 100) * Math.exp(-(price - 2.5) / patience) * (1 + flyers * 0.16) * (1 + state.day * 0.03);
}

export function buy(state: State, name: UpgradeName): boolean {
  if (state.owned.includes(name) || state.cash < UPGRADES[name]) return false;
  state.cash -= UPGRADES[name];
  state.owned.push(name);
  return true;
}

export function openShop(state: State, random: Random): Report {
  // The forecast is right four times out of five.
  const weather = random() < 0.8 ? state.forecast : draw(random);
  const wanted = Math.round(demand(state, weather) * (0.88 + random() * 0.24));
  const sold = Math.min(wanted, state.plan.cups);
  const income = sold * state.plan.price;
  const costs = planCost(state) + RENT;
  // Guests who are served at a fair price come back. Guests who find nothing left do not.
  const missed = wanted ? (wanted - sold) / wanted : 0;
  const mood = Math.round(Math.max(-18, Math.min(9, (4.2 - state.plan.price) * 3 + (state.owned.includes('cake') ? 3 : 0) - missed * 22)));
  state.cash = Math.round((state.cash + income - costs) * 100) / 100;
  state.mood = Math.max(5, Math.min(100, state.mood + mood));
  state.day++;
  state.forecast = draw(random);
  // Nobody is left without a way on: a bad day is never the end of the season.
  state.cash = Math.max(20, state.cash);
  return (state.report = { weather, wanted, sold, income, costs, mood });
}

export function isState(value: unknown): value is State {
  const s = value as State | null;
  return !!s && Number.isInteger(s.day) && s.day >= 1 && s.day <= DAYS && [s.cash, s.mood].every(Number.isFinite) && ['rain', 'mild', 'sun'].includes(s.forecast) &&
    Array.isArray(s.owned) && s.owned.every((name) => name in UPGRADES) && !!s.plan && PRICES.includes(s.plan.price) && CUPS.includes(s.plan.cups) && FLYERS.includes(s.plan.flyers);
}
