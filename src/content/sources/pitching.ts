import type { Source } from '../schema.ts'

export const sources: Source[] = [
  {
    id: "src-pit-guide", title: "The Clinician's Guide to Baseball Pitching Biomechanics", publisher: "Sports Health (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9950989", checked: '2026-12-30',
    paraphrase: "Divides pitching into windup, stride, arm cocking, arm acceleration, arm deceleration and follow-through. The stride ends at front-foot contact. Gives general target values, including an elbow bend near 90 degrees at that moment.",
    confidence: "moderate", limitations: "An expert review built largely on earlier lab studies. General targets are not a pass or fail test for one phone clip.",
  },
  {
    id: "src-pit-chain", title: "The Kinetic Chain in Overhand Pitching", publisher: "Sports Health (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080", checked: '2026-12-30',
    paraphrase: "Describes six phases and the way motion passes from legs to trunk to arm. The front leg helps form a base for the trunk to move over, and pelvis speed tends to peak before upper-trunk speed.",
    confidence: "moderate", limitations: "A narrative overview of older studies. Reported values vary between the studies it cites.",
  },
  {
    id: "src-pit-front-knee", title: "Kinematic and Kinetic Profiles of Trunk and Lower Limbs during Baseball Pitching in Collegiate Pitchers", publisher: "Journal of Sports Science and Medicine (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4234942", checked: '2026-12-30',
    paraphrase: "Compared faster and slower college pitchers. The faster group had a straighter front knee at release, while stride length was similar between groups.",
    confidence: "moderate", limitations: "Ten pitchers in each compared group, all college men throwing fastballs. A one-time comparison cannot show that a change in the knee adds speed.",
  },
  {
    id: "src-pit-stride-types", title: "Stride Pattern of the Lower Extremities Among Stride Types in Baseball Pitching", publisher: "Frontiers in Sports and Active Living (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8366559", checked: '2026-12-30',
    paraphrase: "Skilled pitchers used tall-and-fall, dip-and-drive and mixed strides. Back-leg timing differed between types, but ball speed did not differ clearly.",
    confidence: "moderate", limitations: "Thirty elite adult men in an indoor lab, with only six in one group and a shortened throwing distance.",
  },
  {
    id: "src-pit-movement", title: "Pitch Movement", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/pitch-movement", checked: '2026-12-30',
    paraphrase: "Explains total drop, which includes gravity, and why pitches should be compared at similar speeds. A fastball that seems to rise is actually dropping less than expected.",
    confidence: "high", limitations: "Describes how MLB reports movement. Other tracking systems may remove gravity or use different comparisons.",
  },
  {
    id: "src-pit-ivb", title: "Induced Vertical Break (IVB)", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/induced-vertical-break", checked: '2026-12-30',
    paraphrase: "Defines vertical movement from spin after removing gravity. MLB four-seamers average the most induced rise and curveballs the most induced drop, with sinkers positive but lower and sliders near zero.",
    confidence: "high", limitations: "League averages. An individual pitcher's pitch may not fit the usual order.",
  },
  {
    id: "src-pit-active-spin", title: "Active Spin", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/active-spin", checked: '2026-12-30',
    paraphrase: "Separates spin that helps move the ball from bullet-like spin that does not. Pure topspin or backspin is fully active.",
    confidence: "high", limitations: "A simplified definition. It does not cover every effect on flight, such as seam effects.",
  },
  {
    id: "src-pit-tunnel", title: "Contours in Batter Comparisons: A Trick Up the Sleeve", publisher: "Baseball Prospectus",
    url: "https://www.baseballprospectus.com/?p=32453", checked: '2026-12-30',
    paraphrase: "Describes tunnelling as making back-to-back pitches look alike until the hitter has to commit, and compares the gap between pitches at that point with the gap at the plate.",
    confidence: "moderate", limitations: "Right-on-right MLB matchups from one season. Pitch speed and other factors were not modeled.",
  },
  {
    id: "src-pit-deception", title: "Quantifying and Predicting Pitch Sequence Effectiveness Using Visual Deception Metrics", publisher: "arXiv preprint",
    url: "https://arxiv.org/pdf/2610.35714", checked: '2026-12-30',
    paraphrase: "In MLB data, two-pitch sequences that looked alike early had more swinging strikes on average, mainly because they drew more swings. The models still explained only a very small share of single-pitch outcomes.",
    confidence: "low", limitations: "A preprint. It considers only the previous pitch and does not model differences between hitters.",
  },
  {
    id: "src-pit-release", title: "Influence of Release Parameters on Pitch Location in Skilled Baseball Pitching", publisher: "Frontiers in Sports and Active Living (PubMed Central)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7739723", checked: '2026-12-30',
    paraphrase: "Among skilled pitchers, the direction of the ball at release had the greatest effect on location. A one-degree change moved the pitch about 30 cm at the plate.",
    confidence: "moderate", limitations: "Seven pitchers throwing indoor fastballs at one target with no hitter.",
  },
  {
    id: "src-pit-intent", title: "Separating Intent from Execution: A Probabilistic Approach to Pitch Location Accuracy", publisher: "arXiv preprint",
    url: "https://arxiv.org/html/2508.19184v1", checked: '2026-12-30',
    paraphrase: "Treats command as the distance between the intended target and the actual pitch. Because public data do not record intent, the authors estimate it, and they need many pitches for stable results.",
    confidence: "moderate", limitations: "A preprint using estimated targets and mainly MLB starters. Only the main part of the paper was read.",
  },
]
