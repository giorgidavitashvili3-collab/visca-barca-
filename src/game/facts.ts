export interface FootballFact {
  id: string;
  category: string;
  headline: string;
  metricValue: string;
  metricLabel: string;
  explanation: string;
  source: string;
}

export const REAL_WORLD_FOOTBALL_FACTS: FootballFact[] = [
  {
    id: 'conversion-rate',
    category: 'Conversion Analytics',
    headline: 'Pro Penalty Conversion Rate',
    metricValue: '75.8%',
    metricLabel: 'Average top-flight success',
    explanation:
      'Across major European leagues and international tournaments, roughly 3 out of 4 penalties result in a goal. Conversion Rate is calculated as (Total Goals / Total Attempts) x 100%.',
    source: 'Opta / UEFA Technical Data',
  },
  {
    id: 'top-corners',
    category: 'Target Placement',
    headline: 'Upper Corners ("Top Bins")',
    metricValue: '94%+',
    metricLabel: 'Conversion when on target high',
    explanation:
      'Shots placed into the upper third of the goal within 1 meter of either post are virtually unsaveable even if the goalkeeper guesses the right side, though aiming too close to the bar increases miss risk.',
    source: 'FIFA Match Analysis Research',
  },
  {
    id: 'mid-height-danger',
    category: 'Save Zone Risk',
    headline: 'Avoid Waist-Height Zones',
    metricValue: '~1.0m',
    metricLabel: 'Peak keeper glove reach height',
    explanation:
      'Diving goalkeepers naturally extend their hands horizontally at 0.8m–1.3m off the turf. Low driven corners along the grass or high upper-90 strikes force keepers to change vertical plane mid-dive.',
    source: 'Sports Biomechanics Journal',
  },
  {
    id: 'accuracy-vs-power',
    category: 'Technique Trade-Off',
    headline: 'Placement Beats Raw Velocity',
    metricValue: '105 km/h',
    metricLabel: 'Typical controlled strike speed',
    explanation:
      'A penalty struck from 11 meters reaches the goal line in roughly 0.35–0.45 seconds. Because human reaction plus dive travel takes ~0.55 seconds, clean placement inside the post beats reckless full-power blasts.',
    source: 'Opta Pro Penalty Study',
  },
  {
    id: 'keeper-cues',
    category: 'Goalkeeper Psychology',
    headline: 'Reading Hip Angle & Run-Up',
    metricValue: '180 ms',
    metricLabel: 'Visual reaction window',
    explanation:
      'Elite goalkeepers watch the striker’s planted non-kicking foot and hip orientation during the final stride. Disguising your run-up or bending a Curved Shot can send a keeper diving the wrong way.',
    source: 'UEFA Goalkeeping Symposium',
  },
];
