import type { Source } from '../schema.ts'

export const sources: Source[] = [
  {
    id: "src-inf-fielding", title: "Fielding Ground Balls (Coaching Youth Baseball excerpt)", publisher: "Human Kinetics",
    url: "https://us.humankinetics.com/blogs/excerpt/fielding-ground-balls", checked: '2026-12-30',
    paraphrase: "Teaches a balanced ready stance, getting under control before the ball arrives, a low open glove, and catching a low hop near the glove. It says hops a few feet in front of the glove are harder to judge.",
    confidence: "moderate", limitations: "Coaching guidance for youth players, not a controlled study. Other coaches teach different glove and foot positions.",
  },
  {
    id: "src-inf-progression", title: "Infield Drill Progression", publisher: "Little League University, originally USA Baseball",
    url: "https://www.littleleague.org/university/articles/infield-drill-progression/", checked: '2026-12-30',
    paraphrase: "Stresses that the feet set up the hands and then the throw. It builds from hand drills to feeds and full ground balls, with short underhand feeds and longer overhand throws.",
    confidence: "moderate", limitations: "Experienced coaching advice. It does not report test results or timing data.",
  },
  {
    id: "src-inf-double-play", title: "Executing the Double Play in the Middle", publisher: "Coaches Insider",
    url: "https://coachesinsider.com/baseball/access-level-baseball-2/executing-the-double-play-in-the-middle", checked: '2026-12-30',
    paraphrase: "Describes chest-high feeds matched to the direction and distance of the play, controlled pivots, and making sure of one out when the play is not clean.",
    confidence: "moderate", limitations: "One coaching system. Programs teach different pivots and arm slots.",
  },
  {
    id: "src-inf-hop", title: "Baseball Infielder Skills: Picking a Hop", publisher: "Pro Tips by Dick's Sporting Goods",
    url: "https://www.dickssportinggoods.com/protips/sports-and-activities/baseball/baseball-infielder-skills-picking-a-hop", checked: '2026-12-30',
    paraphrase: "Names the short hop and the long hop as good choices and presents choosing when to attack the ball as a skill that carries from drills to games.",
    confidence: "low", limitations: "A short retailer coaching page. It overstates how often an infielder can control the hop on hard-hit balls.",
  },
  {
    id: "src-inf-ss-feeds", title: "Long Beach State's Double Play Tips for Shortstops", publisher: "STACK",
    url: "https://www.stack.com/?p=91408", checked: '2026-12-30',
    paraphrase: "Describes firm, straight feeds without a loft and keeping the ball visible to the player covering second.",
    confidence: "low", limitations: "Tips from one college coach. Not a comparison of methods.",
  },
]
