import { ask, branch, choice, compare, explain, frame, lesson, order, read, reasoning, watch } from '../build.ts'
import type { Lesson, Unit } from '../schema.ts'

const FIELD = 'src-inf-fielding', PROG = 'src-inf-progression', DP = 'src-inf-double-play', HOP = 'src-inf-hop', SSF = 'src-inf-ss-feeds'
const JUDGEMENT = 'This is coaching judgement, not a measured rule. Your coach may teach a different detail.'

export const unit: Unit = {
  id: 'inf-u1-hop',
  academy: 'infield',
  title: 'Hops, feet and the exchange',
  summary: 'Be ready before contact, choose a hop you can handle, and let your feet set up the throw.',
  lessons: ['inf-u1-l1-ready', 'inf-u1-l2-hop-choice', 'inf-u1-l3-exchange'],
  challenge: [
    frame({ id: 'inf-u1-c1-exchange-over', concept: 'inf-transfer-feet', tier: 3, clip: 'clip-inf-around-horn', prompt: 'The exchange is the time between fielding the ball and letting it go. Find the moment when the infielder\'s exchange is finishing.', sources: [PROG], explanation: 'The ball is fielded near 1066.10 and thrown near 1066.60. The exchange fills the half second between those moments.', limitation: 'The wide camera hides the hands, so a small window is accepted.' }, 1066.6, 0.18, 0.35, [
      [1066.1, 'Fielder low at the ball'], [1066.6, 'Fielder throwing to second'], [1067.9, 'Runner sliding at second'], [1069.1, 'First baseman stretched out']]),
    choice('missing-evidence', { id: 'inf-u1-c2-two-clocks', concept: 'inf-feeds-pivots', tier: 5, clip: 'clip-inf-around-horn-side', prompt: 'You time one double play attempt from two camera angles. From the slide at second to the ball arriving at first, the live view gives about 1.2 seconds. This replay gives about 1.8. What should you conclude about the pivot?', explanation: 'It was one play, so it had one real duration. A difference between two views comes from the video or from the moments you marked. Use the live view for timing and the close view for footwork.', limitation: 'The wide view marks the stretch and the replay marks the ball arriving, so the end points are not identical.' }, [
      ['The pivot really took 1.8 seconds, because the closer camera sees more', 0, 'A closer camera shows more detail. It does not make the clock more trustworthy.'],
      ['Average the two, so the pivot took about 1.5 seconds', 0, 'Averaging hides the problem. One of the clocks, or the marks, does not match the other.'],
      ['Do not time the replay until you know its speed and your marks match', 1, 'Yes. The same play cannot have two durations.'],
      ['Neither video tells you anything useful about this pivot', 0.5, 'You are right to distrust the replay clock. Yet the order of events and the footwork are still visible.']]),
    reasoning({ id: 'inf-u1-c3-soft-grounder', concept: 'inf-hop-selection', tier: 4, prompt: 'On a smooth field, a soft grounder takes five low bounces toward the second baseman. The fielder waits on the back edge of the dirt, gloves an easy long hop and makes a clean throw. A fast hitter crosses first before the ball arrives. Explain the play.', sources: [HOP, FIELD], explanation: 'An easy hop is only part of a good choice. On a soft ball the fielder can move in, meet a different easy hop and keep time for the throw.', limitation: 'You would need the ball speed and running time to know if any fielder could have made this play.' },
      [['The catch was clean, so the wait was the right choice', 0, 'A clean catch does not show the whole choice was right. The clock kept running.'], ['The ball was slow and the fielder let it travel', 1, 'Yes. Both facts are in the description and both affect time.'], ['The fielder threw too softly to get the runner', 0, 'Nothing in the description mentions the strength of the throw.']],
      [['Moving in would have used up less time before the catch', 1, 'Yes. The fielder and ball would have met sooner.'], ['Long hops are always the wrong hop for an infielder', 0, 'A long hop is a good choice when you have time for it.'], ['Moving in makes every hop easier to read', 0, 'Not every hop. Moving at the wrong moment can create a harder one.']],
      [['We do not know whether the fielder wears a large glove', 0, 'Glove size would change little here.'], ['The runner may have been too fast for any approach', 1, 'Yes. One result cannot prove a different choice would have worked.'], ['It was only one play', 0.5, 'True and worth saying. Be more exact about what is unknown on this play.']]),
    choice('alternative', { id: 'inf-u1-c4-straight-at-you', concept: 'inf-ready-step', tier: 3, prompt: 'A third baseman moves well to both sides but keeps getting stuck on hard balls hit straight at them. Practice video shows the weight settling onto the heels as each pitch arrives. What is the best first change to test?', sources: [FIELD], explanation: 'Match the change to what you saw. The heels are the visible cue, and a balanced stance lets the feet help on a ball that gives you little time.', limitation: 'Video suggests a cause. Try the change on several balls before you trust it.' }, [
      ['Play two steps deeper on every hitter so there is more time', 0.5, 'Depth does buy time, but it gives up slow balls and leaves the heel habit in place.'],
      ['Guess the hop and step before the ball is hit', 0, 'Moving on a guess swaps one balance problem for another.'],
      ['Stay balanced over the feet as the pitch arrives', 1, 'Yes. It targets the habit on the video.'],
      ['Hold the glove at chest height to protect the body', 0, 'Low hard balls then need a long drop of the glove.']]),
    branch({ id: 'inf-u1-c5-first-to-second', concept: 'inf-feeds-pivots', tier: 4, prompt: 'You are the first baseman. There is a runner on first and one out. A firm grounder pulls you a few steps toward second base.', sources: [DP, PROG], explanation: 'Clear a lane, get the first out with a throw your teammate can handle, then find out who is covering first.', limitation: 'Teams differ on whether the pitcher or first baseman takes the return throw. Agree on it before the pitch.' }, [
      ['lane', 'You field the ball cleanly. The runner is directly between you and the shortstop at second. What now?', [
        ['Throw hard at the bag and trust the runner to move', 0, 'The runner blocks the lane and the shortstop\'s view of the ball.', 'cover'],
        ['Run at the runner to make a tag before throwing', 0, 'You are chasing someone who is moving away from you. The base is the easier target.', 'cover'],
        ['Shuffle to one side, then throw chest high', 1, 'Yes. A small move opens the lane, and your feet are ready to throw.', 'cover']]],
      ['cover', 'The shortstop has the out at second and looks to first. You are eight steps from the bag and the pitcher is about to reach it. What is your job?', [
        ['Stay clear and let the pitcher take the throw', 1, 'Yes. The nearest teammate has the base, so do not cross the lane.', null],
        ['Sprint back and catch it in front of the pitcher', 0, 'Two players arriving at one bag makes a confusing target.', null],
        ['Wave for the ball where you stand to shorten the throw', 0, 'You are not on the base, so a catch there does not get the batter-runner.', null]]]]),
  ],
  review: [
    choice('myth', { id: 'inf-u1-r1-soft-hands', concept: 'inf-transfer-feet', tier: 2, prompt: 'A teammate says, "Infield is all about soft hands. Feet just get you there." Which reply is best?', sources: [PROG], explanation: 'Coaching progressions often teach the hands first in drills, but in a full play the feet put the hands in place and then line up the throw.', limitation: JUDGEMENT }, [
      ['Feet set up the hands first and then the throw', 1, 'Yes. They matter before and after the catch.'],
      ['Hands do not matter if your feet are quick enough', 0, 'Quick feet still need a glove that receives the ball well.'],
      ['Feet only matter on balls hit far to your side', 0, 'They matter on routine balls too, where they decide balance and direction.']]),
    choice('scenario', { id: 'inf-u1-r2-low-to-high', concept: 'inf-glove-angle', tier: 3, prompt: 'You had the glove low and open. The ball struck a pebble, jumped higher than expected and hit your wrist. Should you begin with the glove higher next time?', sources: [FIELD], explanation: 'A low glove covers the likely path of a grounder and can come up. One strange bounce is weak evidence against a sound starting place.', limitation: JUDGEMENT }, [
      ['Yes, because the last ball showed that low is too low', 0, 'One odd bounce should not rewrite the plan for ordinary bounces.'],
      ['Yes, but only on hard balls, where a high hop is certain', 0, 'High hops are not certain on hard balls. Many stay down.'],
      ['No, just hope that the next one stays down', 0, 'Hope is not a plan. You can keep watching and move the glove up.'],
      ['No, start low again and let the glove rise with the hop', 1, 'Yes. Rising with the ball is easier than dropping late to it.']]),
    frame({ id: 'inf-u1-r3-first-base-stretch', concept: 'inf-transfer-feet', tier: 2, clip: 'clip-inf-routine', prompt: 'The infielder\'s work ends when a teammate can finish it. Find the moment when the first baseman is reaching to complete the play.', explanation: 'The first baseman is stretched toward the throw near 3436.55. That is nearly two seconds after the throw begins near 3434.80.', limitation: 'You cannot see the umpire call in this clip.' }, 3436.55, 0.25, 0.6, [
      [3436.55, 'First baseman stretched'], [3432.6, 'Early in the clip, before the ball is fielded'], [3434.8, 'Infielder throwing'], [3434.1, 'Infielder low to the ball']]),
    order({ id: 'inf-u1-r4-second-base-pivot', concept: 'inf-feeds-pivots', tier: 3, prompt: 'You are the second baseman covering for a double play. Put your work in order.', sources: [DP], explanation: 'Arriving early lets you adjust to the feed. The catch comes before the turn, and you look at the runner before you choose to throw.', limitation: 'Teams teach several pivots. The order of jobs is similar in each.' }, [
      'Get to the base early and under control', 'Show a chest-high target', 'Move to the feed and secure it for the first out', 'Step into a clear lane away from the runner', 'Throw to first if you still have a play']),
    choice('prediction', { id: 'inf-u1-r5-depth-trade', concept: 'inf-ready-step', tier: 3, prompt: 'You are at shortstop and move three steps deeper for the next hitter. What have you traded?', explanation: 'Extra depth gives your first step more time to work. It also makes the throw longer and slow balls harder.', limitation: JUDGEMENT }, [
      ['You gain time to react and lose nothing, so deeper is always better', 0, 'There is a cost. Think about a soft grounder and a fast runner.'],
      ['You gain time on hard balls and give up time on slow ones', 1, 'Yes. Depth helps your reaction but lengthens the rest of the play.'],
      ['You gain a shorter throw but lose range to both sides', 0, 'It is the other way round. The throw is longer and your range usually grows.']]),
    choice('alternative', { id: 'inf-u1-r6-hidden-ball', concept: 'inf-feeds-pivots', tier: 3, prompt: 'You field a ball four steps from second. Your underhand feed is firm and on target, yet your teammate keeps catching it late and looks surprised. Your glove is in front of the ball until the last moment. What do you change?', sources: [SSF, DP], explanation: 'A good feed starts before the ball leaves your hand. Take the glove away so the teammate can see the ball early.' }, [
      ['Toss it higher so there is more time to see it', 0.5, 'It might be seen sooner, but a loft also slows the double play. Fix the hidden ball first.'],
      ['Throw overhand as hard as you can', 0, 'More speed over four steps makes a surprise worse.'],
      ['Wait until the teammate is standing still on the base', 0, 'You lose time, and the ball would still be hidden.'],
      ['Clear the glove and show the ball', 1, 'Yes. The feed was accurate. Your teammate just saw it too late.']]),
  ],
}

