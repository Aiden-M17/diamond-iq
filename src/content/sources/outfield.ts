import type { Source } from '../schema.ts'

export const sources: Source[] = [
  {
    id: "src-out-jump", title: "Jump", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/jump", checked: '2026-12-30',
    paraphrase: "Measures ground covered in the right direction in the first three seconds. It separates the first 1.5 seconds, the next 1.5 seconds, and how direct the path was.",
    confidence: "high", limitations: "An MLB tracking measure for difficult plays. It does not cover the catch itself or give youth standards.",
  },
  {
    id: "src-out-jump-parts", title: "New metric measures best outfielder 'jumps'", publisher: "MLB.com",
    url: "https://mlb.com/news/new-outfield-jump-burst-route-metrics-at-baseball-savant", checked: '2026-12-30',
    paraphrase: "Shows that outfielders can get to similar results in different ways, such as a fast start with a less direct path. A slower start can allow more time to read the ball.",
    confidence: "moderate", limitations: "Examples from MLB players in one period. It does not prove one approach is best for every fielder.",
  },
  {
    id: "src-out-throwing", title: "Baserunning/Throwing Value", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/baserunning", checked: '2026-12-30',
    paraphrase: "Values outfield throws using runner speed and position, the fielder's arm, and distance. Keeping runners from trying for a base counts as well as throwing them out.",
    confidence: "high", limitations: "An MLB model of extra bases on batted balls. It is not a rule for where to throw.",
  },
  {
    id: "src-out-cutoff", title: "The Hot Corner: Execution of the Cutoff and Relay System", publisher: "American Baseball Coaches Association, Inside Pitch",
    url: "https://abca.org/magazine/2020-4-July_August/The_Hot_Corner_Execution_of_the_Cutoff_and_Relay_System.aspx", checked: '2026-12-30',
    paraphrase: "Explains strong chest-high throws through the cutoff player toward a base. Throws that sail over everyone let trailing runners advance, and the cutoff play can shift to a trailing runner.",
    confidence: "moderate", limitations: "One college coach's system. Teams use different calls and alignments.",
  },
  {
    id: "src-out-fly-mechanics", title: "Outfield Fly Ball Mechanics", publisher: "TeamSnap",
    url: "https://teamsnap.com/community/skills-drills/baseball/fielding/16-outfield-fly-ball-mechanics", checked: '2026-12-30',
    paraphrase: "Teaches a drop step to the side of the ball followed by a crossover step for balls behind the fielder. It also teaches a first step back on every fly ball.",
    confidence: "low", limitations: "A brief coaching article without test results.",
    disagreement: "Its first-step-back rule is not universal. Other coaches want the fielder to read the ball before committing.",
  },
  {
    id: "src-out-coaching", title: "Outfield Article", publisher: "Youth club coaching handout hosted by SportsEngine",
    url: "https://cdn1.sportngin.com/attachments/document/0147/3170/Outfield_Article.pdf", checked: '2026-12-30',
    paraphrase: "Covers being on both feet as the pitch reaches the hitting zone, the drop step, getting behind the ball, feeling for the wall on deep balls, and matching ground-ball technique to the runners.",
    confidence: "low", limitations: "No author is named and no evidence is cited. Used only to support common coaching practice.",
  },
  {
    id: 'src-out-line-drift', title: 'The Physics of a Foul Down the Line', publisher: 'The Hardball Times (FanGraphs)',
    url: 'https://tht.fangraphs.com/tht-live/the-physics-of-a-foul-down-the-line', checked: '2026-12-30',
    paraphrase: 'A physics professor explains that balls hit down either line usually carry sidespin that makes them drift toward foul territory. Opposite-field balls tend to curve more than pulled ones.',
    confidence: 'moderate', limitations: 'An explanatory article from 2014, not a measured study of youth fly balls. Wind and unusual contact can change the path. Read through a page reader that may use a stored copy.',
  },
]
