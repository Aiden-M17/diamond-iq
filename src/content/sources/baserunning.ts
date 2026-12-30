import type { Source } from '../schema.ts'

export const sources: Source[] = [
  {
    id: "src-run-lead", title: "Lead Distance (LEAD)", publisher: "MLB.com Statcast glossary",
    url: "https://www.mlb.com/glossary/statcast/lead-distance", checked: '2026-12-30',
    paraphrase: "Measures the runner's distance from the base at the pitcher's first move. A longer lead shortens the run, but speed, acceleration, the catcher and the delivery also matter.",
    confidence: "high", limitations: "A definition for MLB tracking. It does not name a safe lead for youth players.",
  },
  {
    id: "src-run-reading", title: "Knowing and Reading Pitchers (Baserunning excerpt)", publisher: "Human Kinetics",
    url: "https://us.humankinetics.com/blogs/excerpt/knowing-and-reading-pitchers", checked: '2026-12-30',
    paraphrase: "Explains how runners study a pitcher's timing and body cues, and why quick slide-step deliveries change the decision. It says reading pitchers is not an exact science.",
    confidence: "moderate", limitations: "Coaching experience, mostly with advanced players. Pitchers can change or disguise their habits.",
  },
  {
    id: "src-run-expectancy", title: "The Run Expectancy Matrix, Reloaded for the 2020s", publisher: "FanGraphs",
    url: "https://blogs.fangraphs.com/the-run-expectancy-matrix-reloaded-for-the-2020s", checked: '2026-12-30',
    paraphrase: "Lists average runs scored from each base and out situation. For 2021-24 the values include 0.90 with a runner on first and no outs, 1.14 with a runner on second and no outs, and 0.27 with no runner and one out.",
    confidence: "high", limitations: "MLB averages for the first eight innings. Batter, pitcher, runner, score and level of play can change a decision.",
  },
  {
    id: "src-run-balk", title: "What is a balk?", publisher: "MLB.com",
    url: "https://www.mlb.com/news/what-is-a-balk-in-baseball-a-definitive-guide", checked: '2026-12-30',
    paraphrase: "Explains that a pitcher must complete a move in a clear direction. A left-hander's lead foot has to land toward the base when throwing there.",
    confidence: "moderate", limitations: "A plain-language guide to MLB rules. It is not the full rule text and other leagues may differ.",
  },
  {
    id: "src-run-dirt", title: "How to Incorporate Ball-in-the-Dirt Reads in Baserunning Drills", publisher: "American Baseball Coaches Association, Inside Pitch",
    url: "https://abca.org/magazine/2016-1_Winter/The_Hot_Corner_How_to_Incorporate_BallintheDirt_Reads_in_Baserunning_Drills.aspx", checked: '2026-12-30',
    paraphrase: "Teaches controlled shuffles in the secondary lead and reading a pitch's downward path early to advance on balls in the dirt. It expects misreads and recommends live practice.",
    confidence: "moderate", limitations: "One coach's teaching method. The timing examples are not standards for young players.",
  },
  {
    id: "src-run-program", title: "Baserunning with a Purpose", publisher: "High school coaching handout hosted by SportsEngine",
    url: "https://cdn4.sportngin.com/attachments/document/4fcf-3360409/Baserunning_with_a_Purpose.pdf", checked: '2026-12-30',
    paraphrase: "Covers secondary leads after the pitcher commits home, right-hander foot cues, and when to tag or hold on fly balls. From second it recommends tagging on deep flies to center or right.",
    confidence: "low", limitations: "Rules from one varsity program. Other teams teach different reads.",
  },
]
