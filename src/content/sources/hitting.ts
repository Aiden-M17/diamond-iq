import type { Source } from '../schema.ts'

export const sources: Source[] = [
  {
    id: "src-hit-intercept", title: "Intercept Point", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/intercept-point", checked: '2026-12-30',
    paraphrase: "Defines contact depth as where bat meets ball, measured from the front of the plate and from the hitter's body. Hitters differ widely, and contact farther in front tends to come with more home run power.",
    confidence: "high", limitations: "Describes MLB hitters. It does not give a correct depth for each pitch location or for youth players.",
  },
  {
    id: "src-hit-direction", title: "Attack Direction", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/attack-direction", checked: '2026-12-30',
    paraphrase: "Defines the sideways direction of the sweet spot at contact. The value changes through the swing, so an early or late hitter shows a different reading.",
    confidence: "high", limitations: "A definition page. It does not analyze contact depth or tell hitters what direction to aim for.",
  },
  {
    id: "src-hit-out-front", title: "The secret to doing damage as a hitter? It lies in the point of contact", publisher: "MLB.com",
    url: "https://www.mlb.com/news/why-batters-do-damage-when-they-hit-the-ball-out-front", checked: '2026-12-30',
    paraphrase: "Compares MLB swing results by contact depth. Damage is greatest somewhat in front of average depth, slower pitches are met farther in front, and individual hitters have different best depths.",
    confidence: "moderate", limitations: "Describes patterns, not causes. Data begin in mid-2023, taken pitches are left out, and pitch location is not studied systematically.",
    disagreement: "The article reports power out front but also notes the older view that deeper contact buys time to see the pitch.",
  },
  {
    id: "src-hit-hard-in", title: "Mathemadage: Hard In, Soft Away", publisher: "FanGraphs",
    url: "https://blogs.fangraphs.com/mathemadage-hard-in-soft-away/", checked: '2026-12-30',
    paraphrase: "For MLB fastballs, meeting inside pitches earlier than a hitter's normal timing went with better contact results, while meeting outside pitches farther forward went with worse results. Breaking balls did not show the same pattern.",
    confidence: "moderate", limitations: "Normal timing has to be estimated, hitter expectations are unknown, results are noisy and only a few seasons are available.",
  },
  {
    id: "src-hit-count", title: "The Count Is King (Even After Accounting for Batter Skill)", publisher: "FanGraphs",
    url: "https://blogs.fangraphs.com/the-count-is-king-even-after-accounting-for-batter-skill", checked: '2026-12-30',
    paraphrase: "MLB hitters do much better after 1-0 than after 0-1. Better hitters reach good counts somewhat more often, but the gap by count remains large after adjusting for hitter skill.",
    confidence: "moderate", limitations: "MLB data published in 2020. The method does not adjust for pitcher skill.",
  },
  {
    id: "src-hit-occlusion", title: "Contribution of Visual Information about Ball Trajectory to Baseball Hitting Accuracy", publisher: "PLoS ONE (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4743964", checked: '2026-12-30',
    paraphrase: "With ten college hitters facing machine fastballs, blocking vision from 150 ms after release made contact more variable. Blocking only the last 150 ms made no clear difference.",
    confidence: "moderate", limitations: "Small sample, a pitching machine, fastballs only, and the same speed within each set. Batters did not have to recognize pitch types.",
  },
  {
    id: "src-hit-sequence", title: "Biomechanical Analysis of a Sequence of Angular Velocity and Coordinated Muscles Activity during Baseball Hitting", publisher: "International Conference on Biomechanics in Sports",
    url: "https://ojs.ub.uni-konstanz.de/cpa/article/view/6368/5737", checked: '2026-12-30',
    paraphrase: "In swings measured with motion capture, peak turning speed came first at the pelvis, then the trunk, then the bat.",
    confidence: "low", limitations: "Only three recreational adult hitters, using a stationary ball. A short conference paper.",
  },
  {
    id: "src-hit-phases", title: "Return to Hitting: An Interval Hitting Progression and Overview of Hitting Mechanics Following Injury", publisher: "International Journal of Sports Physical Therapy (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4675191", checked: '2026-12-30',
    paraphrase: "Reviews the swing as preparation, stance, stride, drive, bat acceleration and follow-through, with rotation starting in the lower body and moving up through the trunk and arms.",
    confidence: "moderate", limitations: "A clinical commentary that summarizes earlier studies, not a new experiment. Used here only for swing phases, not for its injury program.",
  },
]
