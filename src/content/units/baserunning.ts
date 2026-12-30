import { ask, branch, choice, compare, explain, frame, lesson, order, read, reasoning, watch } from '../build.ts'
import type { Lesson, Unit } from '../schema.ts'

const LEAD = 'src-run-lead', READ = 'src-run-reading', RE = 'src-run-expectancy', BALK = 'src-run-balk', DIRT = 'src-run-dirt', PROGRAM = 'src-run-program'
const JUDGEMENT = 'This is coaching judgement, not a measured rule. Your coach may teach a different detail.'
const MLB = 'These are MLB averages for 2021 to 2024. Your league, the next hitters, the score and the inning can change the choice.'

export const unit: Unit = {
  id: 'run-u1-leads',
  academy: 'baserunning',
  title: 'Leads, reads and risk',
  summary: 'Take a lead you can return from, read the pitcher without guessing and weigh the next base against the out.',
  lessons: ['run-u1-l1-primary', 'run-u1-l2-pitcher-read', 'run-u1-l3-risk'],
  challenge: [
    frame({ id: 'run-u1-c1-past-the-fielder', concept: 'run-turns-tags', tier: 3, clip: 'clip-run-advance', prompt: 'A runner has to deal with the ball and the fielders. Find the moment when this runner gets through the crowded part of the path to second.', explanation: 'The runner passes close to the fielder near 4893.40. The fielder already has the ball, since about 4892.90.', limitation: 'The wide camera makes the exact distance between the two players hard to judge.' }, 4893.4, 0.2, 0.4, [
      [4892.06, 'Runner between the bases'], [4895.3, 'Play at first'], [4893.4, 'Runner passes the fielder'], [4892.9, 'Ball fielded']]),
    choice('alternative', { id: 'run-u1-c2-leaning-runner', concept: 'run-primary-secondary', tier: 3, diagram: 'lead-distance', prompt: 'A runner has been picked off twice this month with an average-sized lead. Video shows the weight over the right foot, toward second, while the pitcher is still set. What should change first?', sources: [LEAD], explanation: 'The length of the lead is only one part. A lean toward second has to be undone before the runner can return.', limitation: 'Two pickoffs are a small sample, but the lean is something you can see and test.' }, [
      ['Cut the lead in half on every pitcher from now on', 0.5, 'It makes the return shorter, but gives up ground and leaves the lean in place.'],
      ['Keep the weight balanced until the pitcher commits', 1, 'Yes. The runner can then go either way.'],
      ['Dive back on every pitch to be on the safe side', 0, 'That gives up every secondary lead, even when the pitch goes home.'],
      ['Leave earlier, so the pickoff throw arrives behind the runner', 0, 'Leaving before you read the pitcher makes a pickoff easier.']]),
    reasoning({ id: 'run-u1-c3-stretch-to-third', concept: 'run-risk', tier: 5, prompt: 'You lead off an inning with a clear double and think about trying for third. A table lists 1.14 expected runs with a runner on second and nobody out, and 0.27 with nobody on and one out. The value for a runner on third is not on your sheet. Reason through it.', sources: [RE], explanation: 'If you are out at third, the inning drops from 1.14 to 0.27, a loss of 0.87. You need the value at third before you can work out an exact break-even point.', limitation: MLB },
      [['Being out would cost about 0.87 expected runs', 1, 'Yes. 1.14 - 0.27 = 0.87.'], ['Being out would cost about 0.27 expected runs', 0, 'That is what is left after the out. The cost is the drop from 1.14.'], ['Being out would hurt', 0.5, 'Right direction, but you have the numbers to say how much.']],
      [['Third base is always worth the risk with nobody out', 0, 'Always ignores the large cost you just worked out.'], ['You are already in a strong place, so be nearly sure', 1, 'Yes. The more you already have, the more an out takes away.'], ['Outs early in an inning cost very little', 0, 'The table shows the opposite. The first out can take away a lot.']],
      [['The table is no use, because it is about MLB', 0, 'The numbers may shift, but the size of the drop is still a helpful guide.'], ['The distance from second to third is not given', 0, 'It is the same distance as between other bases. That is not what is missing.'], ['Without the value at third, you cannot give an exact break-even', 1, 'Yes. You know the cost, but not the exact gain.']]),
    choice('missing-evidence', { id: 'run-u1-c4-first-pitch-pickoffs', concept: 'run-pitcher-read', tier: 4, prompt: 'Your scouting sheet says, "All three of this pitcher\'s pickoff throws came before the first pitch to a new hitter. Stay close then." What missing number matters most?', sources: [READ], explanation: 'You need to know how often the pitcher did the same thing without a pickoff. Three throws from 5 chances and three throws from 60 chances are very different habits.', limitation: 'Even a real habit can change once a pitcher notices it.' }, [
      ['The speed of each of the three pickoff throws', 0, 'That helps you judge your lead. It does not show when the throws come.'],
      ['The number of bases stolen against this pitcher this year', 0.5, 'Useful for deciding whether to run, but it does not test this timing pattern.'],
      ['The number of pickoffs this pitcher threw last season in total', 0, 'A total would not tell you when in the at-bat they happened.'],
      ['How often the pitcher did not throw over at that time', 1, 'Yes. You need the times it did not happen, too.']]),
    branch({ id: 'run-u1-c5-third-one-out', concept: 'run-turns-tags', tier: 4, prompt: 'You are on third with one out in the middle innings. The game is close.', sources: [PROGRAM], explanation: 'A line drive can be caught before you can return, so protect against the double play. On a deep fly you have time to tag and still score.', limitation: 'Teams use different rules with a runner on third. Know your sign before the pitch.' }, [
      ['liner', 'The hitter smokes a line drive toward the shortstop. What is your first move?', [
        ['Break for home, because a hard-hit ball usually gets through', 0, 'If it is caught, you have no time to get back and the inning is over.', 'deep'],
        ['Keep drifting down the line until you see what happens', 0, 'Each step makes the return longer on the ball most likely to double you off.', 'deep'],
        ['Get back toward third and watch whether it gets through', 1, 'Yes. If it gets through, you can still score from there on most hits.', 'deep']]],
      ['deep', 'The line drive goes foul. On the next pitch, the hitter sends a deep fly ball to center. What now?', [
        ['Tag up and leave after the catch', 1, 'Yes. The depth gives you time, and you can score even if it falls in.', null],
        ['Go halfway so you can score faster if it drops', 0.5, 'You would score if it drops, but on a catch you must go back first and may lose the run.', null],
        ['Run home on contact, since the ball is so deep', 0, 'You must touch third again after a catch, so leaving early throws the run away.', null]]]]),
  ],
  review: [
    order({ id: 'run-u1-r1-tag-order', concept: 'run-turns-tags', tier: 2, prompt: 'You are on second when a deep fly ball is hit to right field. You decide to tag up. Put your steps in order.', sources: [PROGRAM], explanation: 'Go back early enough to be still and ready. The catch is your signal, and the coach helps once you are running.', limitation: JUDGEMENT }, [
      'Read that the ball is deep', 'Return to second base', 'Set one foot on the base and watch the ball', 'Push off once it is caught', 'Look to the third-base coach for a slide or stop sign']),
    choice('myth', { id: 'run-u1-r2-bigger-is-better', concept: 'run-primary-secondary', tier: 2, diagram: 'lead-distance', prompt: '"The bigger your primary lead, the better a runner you are." Which reply is best?', sources: [LEAD], explanation: 'A longer lead shortens the run to second. It has value only if you can still return and get a good start.' }, [
      ['True, because every extra step makes the next base closer', 0, 'It does make the base closer, but it also makes the way back longer.'],
      ['A lead only helps if you can get back', 1, 'Yes. Return, balance and start all matter with distance.'],
      ['False, because the size of a lead has no effect on a steal', 0, 'A longer lead does shorten the run. It is one of several parts.']]),
    frame({ id: 'run-u1-r3-ball-gone', concept: 'run-pitcher-read', tier: 3, clip: 'clip-pit-lhp-live', prompt: 'Imagine you are on first. Find the moment when the pitch is out of the pitcher\'s hand, so this pitcher can no longer throw to your base.', explanation: 'The front foot is down near 3.18, the arm comes forward and the ball has left the hand by about 3.40.', limitation: 'The clip does not show a runner. The catcher could still throw to first after catching the pitch.' }, 3.4, 0.15, 0.3, [
      [3.4, 'Ball has left the hand'], [2.65, 'Top of leg lift'], [1.7, 'Early in the clip, before the top of the lift'], [2.98, 'Body moving forward']]),
    choice('scenario', { id: 'run-u1-r4-two-out-gap', concept: 'run-turns-tags', tier: 2, prompt: 'You are on first with two outs. The hitter drives a ball into the gap. How should you run?', explanation: 'With two outs a catch ends the inning, so there is nothing to save by waiting. Run at once and let the coach see the ball for you.', limitation: JUDGEMENT }, [
      ['Go halfway and stop until you see the ball land', 0, 'That fits fewer than two outs. With two outs it only costs you bases.'],
      ['Tag up at first, in case the ball is caught', 0, 'A catch would be the third out. Tagging gains you nothing.'],
      ['Run hard but turn to watch the ball the whole way', 0.5, 'Going on contact is right. Watching behind you slows you, and the third-base coach can guide you.'],
      ['Run hard on contact and pick up your third-base coach', 1, 'Yes. You start at once and still get information.']]),
    reasoning({ id: 'run-u1-r5-fielder-moving-away', concept: 'run-turns-tags', tier: 3, prompt: 'You single to right and make your turn at first. The right fielder is running toward the foul line, away from second, and the ball bounces off the glove and rolls a few steps. Explain whether to go to second.', explanation: 'The fielder must recover the ball, stop moving the wrong way and then throw. Those delays help you, but you still need to be moving well.', limitation: 'How far the ball rolled and your own speed could change the choice.' },
      [['The fielder made an error', 0.5, 'Maybe, but the scoring does not help you decide. Say where the ball and fielder are.'], ['The ball is loose and the fielder is moving away from second', 1, 'Yes. Both are things you can see from first.'], ['The right fielder has a poor arm', 0, 'You have not seen a throw yet.']],
      [['The fielder needs time to recover and turn before throwing', 1, 'Yes. That is time you can use.'], ['A runner should always take second on a hit to right', 0, 'Always ignores clean plays and strong throws.'], ['The first baseman will block the throw', 0, 'You should not count on that, and it is not the reason to go.']],
      [['We do not know the name of the fielder', 0, 'A name would not change what you can see.'], ['Nobody can judge this while running', 0, 'It is hard, but runners do read this kind of play.'], ['If you had slowed at first, the chance may be gone', 1, 'Yes. The same bobble helps only a runner who is ready.']]),
    choice('scenario', { id: 'run-u1-r6-ball-in-front', concept: 'run-risk', tier: 3, prompt: 'You are on second with nobody out, first base empty. A routine grounder goes to the shortstop, in front of you. What should you usually do?', sources: [RE], explanation: 'You are not forced to run. With nobody out, a runner on second is worth 1.14 expected runs on average, so an easy out at third is a poor trade.', limitation: MLB }, [
      ['Hold, then look to move up once the throw goes to first', 1, 'Yes. The throw across the field gives you a safer chance.'],
      ['Run on contact, because ground balls always move runners up', 0, 'This one is in front of you, so the throw to third is short.'],
      ['Run back and stay on second whatever happens', 0.5, 'It avoids the out, but you may miss a chance to advance once the throw crosses the field.'],
      ['Stop in the fielder\'s way so the ball is harder to see', 0, 'A runner must not get in the way of a fielder playing a batted ball. You could be called out.']]),
  ],
}