export const lessons: Lesson[] = [
  lesson({
    id: 'inf-u1-l1-ready', unit: 'inf-u1-hop', title: 'Win time before the ball is hit',
    objective: 'Describe a balanced ready position and explain how it affects the end of the play.',
    concepts: ['inf-ready-step'], prerequisites: [], minutes: 12, positions: ['IF'],
    steps: [
      read('Predict first', [
        'Look at the ground ball in the picture. You will get one chance to move before it reaches you. Guess which part of that move is decided before the bat touches the ball.',
        'The answer is your balance. A useful ready position has your feet spread, your knees and hips bent and your weight ready to go either way.',
        'Many coaches add a small step or hop that lands as the ball reaches the hitting zone. The exact style is coaching judgement. Being balanced and on the ground at contact is the goal.',
      ], [FIELD], { diagram: 'hop-timing' }),
      watch('Watch the whole play', 'clip-inf-routine', 'Watch once at normal speed without pausing. Then say what the infielder has finished doing before the throw.', [
        [3434.1, 'The infielder is low to the ball. Getting there is done.'], [3434.8, 'The throw. It comes well under a second after the fielder first gets low.'], [3436.55, 'The first baseman is stretched toward the throw as the batter-runner passes the base.']]),
      ask(
        frame({ id: 'inf-u1-l1-e1-down-early', concept: 'inf-ready-step', tier: 2, clip: 'clip-inf-routine', prompt: 'A good first step earns you time to get under control. Find the first clear moment when the infielder is no longer travelling to the ball but is down to play it.', sources: [FIELD], explanation: 'The infielder is low from about 3434.10 to 3434.45. The first part of that window is the best answer.', limitation: 'The first step itself is not marked in this clip.' }, 3434.1, 0.25, 0.5, [
          [3432.6, 'Early in the clip, before the fielder is low'], [3434.1, 'Fielder low to the ball'], [3434.8, 'Fielder throwing'], [3436.55, 'First baseman stretched']]),
        frame({ id: 'inf-u1-l1-e1r-still-arriving', concept: 'inf-ready-step', tier: 2, clip: 'clip-inf-around-horn-side', prompt: 'New play, new camera. This time find the opposite moment: the infielder is still finishing the trip to the ball and has not secured it yet.', explanation: 'The fielder is getting to the ball near 1088.90. By about 1089.50 the ball is secured and the feet are turning.', limitation: 'This is a replay, so use it for the order of events and not for timing.' }, 1088.9, 0.2, 0.4, [
          [1091.3, 'Slide at second'], [1089.5, 'Ball secured, feet turning'], [1093.1, 'Relay reaches first'], [1088.9, 'Getting to the ball']])),
      read('What readiness can and cannot do', [
        'Leaning is a guess. If you lean right and the ball goes left, your first job is to undo the lean.',
        'You can still plan. Know the runner, the outs and how hard this pitcher throws. A plan tells you what to do next while your weight stays even.',
        'We do not have a verified clip that shows an infielder\'s feet at the instant of contact. Broadcast cameras are usually on the hitter then, so this lesson uses a picture and your own practice for that part.',
      ], [FIELD]),
      compare('Two grounders to the left side', { clip: 'clip-inf-routine' }, { clip: 'clip-inf-around-horn' }, 'In each clip, note when the fielder is low and when the throw begins. It is about 0.7 seconds on the left and 0.5 on the right. Can you say which fielder had the better first step?', 'No, not from this. The camera follows the ball, so neither first step is clearly shown. The balls may have different speeds and the throws go to different bases.'),
      ask(
        choice('prediction', { id: 'inf-u1-l1-e2-early-lean', concept: 'inf-ready-step', tier: 3, prompt: 'You are at shortstop. You expect the hitter to pull the ball to your right, so you shift your weight that way before contact. The ball is hit firmly to your left. What is the most likely cost?', sources: [FIELD], explanation: 'A lean feels like a head start, but it only helps if the guess is right. Position yourself with your plan, then keep your weight even.', limitation: JUDGEMENT }, [
          ['Your first movement has to undo the lean before it can help', 1, 'Yes. That takes time you wanted for the ball.'],
          ['Nothing much, since quick players can recover without losing time', 0, 'Being quick makes the loss smaller. It does not remove it.'],
          ['You will be too early to the ball and have to wait for it', 0, 'You would start the wrong way, so late is more likely than early.'],
          ['The throw will be weaker because your arm is cold', 0, 'The lean affects your feet. It has nothing to do with warming up.']]),
        choice('alternative', { id: 'inf-u1-l1-e2r-standing-tall', concept: 'inf-ready-step', tier: 3, prompt: 'A second baseman is balanced and still when the pitch is thrown. On video, the player stands nearly straight and drops into a crouch only after the ball is hit. Low balls to either side get past. What should the player try first?', sources: [FIELD], explanation: 'The bend is needed on almost every grounder, so do it before contact. After contact, the first movement can go toward the ball.', limitation: JUDGEMENT }, [
          ['Move a step toward first to cover that side', 0, 'Balls get past on both sides, so moving one way only moves the hole.'],
          ['Stay tall, but react faster to the sound of the bat', 0, 'The dip still has to happen before the feet can push.'],
          ['Bend into position just before contact, not after', 1, 'Yes. Then the first movement can be toward the ball.'],
          ['Crouch as low as possible from the start of the windup', 0.5, 'Being low early is the right idea, but holding a very deep crouch can leave you tired and stuck.']])),
      explain('Teach it back', 'A younger infielder asks why you get ready on every pitch, even when most balls are not hit to you. Connect the ready position to the throw at the end.', 'Being balanced at contact means my first step can go straight toward the ball. If I save a moment there, I can get under control before the ball arrives. Then I do not have to rush the exchange or throw off balance. I cannot promise an out, but I have given myself more time.', ['Says balance lets you move either way', 'Links an earlier start to time for the catch or throw', 'Does not promise an out']),
      ask(
        branch({ id: 'inf-u1-l1-e3-wet-infield', concept: 'inf-ready-step', tier: 4, prompt: 'New situation. You are playing third base after a rain shower. The first grounder of the inning skidded low instead of bouncing up.', sources: [FIELD], explanation: 'Use new information to adjust your plan, but keep a balanced stance so you can still react to what really happens.', limitation: JUDGEMENT }, [
          ['before', 'A strong hitter is up. What do you do before the pitch?', [
            ['Start on your knees, because the ball will stay low', 0, 'You would be stuck there if the ball went to either side.', 'after'],
            ['Expect a skid and set up low and balanced', 1, 'Yes. The plan has changed but your weight can still go either way.', 'after'],
            ['Change nothing, since one ball is not proof', 0.5, 'One ball is a small sample, but the wet ground supports it. A small adjustment costs you little.', 'after']]],
          ['after', 'The hitter tops a soft ball that stops skidding and slows on the grass. What should your first step be?', [
            ['Back, to wait for the skid you planned for', 0, 'The plan was for a hard ball. You can see that this one is slow.', null],
            ['Sideways, to get your body behind the ball', 0, 'It is not being hit past you. Its lack of speed is the problem.', null],
            ['In toward the ball, because it is losing speed', 1, 'Yes. You planned for one thing and still reacted to another.', null]]]]),
        reasoning({ id: 'inf-u1-l1-e3r-machine-reps', concept: 'inf-ready-step', tier: 4, prompt: 'On Monday a player fields balls from a machine that feeds every five seconds. The first step looks very quick. On Saturday, in a game, the same player looks slower to start. Explain what might be happening.', explanation: 'A quick start is partly movement and partly reading. A steady machine can remove the reading, so the two tests measure different things.', limitation: 'Both the machine idea and the game idea need testing. This story alone does not prove either.' },
          [['The player got slower between Monday and Saturday', 0, 'That is a conclusion. You only know that the starts looked different.'], ['The machine gave a regular rhythm that a hitter does not', 1, 'Yes. That is a real difference between the two settings.'], ['Games are harder than practice', 0.5, 'Often true but too general. Name what was different.']],
          [['The player may have been moving on the rhythm, not on the ball', 1, 'Yes. Knowing when the ball will come can look like quickness.'], ['Machines always make players worse in games', 0, 'Always is too strong. Machine work can still help the catch and throw.'], ['The player must have been afraid of the ball', 0, 'Nothing in the story tells you what the player felt.']],
          [['We do not know the brand of the machine', 0, 'The brand is not important here. The timing of the feeds is.'], ['No one can ever judge a first step', 0, 'You can judge it with a good view of contact and the feet.'], ['We have no equal test, such as live hitting on both days', 1, 'Yes. Matching the conditions would make the comparison fair.']])),
    ],
    takeaway: 'Be balanced at contact so your first movement goes toward the ball.',
    goDeeper: [FIELD, PROG],
    stretch: 'At practice, ask a teammate to film only your feet for ten pitches. Check whether you are balanced when the ball reaches the hitter.',
  }),
  lesson({
    id: 'inf-u1-l2-hop-choice', unit: 'inf-u1-hop', title: 'Choose a hop, then show the glove',
    objective: 'Tell easy hops from in-between hops and use your feet and glove to deal with both.',
    concepts: ['inf-hop-selection', 'inf-glove-angle'], prerequisites: ['inf-u1-l1-ready'], minutes: 13, positions: ['IF'],
    steps: [
      read('Predict the easy catch', [
        'Follow the bouncing ball in the picture. Pick the two places where you would most like your glove to meet it. Then pick the worst place.',
        'A short hop is caught just after the bounce, before the ball climbs. A long hop gives you more time to see the ball after its bounce. Both are useful choices.',
        'The hard one is in between. It bounces a few feet in front of you and is rising quickly when it reaches the glove.',
      ], [HOP, FIELD], { diagram: 'hop-timing' }),
      watch('What can you see from here?', 'clip-inf-around-horn', 'Watch at normal speed. Which parts of the fielding play are clear, and which part would you only be guessing at?', [
        [1066.1, 'The infielder is low at the ball. You can see posture. You cannot see exactly how the last hop met the glove.'], [1066.6, 'The throw to second begins about half a second later.'], [1067.9, 'A runner is sliding as the fielder at second receives and throws.']]),
      ask(
        choice('missing-evidence', { id: 'inf-u1-l2-e1-which-camera', concept: 'inf-hop-selection', tier: 3, clip: 'clip-inf-around-horn', prompt: 'A friend watches this clip and says the infielder took a short hop. What extra view would test that claim best?', sources: [HOP], explanation: 'A hop is named by where the ball bounces compared with the glove. You need a view that shows both clearly.' }, [
          ['The same wide shot, played at a slower speed', 0, 'Slowing it down does not add detail the camera never recorded.'],
          ['A low side view of the last bounce and glove', 1, 'Yes. It shows the distance between the bounce and the catch.'],
          ['A close view of the first baseman catching the relay', 0, 'That is the other end of the play. It cannot show the fielder\'s hop.'],
          ['A full count of every bounce from the bat to the glove', 0.5, 'This helps describe the path, but it does not show how close the last bounce was to the glove.']]),
        choice('observation', { id: 'inf-u1-l2-e1r-fair-note', concept: 'inf-hop-selection', tier: 3, clip: 'clip-inf-routine', prompt: 'New play. You are writing one line of film notes about this ground ball. Which note stays within what the camera shows?', explanation: 'Good notes describe posture and order. The hop and the reason behind it need a closer view.' }, [
          ['The fielder chose a long hop by standing near the grass', 0, 'You can see the area of the field. The hop and the choice are guesses.'],
          ['The fielder misread the ball and got lucky with the last hop', 0, 'Nothing in the film shows a misread or luck.'],
          ['The fielder gets low to the ball, then throws it toward first', 1, 'Yes. Both events are visible and in the right order.']])),
      read('Feet choose, glove receives', [
        'Your feet can change the hop. A step in may let you catch the ball right after it bounces. Giving a little ground may turn a hard hop into a longer one.',
        'You do not always get that choice. On a hard ball your job may be to stay balanced, keep the glove low and open and react.',
        'Open means the pocket faces the ball. Start low, because it is easier to follow a ball up than to chase it down.',
      ], [FIELD, HOP]),
      compare('One play, two cameras', { clip: 'clip-inf-around-horn' }, { clip: 'clip-inf-around-horn-side' }, 'These show the same play. Write down one thing about the fielder\'s feet that you can see on the right but not on the left. Then name one thing the left view shows better.', 'Camera angle is the big difference. The closer view helps with feet and the wide view helps with runners and the whole play. The replay may not run at real speed, so do not time the exchange from it.'),
      ask(
        choice('scenario', { id: 'inf-u1-l2-e2-no-time', concept: 'inf-hop-selection', tier: 3, diagram: 'hop-timing', prompt: 'You are at third base. A hard one-hopper is about to reach you at an in-between height. There is no time to move your feet. What gives you the best chance?', sources: [FIELD, HOP], explanation: 'When the hop cannot be chosen, present the glove well and keep the ball near you. You may still have a play after a knockdown.', limitation: JUDGEMENT }, [
          ['Charge through it anyway so that you turn it into a short hop', 0, 'There is no time for that step. Starting it would leave you moving and off balance.'],
          ['Open the glove low, and keep the ball in front', 1, 'Yes. A blocked ball at your feet can still become an out.'],
          ['Turn your head and swing the glove upward', 0, 'You stop seeing the ball, and a swinging glove meets it for only an instant.'],
          ['Drop to both knees at once on every hard ball', 0.5, 'It can help block one ball, but as a rule it makes the throw slow and balls to the side harder.']]),
        choice('alternative', { id: 'inf-u1-l2-e2r-ball-pops-out', concept: 'inf-glove-angle', tier: 3, prompt: 'A second baseman keeps getting to good short hops on time, but the ball hits the glove and pops out. Side video shows the palm facing the ground until the ball arrives. What is the best change to try?', sources: [FIELD], explanation: 'The feet did their job, since the hop was good. The visible problem is that the pocket is not facing the ball.', limitation: 'Other causes are possible, such as a stiff glove. Test one change at a time.' }, [
          ['Take another step back to get a longer hop', 0, 'The hop is already a good one. This changes the part that works.'],
          ['Squeeze the glove earlier, before the ball reaches it', 0, 'Closing early makes the opening smaller.'],
          ['Turn the pocket toward the ball before it arrives', 1, 'Yes. The glove is then open before the ball arrives.'],
          ['Buy a larger glove so the ball cannot escape', 0, 'A bigger glove facing the ground still faces the ground.']])),
      explain('Teach it back', 'Explain to a teammate why catching the ball a few feet after it bounces is often harder than catching it right after it bounces.', 'Right after the bounce, the ball has not had room to change much, so a low open glove can cover it. A few feet later it could be low or high and it is still climbing, so I have less time to match its height. If I can, I take a step to get closer to the bounce or give ground for a longer hop. If it is hit too hard, I keep the glove low and stay in front.', ['Compares the bounce with the place of the catch', 'Mentions that the ball is rising or its height is uncertain', 'Says the feet can sometimes change the hop', 'Admits that hard balls may leave no choice']),
      ask(
        branch({ id: 'inf-u1-l2-e3-grass-lip', concept: 'inf-hop-selection', tier: 4, prompt: 'New field. In warmups you notice that balls jump when they hit the raised edge where the grass meets the dirt. You are playing second base.', sources: [HOP, FIELD], explanation: 'Notice the surface before the game, use your feet to avoid the bad spot when you can, and adapt when you cannot.', limitation: JUDGEMENT }, [
          ['setup', 'A medium grounder will reach that edge just before it reaches you. You have time to move. What do you prefer?', [
            ['Stay put with the edge a few feet in front of you', 0, 'That puts the odd bounce in the hardest place, just before the glove.', 'hard'],
            ['Move in and meet the ball before it reaches the edge', 1, 'Yes. You take the bad bounce out of the play.', 'hard'],
            ['Go far back so you can watch the bounce settle', 0.5, 'It gives you a longer look, but costs time on a medium ball. It suits a hard ball better.', 'hard']]],
          ['hard', 'Next batter. The ball is hit much harder and will strike the edge before you can get there. What now?', [
            ['Sprint in as before, because it worked last time', 0, 'This ball is faster. You would meet it at the edge while running.', null],
            ['Lift the glove to your chest, since you know it will jump', 0, 'It might jump. If it skids, a high glove leaves a gap below.', null],
            ['Hold your ground, glove low, ready to rise', 1, 'Yes. You prepare for a jump without betting on it.', null]]]]),
        order({ id: 'inf-u1-l2-e3r-hop-plan', concept: 'inf-hop-selection', tier: 3, prompt: 'A medium grounder is hit toward you and you have time to pick your hop. Put the plan in order.', sources: [HOP, FIELD], explanation: 'You cannot choose a meeting point until you read the ball, and the feet have to settle before the glove can do its job well.', limitation: 'On a hard ball these steps run together and some disappear.' }, [
          'Read the speed and the height of the bounces', 'Pick the hop you want to meet', 'Adjust your steps to reach that spot', 'Settle with the glove low and open', 'Watch the ball into the glove'])),
    ],
    takeaway: 'Use your feet to find a short or long hop. If you cannot, keep the glove low and open.',
    goDeeper: [HOP, FIELD],
    stretch: 'Have a partner roll 15 medium grounders. Before each catch, call out "short" or "long." Count how often your call matched the hop you got.',
  }),
  lesson({
    id: 'inf-u1-l3-exchange', unit: 'inf-u1-hop', title: 'Feet set up the throw and the feed',
    objective: 'Match your footwork and type of feed to the distance, and know when to settle for one out.',
    concepts: ['inf-transfer-feet', 'inf-feeds-pivots'], prerequisites: ['inf-u1-l2-hop-choice'], minutes: 14, positions: ['IF'],
    steps: [
      read('Predict the throw from the feet', [
        'Look at the order in the picture. Imagine a ball in your glove and second base to your left. What has to move before your hand can throw well?',
        'A common teaching order is feet, hands, throw. The feet turn you toward the target while the ball moves from glove to hand.',
        'Distance matters too. Close to the base, a short underhand feed is usually enough. From farther away, use an overhand throw. Aim near the chest.',
      ], [PROG, DP], { diagram: 'sequence-chain' }),
      watch('A short feed and a quick turn', 'clip-inf-short-feed', 'Watch at normal speed. Count how many different players touch the ball before it reaches first.', [
        [6214.1, 'The infielder fields low, a short distance from second.'], [6214.86, 'A teammate has the ball at second. That took less than a second from the low position.'], [6215.04, 'The teammate leaves the ground while throwing.'], [6216.2, 'The ball reaches first.']]),
      ask(
        order({ id: 'inf-u1-l3-e1-event-order', concept: 'inf-feeds-pivots', tier: 2, clip: 'clip-inf-short-feed', prompt: 'Put the events of this play in the order you see them.', explanation: 'The first fielder does not have to be fast alone. Each event gives the next player time and a ball they can handle.' }, [
          'The infielder gets low and fields the ball', 'The ball travels a short way to second', 'The teammate has the ball at second', 'The teammate leaves the ground and throws', 'The ball reaches first']),
        frame({ id: 'inf-u1-l3-e1r-feet-turning', concept: 'inf-transfer-feet', tier: 3, clip: 'clip-inf-around-horn-side', prompt: 'Different play. Find the moment that shows the feet and hands working together: the fielder has the ball and the lower body is lining up with the target.', sources: [PROG], explanation: 'Near 1089.50 the infielder has the ball and the feet are turning toward second. Moments earlier the fielder is still getting to it.', limitation: 'The feet turn over several frames, so the accepted window is wide.' }, 1089.5, 0.2, 0.4, [
          [1088.9, 'Getting to the ball'], [1091.3, 'Slide at second'], [1089.5, 'Ball secured, feet turning'], [1093.1, 'Relay reaches first']])),
      read('One sure out first', [
        'A double play is two jobs. The first job is one sure out. If the feed is off line, go and get the ball before you think about first base.',
        'Coaches teach different pivots. What they share is a controlled arrival, a clean catch and a throwing lane away from the runner.',
        'Film here shows the order and the general movement. It does not show the grip or the exact feed, so practice those with a coach.',
      ], [DP]),
      compare('Long throw or short feed', { clip: 'clip-inf-around-horn' }, { clip: 'clip-inf-short-feed' }, 'Both balls go to second and then first. Compare how far the first fielder is from second. How would you expect the footwork and the feed to change?', 'The distance to second is very different, so you cannot call one fielder quicker by timing the feeds. Ball speed and runner speed may differ as well. The wide camera also hides the hands.'),
      ask(
        choice('scenario', { id: 'inf-u1-l3-e2-wide-feed', concept: 'inf-feeds-pivots', tier: 3, prompt: 'Runner on first, nobody out. You are the second baseman covering second. The third baseman\'s throw is coming in low and three feet to the outfield side of the bag. What is your first priority?', sources: [DP], explanation: 'You cannot relay a ball you do not have. Secure it, take the out at second if you can, and then decide about first.' }, [
          ['Keep your foot on the base and stretch only as far as it allows', 0.5, 'If you can reach it, this gets the out. At three feet off and low, the ball could get past you and move both runners up.'],
          ['Start your turn to first and try to catch it on the way', 0, 'Turning early takes your body and eyes away from a ball that is already hard to catch.'],
          ['Move off the base if you must and secure the ball', 1, 'Yes. Then see whether the base or first is still available.'],
          ['Let it go so the outfielder can back you up', 0, 'That gives up any out and lets the runners keep going.']]),
        choice('scenario', { id: 'inf-u1-l3-e2r-from-the-hole', concept: 'inf-feeds-pivots', tier: 3, prompt: 'Runner on first. You are the shortstop and field a ball deep to your right, near the third-base side. The second baseman is about to reach second. Which feed suits this play?', sources: [PROG, DP], explanation: 'From that far, an underhand toss is slow and hard to aim. Set your feet and throw overhand to the chest.', limitation: JUDGEMENT }, [
          ['A firm overhand throw, chest high', 1, 'Yes. The distance calls for a real throw that is still easy to catch.'],
          ['An underhand toss, because feeds to second are always underhand', 0, 'Underhand feeds suit short distances. This one is long.'],
          ['A high arc, so the second baseman has more time to get there', 0, 'The ball would hang while the runner closes in. The teammate is nearly there already.'],
          ['No throw, because a ball in that spot is never a double play', 0, 'It may be hard, but the force at second can still be a good out.']])),
      explain('Teach it back', 'Explain why an infielder five steps from second and a third baseman should not use the same feed. Mention the feet and the receiver.', 'Close to the base, I can stay low and give a firm underhand feed that my teammate sees early. A third baseman is much farther away, so the feet have to turn toward second and the throw is overhand. In both cases I want the ball near the chest. If either feed is off line, the receiver should get the ball first and forget the double play.', ['Uses distance to choose the feed', 'Says how the feet line up with the target', 'Gives the receiver a ball that is easy to handle']),
      ask(
        branch({ id: 'inf-u1-l3-e3-step-on-third', concept: 'inf-transfer-feet', tier: 4, prompt: 'New play. You are at third base with runners on first and second and one out. A high chopper takes you toward the bag.', sources: [PROG, DP], explanation: 'Choose the nearest sure out, then let your balance decide whether a second throw makes sense.', limitation: JUDGEMENT }, [
          ['near', 'You catch the ball one step from third base. The runner from second is still well away. What is the best first move?', [
            ['Throw to second to begin the usual double play', 0.5, 'There is a force there, but it needs a throw and a catch. You are one step from a sure out.', 'balance'],
            ['Step on third for the force out on the lead runner', 1, 'Yes. It is the closest out and nobody else has to handle the ball.', 'balance'],
            ['Run toward the runner from second to make a tag', 0, 'With a force in effect you only need the base, and chasing takes you away from it.', 'balance']]],
          ['balance', 'You touch third, but your momentum carries you two steps into foul ground. The batter is fast and almost at first. What now?', [
            ['Throw across your body right away, since any throw is worth trying', 0, 'Off balance and late, this throw risks a lot for a small chance.', null],
            ['Throw to second without looking, in case someone left the base', 0, 'A blind throw could turn one good out into an extra base.', null],
            ['Plant, look, and hold the ball', 1, 'Yes. You have two outs and no good play left.', null]]]]),
        choice('scenario', { id: 'inf-u1-l3-e3r-dropped-exchange', concept: 'inf-transfer-feet', tier: 4, prompt: 'You are the shortstop with nobody on. You field a routine grounder, but the ball slips out during the exchange and stops by your foot. The batter is only halfway to first. What is the best response?', sources: [PROG], explanation: 'You still have time if you use it well. Pick up the ball cleanly, rebuild your feet and make the throw you would normally make.', limitation: JUDGEMENT }, [
          ['Scoop it with the glove and flip it to first in one motion', 0, 'It feels fast, but a glove flip from shortstop is hard to aim over that distance.'],
          ['Leave it and hold up your hand to show the mistake', 0, 'The play is alive and an out is still possible.'],
          ['Grab it and throw at once from whatever position you are in', 0.5, 'Urgency is right. But with the batter halfway, you have time to line up your feet.'],
          ['Pick it up cleanly, set your feet again and then throw', 1, 'Yes. A calm second try still beats a rushed one here.']])),
    ],
    takeaway: 'Line up your feet, choose a feed that fits the distance and make sure of the first out.',
    goDeeper: [PROG, DP, SSF],
    stretch: 'With a partner, make five feeds from 5 steps and five from 20 steps. Ask how many arrived near the chest, and which ones they saw early.',
  }),
]
