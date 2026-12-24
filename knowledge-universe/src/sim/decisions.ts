export interface Option { name: string; outcomes: [p: number, value: number][]; after: string }
export interface Scenario { id: string; title: string; story: string; unit: string; options: Option[]; ask: string; bias: { name: string; what: string; counter: string }; decoys: string[]; note: string }
/** Every probability shown to the learner is the one the simulation uses. */
export const SCENARIOS: Scenario[] = [
  {
    id: 'sunk', title: 'The half-built app', unit: 'thousand $',
    story: 'You have spent $80,000 on an app. Finishing it takes another $40,000. A competitor has launched, and there is now a 25% chance of earning $90,000 from yours, otherwise $10,000. You could instead put the $40,000 into a proven service that returns $55,000 with 80% probability, otherwise $20,000.',
    ask: 'Where does the next $40,000 go?',
    options: [{ name: 'Finish the app', outcomes: [[0.25, 50], [0.75, -30]], after: 'The $80,000 is gone either way. From here the app loses $10,000 on average.' }, { name: 'Fund the proven service', outcomes: [[0.8, 15], [0.2, -20]], after: 'You ignored what cannot be recovered. From here this earns $8,000 on average.' }],
    bias: { name: 'Sunk cost fallacy', what: 'Money already spent feels like a reason to go on, though no choice can bring it back.', counter: 'Ask: if I were starting today with nothing invested, which would I choose?' }, decoys: ['Availability', 'Anchoring'], note: 'Values are gains or losses from now on.',
  },
  {
    id: 'framing', title: 'Two ways to say it', unit: 'people saved',
    story: 'A disease threatens 600 people. Programme A saves 200 for certain. Programme B has a one-third chance of saving all 600 and a two-thirds chance of saving nobody.',
    ask: 'Which programme do you choose?',
    options: [{ name: 'Programme A, the certain one', outcomes: [[1, 200]], after: 'Most people choose this when it is worded as lives saved.' }, { name: 'Programme B, the gamble', outcomes: [[1 / 3, 600], [2 / 3, 0]], after: 'Fewer people choose this wording. When A is described as “400 will die”, most switch to the gamble.' }],
    bias: { name: 'Framing effect', what: 'The same outcomes lead to different choices when they are worded as gains or as losses.', counter: 'Restate the choice both ways before deciding. If your answer flips, the wording was deciding.' }, decoys: ['Sunk cost fallacy', 'Base-rate neglect'], note: 'Both options save 200 on average, so neither is wrong. From Tversky and Kahneman (1981).',
  },
  {
    id: 'loss', title: 'A coin for you', unit: '$',
    story: 'A trustworthy friend offers a coin flip each week for a year. Heads you win $150, tails you lose $100. You can afford the losses.',
    ask: 'Do you play the 52 flips?',
    options: [{ name: 'Play all 52', outcomes: Array.from({ length: 53 }, (_, k) => [binom52(k), k * 150 - (52 - k) * 100]), after: 'One flip feels risky, but over 52 the average gain is $1,300, and losing overall is unlikely.' }, { name: 'Decline', outcomes: [[1, 0]], after: 'You avoided every loss, and also an average gain of $1,300.' }],
    bias: { name: 'Loss aversion', what: 'Losses often weigh more heavily than equal gains, so good repeated bets get refused one at a time.', counter: 'Judge small, repeated and affordable risks as a bundle, not one by one.' }, decoys: ['Hindsight bias', 'Framing effect'], note: 'This reasoning stops applying when one loss would ruin you. How strong and universal loss aversion is remains debated.',
  },
  {
    id: 'base', title: 'The alarming test', unit: 'thousand $',
    story: 'Your factory’s fault detector catches 90% of faulty batches and wrongly flags 10% of good ones. Only 2% of batches are faulty. It has just flagged one. Scrapping costs $30,000. Shipping a faulty batch costs $100,000. A second, independent test costs $2,000 and would settle it.',
    ask: 'What do you do with the flagged batch?',
    options: [{ name: 'Scrap it', outcomes: [[1, -30]], after: 'A flagged batch is actually faulty only about 16% of the time, so you usually scrap a good one.' }, { name: 'Ship it', outcomes: [[0.155, -100], [0.845, 0]], after: 'Better than scrapping on average, but with a 16% chance of a very expensive mistake.' }, { name: 'Pay for the second test', outcomes: [[0.155, -32], [0.845, -2]], after: 'You bought information at the point where it was worth most.' }],
    bias: { name: 'Base-rate neglect', what: 'A “90% accurate” alarm sounds like 90% certainty, but the condition is so rare that most alarms are false.', counter: 'Imagine 1,000 cases: 18 real alarms and 98 false ones.' }, decoys: ['Loss aversion', 'Sunk cost fallacy'], note: 'Chance of a real fault given an alarm: 18 / (18 + 98) ≈ 15.5%.',
  },
  {
    id: 'availability', title: 'After the headline', unit: 'risk units',
    story: 'A plane crash has filled the news all week. You need to travel 1,000 km. By published statistics, driving that distance carries a risk of death many times higher than flying. We score flying as 1 unit and driving as 40, with half a day more on the road.',
    ask: 'How do you travel?',
    options: [{ name: 'Drive, just to be safe', outcomes: [[1, -40]], after: 'It feels safer because you are in control and the crash is vivid. The numbers say otherwise.' }, { name: 'Fly', outcomes: [[1, -1]], after: 'You let the rates decide and not the headlines.' }],
    bias: { name: 'Availability', what: 'Things that come to mind easily seem more likely than they are.', counter: 'Look for the rate per trip or per kilometre before trusting a vivid example.' }, decoys: ['Framing effect', 'Overconfidence'], note: 'The factor of 40 is illustrative. Real ratios vary by country, year and type of flight, but driving is consistently riskier per kilometre than scheduled airlines.',
  },
]
function binom52(k: number) { let c = 1; for (let i = 0; i < k; i++) c = (c * (52 - i)) / (i + 1); return c * 0.5 ** 52 }
export const expected = (o: Option) => o.outcomes.reduce((s, [p, v]) => s + p * v, 0)
export const chanceBelow = (o: Option, x: number) => o.outcomes.reduce((s, [p, v]) => s + (v < x ? p : 0), 0)
export function live(o: Option, r: () => number) { let u = r(); for (const [p, v] of o.outcomes) { u -= p; if (u < 0) return v } return o.outcomes.at(-1)![1] }