export const lessons: Lesson[] = [
  lesson({
    id: 'run-u1-l1-primary', unit: 'run-u1-leads', title: 'A lead you can use both ways',
    objective: 'Separate primary and secondary leads and choose a distance you can return from.',
    concepts: ['run-primary-secondary'], prerequisites: [], minutes: 11, positions: [],
    steps: [
      read('Predict first', [
        'Look at the lead in the picture. Guess what limits it most: the runner\'s speed, the runner\'s courage or the way back to the base.',
        'The primary lead is the ground you take before the pitcher moves. The secondary lead is the extra ground you take after the pitcher commits to throwing home.',
        'A longer lead makes the next base closer. It also makes the return longer. There is no single safe number for young players, so you have to learn your own.',
      ], [LEAD, PROGRAM], { diagram: 'lead-distance' }),
      watch('After the pitch', 'clip-run-return', 'Watch at normal speed. Keep your eyes on the runner in blue between first and second. What does the runner do when nothing happens?', [
        [7848.2, 'The runner is well off first.'], [7852.2, 'Moving back toward the base.'], [7856, 'Close to the base again.']]),
      ask(
        frame({ id: 'run-u1-l1-e1-return-complete', concept: 'run-primary-secondary', tier: 2, clip: 'clip-run-return', prompt: 'A lead is a trip out and a trip back. Find the moment when this trip is nearly finished.', explanation: 'The runner moves back from about 7851 to 7856 and is close to the base near the end of the clip.', limitation: 'The pitch came before this view, so you see only the way back.' }, 7856, 0.25, 0.6, [
          [7852.2, 'Moving back'], [7856, 'Close to the base'], [7848.2, 'Well off first'], [7854.2, 'Still on the way back']]),
        choice('scenario', { id: 'run-u1-l1-e1r-eyes-on-ball', concept: 'run-primary-secondary', tier: 2, prompt: 'You took a secondary lead and the hitter did not swing. The catcher is holding the ball and looks relaxed. What should you do on the way back to first?', sources: [DIRT], explanation: 'The play is still alive while the catcher or first baseman could use the ball. Know where it is until you are back.', limitation: JUDGEMENT }, [
          ['Turn away and walk, since the pitch is over', 0, 'The pitch is over but the play is not. A quick throw could catch you off the base.'],
          ['Stand still so the catcher does not notice you', 0, 'You are in open view and standing still leaves you far from the base.'],
          ['Return promptly and keep your eyes on the ball', 1, 'Yes. You are safe only when you are back or the ball cannot hurt you.']])),
      read('Balance sets the limit', [
        'Face the pitcher with your weight even. If you lean toward second, your way back starts with fixing the lean.',
        'When the pitcher commits home, use controlled shuffles. You want to be able to go or return when the ball reaches the hitter.',
        'Test your limit in practice, not in a close game. Add a little distance at a time and see when you can no longer get back. This is a coaching method, and your coach can help you do it safely.',
      ], [DIRT, LEAD]),
      compare('Go back or go on', { clip: 'clip-run-return' }, { clip: 'clip-run-advance' }, 'On the left the runner goes back. On the right the runner keeps going on a ground ball. What did the ball do that changed the right choice?', 'Neither clip shows the full lead before the pitch, and the cameras differ. You cannot use these clips to say which runner had the longer or better lead.'),
      ask(
        choice('scenario', { id: 'run-u1-l1-e2-find-your-number', concept: 'run-primary-secondary', tier: 3, diagram: 'lead-distance', prompt: 'You want to know how big your primary lead can be against an average pickoff move. What is the best way to find out?', sources: [LEAD], explanation: 'Your limit depends on your own start, return and reading. Practice against live moves tests all three.', limitation: JUDGEMENT }, [
          ['Use the average MLB lead, because those players are the best', 0, 'They have different speed, strength and experience. Their number is not made for you.'],
          ['Add half a step at a time against live throws in practice', 1, 'Yes. You learn where your own return begins to fail.'],
          ['Take the biggest lead you can in the first inning and see', 0, 'An out in a game is an expensive way to learn.'],
          ['Copy a teammate who runs the same time to first', 0.5, 'It is a sensible starting guess, but reaction and return can differ between equal runners.']]),
        choice('scenario', { id: 'run-u1-l1-e2r-not-held-on', concept: 'run-primary-secondary', tier: 3, prompt: 'Your team is batting. You are on first and the first baseman is playing well behind you, not on the base. What does that change?', sources: [LEAD, READ], explanation: 'A pickoff now needs the first baseman to run to the base. You can usually take more ground, but the fielder could sneak in behind you.', limitation: JUDGEMENT }, [
          ['Nothing, because a lead should be the same length every time', 0, 'A lead is a response to the situation. This one gives you more room.'],
          ['You can walk to second, as nobody can throw to first', 0, 'The first baseman can still run in for a throw, and the pitcher can throw to second.'],
          ['You can stop watching the pitcher and just watch the hitter', 0, 'The pitcher still has the ball and starts everything.'],
          ['Take more ground, but keep checking where that fielder is', 1, 'Yes. Use the room, but do not let anyone sneak in behind you.']])),
      explain('Teach it back', 'Explain the difference between a primary and a secondary lead to a new teammate. Include one reason not to take the longest lead you can.', 'My primary lead is where I stand before the pitcher moves. Once the pitch is going home, I shuffle farther, and that is my secondary lead. I want to be balanced when the ball gets to the hitter so I can run or return. If my lead is so long that I cannot get back, it does not help me, because a good throw gets me out.', ['Uses the pitcher\'s commitment to separate the two', 'Mentions being able to go or return', 'Gives a real cost of too much lead']),
      ask(
        branch({ id: 'run-u1-l1-e3-lead-at-second', concept: 'run-primary-secondary', tier: 4, prompt: 'New base. You are on second with one out. You have a lead that felt safe when the shortstop was in the normal position.', sources: [LEAD, PROGRAM], explanation: 'A lead is never finished. It changes with the fielder behind you, then grows when the pitch goes home.', limitation: 'Your third-base coach may call out the infielders for you. Teams use different words.' }, [
          ['sneak', 'The pitcher is still set. You hear the shortstop running toward second behind you. What do you do?', [
            ['Break for third, since the shortstop has left a gap', 0, 'The pitcher still has the ball and could throw to either base.', 'home'],
            ['Move back toward second', 1, 'Yes. The safe distance shrinks when a fielder gets to the base.', 'home'],
            ['Hold the same lead, because it was safe a moment ago', 0, 'It was safe because nobody was near the base. That has changed.', 'home']]],
          ['home', 'The shortstop returns to position and the pitcher now throws home. What next?', [
            ['Stay close to second, because of what just happened', 0, 'That danger has passed. You would give up ground you may need on a hit.', null],
            ['Run toward third until the ball is hit or caught', 0.5, 'Gaining ground is right, but running without control makes it hard to return on a take.', null],
            ['Shuffle toward third under control, ready to stop', 1, 'Yes. You gain ground and can still go back on a take.', null]]]]),
        order({ id: 'run-u1-l1-e3r-lead-sequence', concept: 'run-primary-secondary', tier: 3, prompt: 'Put a full lead at first base in order, starting while you are standing on the base.', sources: [PROGRAM, DIRT], explanation: 'Get your information while you are safe. Take ground in two parts, then make a choice when the ball reaches the hitter.', limitation: JUDGEMENT }, [
          'Get the sign and check where the ball is', 'Move out to your primary lead, facing the pitcher', 'Hold your balance and watch for the first move', 'Shuffle once the pitcher commits home', 'Go or return after reading the ball at the plate'])),
    ],
    takeaway: 'A good lead lets you go or get back. Add ground when the pitcher commits home.',
    goDeeper: [LEAD, DIRT, PROGRAM],
    stretch: 'With a coach, mark three primary leads one step apart. Return on five live moves from each and write down how many times you were clearly back in time.',
  }),
  lesson({
    id: 'run-u1-l2-pitcher-read', unit: 'run-u1-leads', title: 'Read the pitcher without guessing',
    objective: 'Look for a useful cue in a delivery, test it and stay honest about what you do not know.',
    concepts: ['run-pitcher-read'], prerequisites: ['run-u1-l1-primary'], minutes: 13, positions: [],
    steps: [
      read('Predict the honest cue', [
        'You are in the lead shown in the picture. The pitcher\'s head, shoulders, hands and feet can all move. Which would you trust most? Pick one and give a reason.',
        'Heads and eyes are easy to fake. Feet and body weight matter more because the pitcher needs them to throw. Even so, reading a pitcher is not an exact science.',
        'We do not have a verified pickoff clip yet. This lesson uses a picture and film of pitches thrown home. You will learn what going home looks like, but not what a real pickoff looks like next to it.',
      ], [READ], { diagram: 'lead-distance' }),
      watch('A pitch going home', 'clip-pit-lhp-live', 'The camera is on the first-base side. Imagine you are the runner on first. Watch at normal speed and say "home" when you are sure.', [
        [2.65, 'The top of the leg lift. The pitcher has not yet moved forward.'], [2.98, 'The body is moving toward the plate.'], [3.18, 'The front foot is down.'], [3.4, 'The ball has left the hand.']]),
      ask(
        frame({ id: 'run-u1-l2-e1-still-undecided', concept: 'run-pitcher-read', tier: 3, clip: 'clip-pit-lhp-live', prompt: 'A left-hander\'s leg lift can hold a runner still. Find the point where the leg is highest and the move toward the plate has not started.', sources: [READ], explanation: 'The lift peaks near 2.65 and the body moves forward from about 2.86. Between them is the short time when a runner may still be unsure.', limitation: 'This clip shows a pitch home. It cannot show how this pitcher would look on a pickoff.' }, 2.65, 0.15, 0.3, [
          [2.98, 'Body moving forward'], [3.4, 'Ball has left the hand'], [1.7, 'Early in the clip, before the top of the lift'], [2.65, 'Top of the leg lift']]),
        choice('observation', { id: 'run-u1-l2-e1r-cost-of-waiting', concept: 'run-pitcher-read', tier: 3, clip: 'clip-pit-rhp-high', prompt: 'New pitcher. The knee is at the top near 2.85, the front foot is down near 3.45 and the ball is in flight by about 3.69. If a runner waits for the ball to be in flight, about how much time passes after the top of the lift?', explanation: '3.69 - 2.85 = 0.84. That is a lot of running time, which is why runners look for an earlier cue.', limitation: 'The times are approximate, and an earlier start brings more risk of being wrong.' }, [
          ['About 0.2 seconds', 0, 'That is the time from the front foot landing to the ball in flight.'],
          ['About 0.6 seconds', 0, 'That is the time from the top of the lift to the front foot landing.'],
          ['About 0.8 seconds', 1, 'Yes. 3.69 - 2.85 is 0.84.'],
          ['About 1.8 seconds', 0, 'Check the subtraction. From the top of the lift, it all takes less than a second.']])),
      read('Rules help, habits hint', [
        'A left-hander throwing to first must land the lead foot toward first. So the direction of that foot is a better cue than the eyes. The full rule has more detail, and leagues can differ.',
        'Some pitchers skip the high leg lift. That slide step gets the ball home sooner and can change your choice.',
        'A habit is a hint. If you saw it three times, say three times. Then look for a time when it did not hold.',
      ], [BALK, READ]),
      compare('Left-hander and right-hander', { clip: 'clip-pit-lhp-live' }, { clip: 'clip-pit-rhp-high' }, 'In each clip, find the first movement that makes you sure the pitch is going home. Would you see that cue from first base?', 'The cameras are on opposite sides and at very different heights, so the same movement can look earlier or later. These are also different pitchers, and neither clip shows a runner or a pickoff to compare.'),
      ask(
        choice('scenario', { id: 'run-u1-l2-e2-foot-toward-home', concept: 'run-pitcher-read', tier: 3, prompt: 'You are on first with a left-hander on the mound. The lead foot is clearly landing toward home, but this pitcher has a tricky move. How should you use what you see?', sources: [BALK, READ], explanation: 'A throw to first needs a step toward first, so the foot is strong evidence of a pitch. An umpire may not see it your way, so protect yourself if a throw does come.', limitation: 'This describes MLB rules in simple terms. Check the rules for your league.' }, [
          ['Ignore it, because a tricky pitcher can do anything', 0, 'The rule limits what the pitcher may do. That makes the foot useful.'],
          ['Trust it as a pitch, but react if a throw comes', 1, 'Yes. Use good evidence and stay ready for the exception.'],
          ['Walk toward second, since any throw would be a balk', 0, 'You would be betting on a call. If it is not called, you are out.'],
          ['Look at the eyes instead, because the feet can be faked', 0, 'It is the other way round. Eyes are free to move, while the foot has a rule.']]),
        choice('scenario', { id: 'run-u1-l2-e2r-long-hold', concept: 'run-pitcher-read', tier: 3, prompt: 'You are on first. The pitcher comes set and holds the ball much longer than before. You feel your weight starting to creep toward second. What is best?', sources: [READ], explanation: 'A long hold is meant to upset your timing. Get your balance back before you think about running.', limitation: JUDGEMENT }, [
          ['Go now, because the pitcher has to throw soon', 0, 'Soon is a guess, and you do not know where the throw will go.'],
          ['Stare at the pitcher\'s eyes until they move', 0, 'Eye movement does not tell you where the ball will go.'],
          ['Go straight back to the base and stay there', 0.5, 'Safe, and sometimes wise. But you may be able to keep a useful lead by resetting.'],
          ['Reset to an even balance and keep reading', 1, 'Yes. You take away the reason for the long hold.']])),
      explain('Teach it back', 'A teammate says, "He looks at first when he is going home. I have figured him out." Explain how you would check that idea before using it.', 'I would ask how many times you saw it and how many times he looked at first and then threw there. Eyes are easy to change. I would also watch the lead foot and the body, because the pitcher needs those to throw. If the habit holds up, I would use it as a hint and still keep a lead I can return from.', ['Asks for a count, including times it did not hold', 'Adds a body or foot cue', 'Keeps a safe way back']),
      ask(
        reasoning({ id: 'run-u1-l2-e3-chart-the-cue', concept: 'run-pitcher-read', tier: 4, prompt: 'New pitcher. From the dugout your team charts 12 moves with a runner on first. When the pitcher took a deep breath after coming set, 7 of 8 went home. With no deep breath, 1 of 4 went home and 3 were pickoffs. Evaluate the cue.', sources: [READ], explanation: 'The breath was followed by a pitch in 88 percent of cases and no breath in 25 percent. That is a promising hint from only 12 moves.', limitation: 'Pitchers can change a habit, and a dugout chart may contain mistakes.' },
          [['The pitcher usually throws home', 0.5, 'True, 8 of 12 times. But it does not use the breath, which is the cue being tested.'], ['After a breath, 7 of 8 went home', 1, 'Yes. Compared with 1 of 4, that is a clear difference in this chart.'], ['After a breath, every move went home', 0, 'One of the eight did not. That one could be the pickoff that gets you out.']],
          [['The breath may be part of the routine for a pitch', 1, 'Yes. That is a reasonable explanation that you can keep testing.'], ['The breath makes the pitcher throw home', 0, 'It goes along with a pitch. Nothing shows that it causes one.'], ['The pitcher is tired', 0, 'You cannot tell that from this chart.']],
          [['The chart did not record the runner\'s name', 0, 'The name is not needed to test this cue.'], ['The count of pitches is too large to be useful', 0, 'The problem is the opposite. There are only 12 moves.'], ['Only four moves had no breath, so the pattern could change', 1, 'Yes. A few more moves could shift those numbers a lot.']]),
        order({ id: 'run-u1-l2-e3r-scout-plan', concept: 'run-pitcher-read', tier: 4, prompt: 'You will face an unfamiliar pitcher. Put this plan in the most useful order.', sources: [READ], explanation: 'Collect before you conclude. Check the cue against new moves, then test it from a safe lead before you risk an out on it.', limitation: JUDGEMENT }, [
          'Watch from the dugout and note moves home and to first', 'Pick one body cue that seems to separate them', 'Check that cue against the next few moves', 'Use it from a lead you can return from', 'Decide whether it is good enough for a steal'])),
    ],
    takeaway: 'Trust feet and body weight more than eyes, count your evidence and keep a way back.',
    goDeeper: [READ, BALK, LEAD],
    stretch: 'From the dugout or stands, chart ten moves by one pitcher with a runner on first. Test one cue and write down each time it failed.',
  }),
  lesson({
    id: 'run-u1-l3-risk', unit: 'run-u1-leads', title: 'Is the next base worth the out?',
    objective: 'Compare the value of a base with the cost of an out, then adjust for the ball, the outs and the score.',
    concepts: ['run-risk', 'run-turns-tags'], prerequisites: ['run-u1-l2-pitcher-read'], minutes: 14, positions: [],
    steps: [
      read('Predict the price', [
        'You lead off an inning with a single and think about stretching it to second. Guess which is bigger: what you gain if you are safe or what you lose if you are out.',
        'Run expectancy is the average number of runs that score in the rest of an inning. In MLB from 2021 to 2024 it was 0.90 with a runner on first and nobody out, 1.14 with a runner on second and nobody out, and 0.27 with nobody on and one out.',
        'Safe adds 0.24. Out costs 0.63. So on average the out costs over two and a half times as much as the base gains.',
      ], [RE]),
      watch('Running on a ground ball', 'clip-run-advance', 'Watch at normal speed. Follow the runner who started at first. Notice when the fielder has the ball and where the runner is.', [
        [4892.06, 'The runner is already between the bases.'], [4892.9, 'The infielder has the ball.'], [4893.4, 'The runner passes close to the fielder.'], [4895.3, 'The play is at first, where the batter-runner is reaching the base area.']]),
      ask(
        frame({ id: 'run-u1-l3-e1-fielder-has-it', concept: 'run-risk', tier: 3, clip: 'clip-run-advance', prompt: 'The runner\'s risk changes when a fielder has the ball and can choose a base. Find the moment when that begins.', explanation: 'The infielder has the ball near 4892.90. The runner is already between the bases by then.', limitation: 'The clip does not show the calls, or how large the lead was.' }, 4892.9, 0.2, 0.4, [
          [4892.9, 'Ball fielded'], [4893.4, 'Runner passes the fielder'], [4892.06, 'Runner between the bases'], [4895.3, 'Play at first']]),
        frame({ id: 'run-u1-l3-e1r-slide-at-second', concept: 'run-risk', tier: 3, clip: 'clip-inf-around-horn', prompt: 'Different play. This time the ball goes to second. Find the moment when the runner and the play at second meet.', explanation: 'The runner slides near 1067.90 as the fielder there receives and throws. The ball left the first fielder near 1066.60.', limitation: 'The film does not show whether the runner was safe or out.' }, 1067.9, 0.25, 0.6, [
          [1066.1, 'Ball fielded low'], [1069.1, 'Stretch at first'], [1066.6, 'Throw to second'], [1067.9, 'Runner slides at second']])),
      read('The ball and the outs change the plan', [
        'On a ground ball with a runner on first, that runner is forced to go. When you are not forced, you can choose.',
        'On fly balls with fewer than two outs, a deep ball often gives you time to tag. On a shallow ball, go far enough to advance if it drops, but not so far that you cannot return.',
        'The score matters too. If your run alone does not tie the game, an extra base may be worth less than keeping an out. These are guides, and your base coach may see more than you do.',
      ], [PROGRAM, RE]),
      compare('Two grounders, two decisions', { clip: 'clip-run-advance' }, { clip: 'clip-inf-around-horn' }, 'In one clip the ball goes to first. In the other it goes to second and then first. As the runner from first, what would you have seen differently after contact?', 'The ball goes to different places and may be hit at different speeds, so you cannot give all the credit to the runner. Neither clip shows the lead at contact or the umpire calls.'),
      ask(
        choice('scenario', { id: 'run-u1-l3-e2-stretch-single', concept: 'run-risk', tier: 4, prompt: 'You lead off the third inning of a tie game with a clean single. You judge that you would reach second safely 65 percent of the time. Use 0.90 for first, 1.14 for second and 0.27 if you are out. What do the averages suggest?', sources: [RE], explanation: 'Going gives 0.65 x 1.14 + 0.35 x 0.27 = 0.84, which is less than 0.90. The break-even chance is 0.63 / 0.87, or about 72 percent.', limitation: MLB }, [
          ['Go, because 65 percent is better than an even chance', 0, 'An even chance is not the standard here. An out costs more than a base gains.'],
          ['Go, because 1.14 is higher than 0.90', 0, 'That counts only the times you are safe. You must include the 35 percent.'],
          ['Stop, because stretching a single is always a mistake', 0, 'The choice is right today but the reason is not. At a high enough chance, going makes sense.'],
          ['Stop, since going averages about 0.84', 1, 'Yes. That is a little less than the 0.90 you already have.']]),
        choice('observation', { id: 'run-u1-l3-e2r-pay-back', concept: 'run-risk', tier: 4, prompt: 'With nobody out, a runner on first is thrown out stealing. That turns 0.90 into 0.27. A successful steal turns 0.90 into 1.14. About how many successful steals does it take to make up for that one out?', sources: [RE], explanation: 'The out costs 0.63 and each steal gains 0.24. Since 0.63 / 0.24 is about 2.6, two steals fall short and three more than cover it.', limitation: MLB }, [
          ['One, because one base cancels one out', 0, 'A base and an out do not have equal value. Compare 0.24 with 0.63.'],
          ['Three, because each one wins back only 0.24', 1, 'Yes. Two steals gain 0.48, and three gain 0.72.'],
          ['Two, because the runner needs two bases to reach third', 0, 'Two steals gain 0.48, which is still less than 0.63.'],
          ['Six, because most steals are worth almost nothing', 0, 'Each adds 0.24 here. Six would gain 1.44, far more than you need.']])),
      explain('Teach it back', 'Explain to a teammate why "I was probably going to make it" is not always a good enough reason to try for the next base.', 'Probably could mean 55 percent. With nobody out, being thrown out going to second costs more than twice what the extra base gains. On MLB averages you would need to be safe about 72 percent of the time to break even. The score, the outs and who bats next can move that number. So I ask how sure I am and what the out would cost.', ['Compares the gain with the cost', 'Says that better than half may not be enough', 'Names something that could change the answer']),
      ask(
        branch({ id: 'run-u1-l3-e3-shallow-fly', concept: 'run-turns-tags', tier: 4, prompt: 'New play. You are on first with one out in a tie game. The hitter lifts a soft fly ball into shallow right. The right fielder is charging and may or may not catch it.', sources: [PROGRAM], explanation: 'You prepared for both results and then ran as soon as the ball gave you the answer.', limitation: JUDGEMENT }, [
          ['air', 'The ball is still in the air. Where should you be?', [
            ['On first, ready to tag', 0.5, 'You are safe on a catch, but a shallow catch gives no chance to advance. If it drops, you may be forced out at second.', 'drop'],
            ['Partway to second, able to return', 1, 'Yes. You can get back on a catch and still reach second if it drops.', 'drop'],
            ['Rounding second, so you can get to third', 0, 'If it is caught, a short throw to first doubles you off.', 'drop']]],
          ['drop', 'The ball drops in front of the right fielder, who picks it up quickly. What now?', [
            ['Go hard to second and slide if there is a play', 1, 'Yes. You are forced to run, so beat the short throw.', null],
            ['Go back to first, because the ball will be in the infield soon', 0, 'The batter is coming to first. You have to give up that base.', null],
            ['Go through second and on to third without looking', 0, 'The ball is close and already in hand. Third is a big risk for a small gain.', null]]]]),
        reasoning({ id: 'run-u1-l3-e3r-down-three', concept: 'run-risk', tier: 4, prompt: 'Last inning, nobody out, and your team is down by three. You lead off with a single and could try for second. You judge your chance at 75 percent. The average break-even is about 72 percent. Decide and explain.', sources: [RE], explanation: 'The average says it is close. The score decides it: your run does not tie the game, so your team needs more hitters, and an out takes one away.', limitation: 'If second is certain, take it. This is about a risky attempt.' },
          [['Your run alone would not tie the game', 1, 'Yes. The team needs at least three runs, so you need others on base.'], ['75 percent is higher than 72 percent', 0.5, 'True, and it matters in a normal inning. It misses the most important fact, which is the score.'], ['The other team is probably nervous', 0, 'You cannot see or measure that from first.']],
          [['Being aggressive shows the other team you still believe', 0, 'Energy is good, but it does not change the cost of an out.'], ['An out now costs more than one extra base helps', 1, 'Yes. Protect the chance for more hitters to come up.'], ['Runners should never move up when their team is behind', 0, 'A safe extra base is still useful. Risk is the issue.']],
          [['No table can ever help late in a game', 0, 'It gives a starting point. You then adjust it for the score.'], ['The table does not say which team it was made for', 0, 'It uses averages from all MLB teams. That is not the main gap here.'], ['The table averages many scores, not a three-run deficit', 1, 'Yes. It counts average runs, but you need a certain number.']])),
    ],
    takeaway: 'Before you go, compare what the base gains with what the out costs.',
    goDeeper: [RE, PROGRAM],
    stretch: 'Watch three innings. Each time a runner tries for an extra base, write down the outs and score, then guess the chance of being safe before you see the result.',
  }),
]
