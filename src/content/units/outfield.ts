import { ask, branch, choice, compare, explain, frame, lesson, order, read, reasoning, watch } from '../build.ts'
import type { Lesson, Unit } from '../schema.ts'

const JUMP = 'src-out-jump', PARTS = 'src-out-jump-parts', THROW = 'src-out-throwing', CUT = 'src-out-cutoff', FLY = 'src-out-fly-mechanics', COACH = 'src-out-coaching'
const JUDGEMENT = 'This is coaching judgement, not a measured rule. Your coach may teach a different detail.'

export const unit: Unit = {
  id: 'out-u1-read',
  academy: 'outfield',
  title: 'First reads, routes and throws',
  summary: 'Read the ball early, run to where it will land, and throw to the base that still matters.',
  lessons: ['out-u1-l1-first-read', 'out-u1-l2-drop-step', 'out-u1-l3-throw-choice'],
  challenge: [
    frame({ id: 'out-u1-c1-glove-up', concept: 'out-first-read', tier: 3, clip: 'clip-out-coming-in', prompt: 'A good read often lets you wait to use the glove until the end. Find the moment when the running and settling are over and the outfielder is finishing the catch.', explanation: 'The outfielder is nearly settled by 3775.95 and reaches up near 3776.65. The glove comes last.', limitation: 'The ball is hard to see, so judge the reach of the glove and not the exact catch.' }, 3776.65, 0.2, 0.45, [
      [3773.85, 'Outfielder moving in'], [3778.75, 'Throw'], [3775.95, 'Nearly settled'], [3776.65, 'Glove up']]),
    choice('prediction', { id: 'out-u1-c2-left-shoulder', concept: 'out-drop-step', tier: 3, diagram: 'route-angles', prompt: 'You are in right field, facing home. A deep fly ball is clearly going over your left shoulder. Which start gives you the most direct path?', sources: [FLY, COACH], explanation: 'Open on the side the ball is going. The crossover then lets you run instead of drifting backward.', limitation: 'Good fielders also turn in other ways when the ball changes direction late.' }, [
      ['Drop the right foot, then turn all the way round to the left', 0, 'That opens you away from the ball and adds a turn.'],
      ['Backpedal with both eyes on the ball until it starts to fall', 0, 'You can see the ball well, but backpedaling is slow on a deep ball.'],
      ['Drop the left foot, then cross over with the right', 1, 'Yes. Your hips open toward the ball and you can sprint.'],
      ['Take one hard step in to test the depth, then turn', 0, 'You already know it is going over you. A step in is a step the wrong way.']]),
    reasoning({ id: 'out-u1-c3-straight-but-late', concept: 'out-route', tier: 4, prompt: 'A coach maps five fly balls to one outfielder. Every path is close to a straight line to the landing spot. On four of the five, the outfielder still arrives a step late. Explain what the map suggests.', sources: [JUMP, PARTS], explanation: 'A route map shows the shape of the run, not its clock. Late with a direct path points toward the start, the running speed or the starting position.', limitation: 'Five balls are a small set, and some may have been out of reach for anyone.' },
      [['The outfielder takes poor routes', 0, 'The map says the opposite. The paths are nearly straight.'], ['The paths are direct but the arrival is late', 1, 'Yes. Those are the two facts you need to explain.'], ['The outfielder missed some balls', 0.5, 'That is part of it. The useful clue is that the paths were good.']],
      [['Time may be lost before or during the run, not in its shape', 1, 'Yes. A slow start or deep position could both do this.'], ['A straight path is slower than a curved path', 0, 'A straight path to the right spot is the shorter one.'], ['The outfielder must not be trying hard enough', 0, 'A map cannot show effort, and there are simpler explanations.']],
      [['The map does not show the color of the ball', 0, 'That is not needed for this question.'], ['Maps can never help an outfielder', 0, 'This one ruled out one explanation, which is useful.'], ['The map leaves out start time and hang time', 1, 'Yes. Without them you cannot tell why the player was late.']]),
    choice('scouting', { id: 'out-u1-c4-strong-slow', concept: 'out-throw-decision', tier: 4, prompt: 'Your left fielder throws hard and accurately. Even so, other teams keep sending runners home on singles, and they score easily. Video shows the player catching the ball flat-footed and then taking five steps before throwing. What should be worked on first?', sources: [THROW, COACH], explanation: 'The runner is moving during those steps. The easiest time to win back is between the catch and the release.', limitation: 'Check that the player also reaches the ball quickly. That could be a second cause.' }, [
      ['Long throws, because more arm strength is the only answer', 0, 'The arm is already strong. The delay happens before the arm is used.'],
      ['Moving through the ball into the throw', 1, 'Yes. It cuts the time between catch and release.'],
      ['Standing closer to the infield for every hitter so the throw is shorter', 0.5, 'This can help on singles, but it risks extra-base hits and leaves the five steps.'],
      ['Throwing to second every time so nobody can score', 0, 'Runners can still score. This gives up on plays that may be there.']]),
    choice('missing-evidence', { id: 'out-u1-c5-new-hop', concept: 'out-first-read', tier: 5, prompt: 'Last week your team caught 5 of 10 fly balls in a drill. This week you added a small ready hop and caught 8 of 10. A teammate says the hop caused the improvement. What do you need to know most?', sources: [JUMP], explanation: 'Statcast compares how far a fielder goes in the first seconds for a reason: catches also depend on how hard the chances were. Equal chances make a fairer test.', limitation: 'Even with equal chances, ten balls is a small test.' }, [
      ['Whether the ball was equally hard to reach both weeks', 1, 'Yes. Easier fly balls could explain the change without the hop.'],
      ['Whether professional outfielders also use a small ready hop before each pitch', 0, 'That tells you it is common. It does not explain your drill results.'],
      ['Whether 8 of 10 is a better percentage than the league average', 0, 'Another group\'s number does not show what caused your change.'],
      ['Whether the team would also catch 8 of 10 next week', 0.5, 'Repeating it would help. But if the easier fly balls repeat too, you still would not know the cause.']]),
  ],
  review: [
    choice('myth', { id: 'out-u1-r1-fastest-jump', concept: 'out-first-read', tier: 2, prompt: '"The fastest runner on the team will always get the best jump." Which reply is best?', sources: [JUMP, PARTS], explanation: 'A jump is about ground covered in the right direction in the first few seconds. Reaction and route count along with speed.' }, [
      ['Correct, since running speed is the only thing that a jump measures', 0, 'Direction and the early start are part of it too.'],
      ['Speed helps, but so do reading the ball and going the right way', 1, 'Yes. A slower runner with a good read can cover useful ground early.'],
      ['Wrong, because running speed has no effect in the outfield', 0, 'Speed matters. It is just not the whole story.']]),
    order({ id: 'out-u1-r2-charge-and-throw', concept: 'out-throw-decision', tier: 3, prompt: 'A runner on second is trying to score on a ground single to you. Put your play in order.', sources: [COACH, CUT], explanation: 'Run hard while the ball is far away, then get under control so that you do not miss it. Your feet turn the catch into a throw.', limitation: JUDGEMENT }, [
      'Run hard toward the ball', 'Shorten your steps as you reach it', 'Field the ball cleanly', 'Move your feet into line with home', 'Throw low enough for the cutoff player']),
    frame({ id: 'out-u1-r3-one-commits', concept: 'out-first-read', tier: 3, clip: 'clip-out-converge', prompt: 'Two players can reach this ball, but only one should finish the play. Find the moment when one of them clearly commits to it.', explanation: 'They are close together by 3959. The outfielder reaches up from about 3959.60 to 3959.90 while the infielder turns away.', limitation: 'You cannot hear whether either player called for it.' }, 3959.8, 0.25, 0.5, [
      [3959.8, 'Outfielder reaching up'], [3956.9, 'Both fielders moving'], [3959, 'Players close together'], [3961.6, 'Late in the clip, after the infielder turns away']]),
    choice('scenario', { id: 'out-u1-r4-corner-bounce', concept: 'out-route', tier: 3, diagram: 'route-angles', prompt: 'You are in left field. A hard grounder down the line is heading for the corner, where the walls meet at an angle. You cannot get to it before it hits the wall. What route is best?', explanation: 'When you cannot cut the ball off, plan for the rebound. Running straight at the corner can leave the ball bouncing behind you.', limitation: 'Every wall plays differently. Roll balls into the corners before the game.' }, [
      ['Run flat out to the spot where the ball hits the wall', 0, 'By the time you arrive the ball will have left that spot.'],
      ['Stop where you are until the ball has stopped rolling', 0, 'Safe for the catch, but runners get free bases while you wait.'],
      ['Leave room so you can meet the bounce off the wall', 1, 'Yes. Go where the ball is likely to come out, not where it goes in.']]),
    choice('alternative', { id: 'out-u1-r5-sideways-shuffle', concept: 'out-drop-step', tier: 2, prompt: 'Balls in the gap keep landing just past a center fielder. Video shows four sideways shuffles before the player starts to run. What is the best change?', sources: [FLY, JUMP], explanation: 'Shuffles are fine for one small adjustment. Covering a long distance needs a crossover and a sprint.', limitation: JUDGEMENT }, [
      ['Open the hips, cross over and run', 1, 'Yes. You reach a running stride sooner.'],
      ['Make the shuffles longer so that each one covers more ground', 0, 'A longer shuffle is still slower than a run.'],
      ['Reach out with the glove from the first step', 0, 'Running with the arm out slows you before you are near the ball.'],
      ['Start closer to the gap on every pitch', 0.5, 'It would help on that side, but it opens the other side and keeps the slow start.']]),
    choice('scenario', { id: 'out-u1-r6-catch-moving-in', concept: 'out-throw-decision', tier: 3, prompt: 'Runner on third, one out. A medium-depth fly ball is coming to you in center and you have plenty of time. How do you prepare for a possible throw home?', sources: [COACH], explanation: 'With time to spare, get behind the ball. You can then catch it while moving toward the target.', limitation: 'Get to the ball first. This only works when you have extra time.' }, [
      ['Stand still directly under the ball so that the catch is as safe as it can be', 0.5, 'It is a safe catch, but you must then build momentum from nothing.'],
      ['Wait a few steps behind it, then move in as you catch it', 1, 'Yes. Your body is already going toward home when you catch it.'],
      ['Stand in front of it and lean back for the catch', 0, 'Your weight would be going the wrong way for the throw.'],
      ['Turn your side to the infield and look at the runner', 0, 'The catch comes first. Taking your eyes off the ball risks it.']]),
  ],
}

export const lessons: Lesson[] = [
  lesson({
    id: 'out-u1-l1-first-read', unit: 'out-u1-read', title: 'Read first, run second, settle last',
    objective: 'Explain what a good first read gives you and separate it from what a broadcast clip can show.',
    concepts: ['out-first-read'], prerequisites: [], minutes: 12, positions: ['OF'],
    steps: [
      read('Predict first', [
        'Look at the picture and imagine a fly ball leaving the bat. You have about a second to choose: in, back, left or right. What would you look at first?',
        'MLB measures an outfielder\'s jump over the first three seconds. It asks how much ground the player covers in the right direction, not just how fast the feet move.',
        'So a first read has two parts: start soon and start the right way. Some fielders wait slightly longer for a better read. Others go sooner. Both can work.',
      ], [JUMP, PARTS], { diagram: 'route-angles' }),
      watch('A fly ball in front', 'clip-out-coming-in', 'Watch at normal speed. Does the outfielder look hurried at the end? Decide what gives you that impression.', [
        [3772.1, 'The ball is in the air. The camera has not reached the outfielder yet.'], [3773.85, 'The outfielder is now in view and already moving in.'], [3775.95, 'Nearly settled, before the glove goes up.'], [3776.65, 'The glove reaches up.']]),
      ask(
        frame({ id: 'out-u1-l1-e1-time-to-settle', concept: 'out-first-read', tier: 2, clip: 'clip-out-coming-in', prompt: 'One payoff of a good read is spare time. Find the moment that shows it: the run is almost over, but the catch has not started.', explanation: 'By about 3775.95 the outfielder is nearly settled. The glove goes up about 0.7 seconds later.', limitation: 'Spare time can also come from a high, easy fly ball, so it does not prove a great jump.' }, 3775.95, 0.25, 0.5, [
          [3772.1, 'Ball in the air'], [3773.85, 'Outfielder moving in'], [3775.95, 'Nearly settled'], [3776.65, 'Glove up']]),
        frame({ id: 'out-u1-l1-e1r-no-time-to-settle', concept: 'out-first-read', tier: 3, clip: 'clip-out-low-catch', prompt: 'Different play. This outfielder has no time to settle first. Find the moment when the arm is stretched as far as it will go to get the ball.', explanation: 'The glove is reaching out from about 4479.94 to 4480.16, while the player is still moving.', limitation: 'You cannot tell from this size whether the ball touched the ground.' }, 4480.05, 0.2, 0.5, [
          [4481.5, 'Throw'], [4477.96, 'Running to the ball'], [4481.05, 'Feet set'], [4480.05, 'Full reach']])),
      read('What to read, and who should go', [
        'Before the pitch, know the hitter, the wind and the runners. As the pitch reaches the hitting zone, be on both feet and ready to move.',
        'Off the bat, look for direction first and depth second. Depth is hardest on a ball hit right at you, because it does not move much across your view.',
        'If a teammate can also reach the ball, call early and loudly. Teams set their own rules about who has priority, so learn yours.',
      ], [COACH]),
      compare('Alone or sharing the ball', { clip: 'clip-out-coming-in' }, { clip: 'clip-out-converge' }, 'On the left, one outfielder settles under the ball. On the right, two players are close together by 3959. What extra information does the outfielder on the right need?', 'The flight of the ball is different, so one player may simply have had more time. The camera also follows the ball, which hides the first step in the left clip. There is no usable audio of any call.'),
      ask(
        choice('scenario', { id: 'out-u1-l1-e2-liner-at-you', concept: 'out-first-read', tier: 3, prompt: 'You are in center. A line drive comes straight at you and for an instant you cannot tell if it will sink or carry. What is the best first response?', sources: [PARTS, FLY], explanation: 'A brief read can be worth more than a fast step the wrong way. Keep it short, because waiting too long has a cost as well.', limitation: 'Coaches disagree. Some teach a first step back on every ball in the air, and one source here supports that.' }, [
          ['Charge in at once, since most line drives sink in front', 0, 'If this one carries, it goes over you and could roll to the wall.'],
          ['Stay ready on your feet, read for a beat, then commit', 1, 'Yes. Your feet are ready while your eyes get the missing information.'],
          ['Turn and sprint back at once, because balls over your head cost more', 0.5, 'The reasoning about cost is sound, but a full sprint gives up any ball that sinks.'],
          ['Stand still until you are certain where it will land', 0, 'Certainty may come too late. You need only enough to choose a direction.']]),
        choice('scenario', { id: 'out-u1-l1-e2r-gap-call', concept: 'out-first-read', tier: 3, prompt: 'You are in left field. A high fly ball goes into the gap and both you and the center fielder can get there. You are sure you can catch it. On your team, the center fielder has priority. What do you do?', explanation: 'Calling is part of the read. Priority settles a tie, so if both of you call, the player with priority takes it and the other gets behind for support.', limitation: 'Priority rules are set by each team.' }, [
          ['Say nothing and take it, because you are sure', 0, 'The center fielder does not know what you know. Silence can lead to a collision.'],
          ['Stop at once, since priority means you may never call', 0.5, 'Safe, but priority usually matters when both players want the ball. You can call one the other leaves to you.'],
          ['Call it early, but give way if center calls', 1, 'Yes. You share your read and still respect the team rule.'],
          ['Wait until the last step, then call so there is no confusion', 0, 'A late call gives your teammate no time to react.']])),
      explain('Teach it back', 'A teammate says a good jump just means running as soon as the bat hits the ball. Explain what is missing.', 'Going early helps only if I go the right way. A jump is about the ground I cover in the right direction in the first few seconds. On a ball hit right at me, a very short wait may give me a better read. The aim is to arrive with time to settle, not to be the first to move.', ['Mentions both start time and direction', 'Gives a ball where a short read helps', 'Avoids saying that one style is best for everyone']),
      ask(
        branch({ id: 'out-u1-l1-e3-wind-out', concept: 'out-first-read', tier: 4, prompt: 'New situation. You are in right field. In warmups, the wind blowing out made several fly balls land farther than they looked. A strong left-handed hitter is up.', sources: [COACH], explanation: 'Change your starting place and your expectations a little. Then let the real ball have the final say.', limitation: JUDGEMENT }, [
          ['depth', 'Nobody is on base. Where do you start?', [
            ['A few steps deeper than usual', 1, 'Yes. The wind and the hitter both point to longer balls.', 'fly'],
            ['With your back near the wall so nothing can go over you', 0, 'You would give up almost every short ball to stop a rare one.', 'fly'],
            ['In your normal spot, because wind cannot be planned for', 0, 'You have seen its effect today. That is useful evidence.', 'fly']]],
          ['fly', 'A high fly ball comes toward you and looks routine. What is your first thought?', [
            ['Jog in a few steps, since high balls always fall short', 0, 'Height does not mean short, and today the wind is pushing balls out.', null],
            ['Expect it to carry, and keep checking it', 1, 'Yes. You use the wind as a clue and keep reading.', null],
            ['Run to the wall without looking up again', 0, 'The wind might drop. You need new information as the ball travels.', null]]]]),
        order({ id: 'out-u1-l1-e3r-pitch-to-catch', concept: 'out-first-read', tier: 3, prompt: 'Put these parts of a routine fly ball in the most useful order, starting before the pitch.', sources: [COACH, JUMP], explanation: 'Information comes first, then balance, then a read. Early movement gives you time to settle before the catch.', limitation: 'On a hard chance there is no time to settle, as one of the clips in this lesson shows.' }, [
          'Check the wind, runners and hitter', 'Be on both feet as the pitch reaches the hitting zone', 'Read direction and depth off the bat', 'Run to the landing area', 'Settle under control', 'Raise the glove for the catch'])),
    ],
    takeaway: 'Start soon and in the right direction so you have time to settle.',
    goDeeper: [JUMP, PARTS, COACH],
    stretch: 'During batting practice, stand safely in the outfield and call "in," "back," "left" or "right" as early as you can. Note how often your first call was correct.',
  }),
  lesson({
    id: 'out-u1-l2-drop-step', unit: 'out-u1-read', title: 'Open toward the ball and run to the spot',
    objective: 'Choose the correct drop step and explain how a direct route saves ground.',
    concepts: ['out-drop-step', 'out-route'], prerequisites: ['out-u1-l1-first-read'], minutes: 13, positions: ['OF'],
    steps: [
      read('Predict the first foot', [
        'Stand up if you can. Imagine a ball going deep over your right shoulder. Which foot moves first?',
        'A common method is to drop the right foot back and open the hips to that side, then cross the left foot over and run. For a ball over the left shoulder, reverse it.',
        'We do not have a verified clip that shows a drop step up close. This lesson uses a picture for the step and real film for the bigger movement. Treat the footwork as a coaching method.',
      ], [FLY, COACH], { diagram: 'route-angles' }),
      watch('One going out, one coming in', 'clip-out-converge', 'Watch at normal speed. One player runs away from home plate and the other runs toward it. Which of them has to turn to see the ball?', [
        [3956.9, 'Both players are moving. The infielder is going out and the outfielder is coming in.'], [3959, 'They are close together. By now each needs to know who will take it.'], [3959.8, 'The outfielder reaches up and the infielder turns away.']]),
      ask(
        frame({ id: 'out-u1-l2-e1-routes-meet', concept: 'out-route', tier: 3, clip: 'clip-out-converge', prompt: 'Two routes are heading for one spot. Find the moment when the routes have nearly met but nobody is reaching for the ball yet.', explanation: 'The players are close together by 3959. The reach comes near 3959.80.', limitation: 'The high camera makes the exact gap between the players hard to judge.' }, 3959, 0.25, 0.55, [
          [3956.9, 'Both fielders moving'], [3959.8, 'Outfielder reaching up'], [3959, 'Players close together'], [3961.6, 'Late in the clip, after the infielder turns away']]),
        order({ id: 'out-u1-l2-e1r-run-reach-recover', concept: 'out-route', tier: 2, clip: 'clip-out-low-catch', prompt: 'Different play. Put what the right fielder does in the order you see it.', explanation: 'The reach comes at the end of the run. The player then gets the body back under control before throwing.' }, [
          'Runs toward the ball', 'Reaches out with the glove', 'Stays low after the reach', 'Sets the feet', 'Throws the ball in'])),
      read('Run to where it will be', [
        'The shortest route goes to the landing spot. If you run toward where the ball is now, your path bends as the ball keeps moving.',
        'Run like a sprinter first and use the glove late. Reaching early slows you down.',
        'Near a fence, find it with a hand or a quick glance if you have time. Knowing how many steps you have on the warning track before the game helps too.',
      ], [JUMP, COACH]),
      compare('Film and a map', { clip: 'clip-out-converge' }, { diagram: 'route-angles' }, 'Trace the outfielder\'s run on the screen with your finger. Then look at the picture. Which one lets you compare a direct path with a bent one more fairly?', 'The camera is high behind home and it moves. Distance toward or away from the camera looks squeezed, so a path that seems straight on screen may not be straight on the field. An overhead view would be a better test.'),
      ask(
        choice('scenario', { id: 'out-u1-l2-e2-wrong-side', concept: 'out-drop-step', tier: 3, prompt: 'You open to your right on a deep fly ball. After two steps you realize it is going over your left shoulder. What gives you the best chance?', sources: [FLY], explanation: 'A wrong first turn is common and can be recovered. Turn, get back to a sprint and pick up the ball again.', limitation: JUDGEMENT }, [
          ['Backpedal the rest of the way so that you never lose sight of the ball', 0, 'You keep the ball in view but lose the speed you need for a deep ball.'],
          ['Keep the same path and reach back across your body', 0, 'The ball keeps moving away from you, so the reach gets longer.'],
          ['Turn to the left side, sprint and find the ball again', 1, 'Yes. Losing sight of it briefly can be worth getting back to a full run.'],
          ['Stop and play it off the wall', 0.5, 'It is right if you truly cannot get there. Two steps in, you may still have a chance.']]),
        choice('prediction', { id: 'out-u1-l2-e2r-backpedal', concept: 'out-drop-step', tier: 2, prompt: 'A center fielder reads a deep ball correctly at once but backpedals all the way. It lands two steps behind the glove. What is the most likely reason?', sources: [FLY], explanation: 'The read was good. The way of moving was too slow for the distance.', limitation: 'The ball might have been out of reach anyway. Try both ways of moving on similar balls.' }, [
          ['The player looked at the ball for too long', 0, 'Watching the ball is fine. You can also do it while running.'],
          ['The read was late', 0, 'You were told the read was correct and immediate.'],
          ['The glove was raised with the wrong hand', 0, 'Nothing here suggests that, and it would not explain two full steps.'],
          ['Backpedaling is slower than turning to run', 1, 'Yes. A drop step and crossover would let the player sprint.']])),
      explain('Teach it back', 'Teach a younger player what to do on a ball deep over the left shoulder. Then explain why the path should aim at the landing spot.', 'Drop your left foot back so your hips open to that side. Cross your right foot over and run. Do not chase the place where the ball is now, because it will keep moving. Aim for where you think it will land and look again as you go. If you opened to the wrong side, turn and keep running.', ['Opens on the same side as the ball', 'Uses a crossover or a run instead of a backpedal', 'Aims at the landing spot and keeps checking']),
      ask(
        reasoning({ id: 'out-u1-l2-e3-bent-path', concept: 'out-route', tier: 4, diagram: 'route-angles', prompt: 'A coach films from a tower and draws a right fielder\'s path. The path starts toward the infield, bends steadily toward the foul line and ends there, where the ball lands just out of reach. Explain what you see.', sources: [JUMP, PARTS], explanation: 'A steady bend suggests the player kept adjusting to the ball. A straight path to the final spot would have been shorter, if the landing spot could be read in time.', limitation: 'Wind or sidespin could have moved the ball late.' },
          [['The player took a bad path', 0.5, 'This is a judgement. Describe the shape so that others can check it.'], ['The path bends and ends near the line', 1, 'Yes. You can point to that on the drawing.'], ['The player is slow', 0, 'A drawing of a path does not show speed.']],
          [['The player may have run toward the ball instead of its landing spot', 1, 'Yes. Chasing a moving ball creates a bend.'], ['Bent paths are faster because you can build up speed', 0, 'You can run fast on any path. A longer one still takes longer.'], ['The player wanted to stay away from the foul line', 0, 'The path ends at the line, so that does not fit.']],
          [['A coach should not draw on film', 0, 'Drawing is a useful tool. The question is what it cannot tell you.'], ['The tower camera is in the wrong place', 0, 'A high view is a good way to see a path.'], ['We cannot tell when the landing spot became readable', 1, 'Yes. If the ball curved late, some bend was unavoidable.']]),
        choice('scenario', { id: 'out-u1-l2-e3r-cut-off-gap', concept: 'out-route', tier: 4, diagram: 'route-angles', prompt: 'A line drive lands in the gap and is rolling toward the wall. You are in left field. Running straight at the ball now would leave you chasing it from behind. What path do you take?', sources: [JUMP], explanation: 'On the ground, the same idea applies as in the air. Choose the point where you and the ball can meet.', limitation: JUDGEMENT }, [
          ['Toward the ball, then follow it until it slows down', 0, 'That is the chase you want to avoid. The runner keeps going while you follow.'],
          ['Deeper, to meet it farther along its path', 1, 'Yes. You give up a little depth to cut the ball off.'],
          ['Straight to the wall, to wait for the ball to come off it', 0.5, 'Good when you cannot cut it off. Here a deeper angle may stop it sooner.'],
          ['Toward second base, to be ready for the relay', 0, 'That is an infielder\'s job. The ball still needs an outfielder.']])),
    ],
    takeaway: 'Open on the side the ball is going, cross over and run to the landing spot.',
    goDeeper: [FLY, COACH, JUMP],
    stretch: 'With a coach or partner pointing left or right, practice ten drop steps to each side at half speed. Note which side feels slower, then do five more on that side.',
  }),
  lesson({
    id: 'out-u1-l3-throw-choice', unit: 'out-u1-read', title: 'Secure it, set your feet, throw to the right place',
    objective: 'Choose a throw using the runners, the score and your own balance.',
    concepts: ['out-throw-decision'], prerequisites: ['out-u1-l2-drop-step'], minutes: 13, positions: ['OF'],
    steps: [
      read('Predict the best target', [
        'Look at the field picture. A single comes to you with a runner on first. Before you think about your arm, ask which runner can still be stopped.',
        'A throw can help in two ways. It can get an out, or it can stop a runner from trying for the next base.',
        'A strong throw at about chest height through the cutoff player keeps both choices open. A throw that sails over everyone lets other runners move up.',
      ], [CUT, THROW], { diagram: 'relay-lines' }),
      watch('From full reach to throw', 'clip-out-low-catch', 'Watch at normal speed. What does the outfielder do between the reach and the throw?', [
        [4477.96, 'Running to the ball.'], [4480.05, 'Full reach. The body is stretched out and not ready to throw.'], [4481.05, 'The feet are set.'], [4481.5, 'The throw, about half a second after the feet are set.']]),
      ask(
        frame({ id: 'out-u1-l3-e1-ready-to-throw', concept: 'out-throw-decision', tier: 3, clip: 'clip-out-low-slow', prompt: 'This is a slowed replay of the same play. Find the moment when the outfielder has recovered and could make a balanced throw.', explanation: 'The player is low near 4515.00. By about 4516.60 the body is upright and the arm is back.', limitation: 'The clip is slowed. Trust the order of positions, not the number of seconds.' }, 4516.6, 0.25, 0.5, [
          [4514.4, 'Reaching'], [4516.6, 'Upright with the arm back'], [4515, 'Still low'], [4515.8, 'Between the low position and standing']]),
        choice('observation', { id: 'out-u1-l3-e1r-few-steps', concept: 'out-throw-decision', tier: 3, clip: 'clip-out-coming-in', prompt: 'Different play. The glove goes up near 3776.65 and the throw comes near 3778.75, after a few steps. Which note is fair?', explanation: 'About two seconds pass, which is an observation. Whether that was too long depends on what the runners were doing, which is not confirmed in this clip.' }, [
          ['The outfielder was too slow and a runner must have moved up', 0, 'Nothing confirmed in this clip shows that. It is a guess.'],
          ['The outfielder has a weak arm, which is why the steps were needed', 0, 'Steps before a throw are normal. They do not measure arm strength.'],
          ['There was time for steps, but the need for speed is unknown', 1, 'Yes. You gave the fact and named the missing part.']])),
      read('A quick decision order', [
        'First, secure the ball. A fast throw does not help if you never had it.',
        'Next, ask who can still be stopped. If the lead runner is sure to make it, turn your attention to the runner behind.',
        'Then set your feet and throw through the cutoff player. Teams use different calls, so learn the words your team uses.',
      ], [CUT, COACH]),
      compare('Two catches, two throws', { clip: 'clip-out-low-catch' }, { clip: 'clip-out-coming-in' }, 'From full reach to throw takes about 1.5 seconds on the left. From glove up to throw takes about 2.1 seconds on the right. Does that make the player on the left quicker?', 'Not by itself. We do not know the runners, so the player on the right may have had no reason to hurry. The start points also differ: one is a stretched reach and one is a raised glove.'),
      ask(
        choice('scenario', { id: 'out-u1-l3-e2-trail-runner', concept: 'out-throw-decision', tier: 3, diagram: 'relay-lines', prompt: 'Runner on first. A single goes to you in right field, and the runner is already sliding into third as you pick up the ball. The batter is rounding first and looking at second. What is the best throw?', sources: [CUT, THROW], explanation: 'The play at third is over. A throw toward second can stop the batter, which also keeps a double play possible.', limitation: 'If your team has a set call for this play, follow it.' }, [
          ['To second, to hold the batter at first', 1, 'Yes. That is the base you can still protect.'],
          ['To third, because the lead runner always matters most', 0, 'The lead runner matters when there is a chance to stop them. That chance is gone.'],
          ['Home, in case the runner decides to keep going', 0, 'The runner is sliding at third. A throw home gives the batter second.'],
          ['Hold the ball and run it all the way in to the infield', 0.5, 'It avoids a wild throw, but the batter may take second while you run.']]),
        choice('scenario', { id: 'out-u1-l3-e2r-ball-at-fence', concept: 'out-throw-decision', tier: 3, diagram: 'relay-lines', prompt: 'Nobody on. The ball gets past you in left center and stops at the fence. As you pick it up, the batter is rounding second. The shortstop has come out to help, about halfway to you. What do you do?', sources: [CUT], explanation: 'Two good shorter throws are usually faster and straighter than one very long one. Hit the relay player and let them see the runner.', limitation: 'A player with a very strong arm and a shorter distance might choose differently.' }, [
          ['Throw as far as you can on one high arc toward third', 0, 'A high throw spends time in the air and nobody can cut it.'],
          ['Run the ball in until you are close enough to reach third yourself', 0, 'The batter runs faster to third than you can carry the ball into range.'],
          ['Hit the shortstop chest high right away', 1, 'Yes. The ball gets moving toward the infield at once.']])),
      explain('Teach it back', 'A teammate threw home when the runner was scoring easily, and the batter went to second. Explain a better way to choose, without blaming them.', 'It is natural to look at the runner who is scoring. Next time, ask who can still be stopped. If the run is going to score, a throw toward second can keep the batter at first. If you are not sure, throw chest high to the cutoff player, who can see the runners and choose. That keeps the next run farther away.', ['Asks which runner can still be stopped', 'Names the trailing runner', 'Uses the cutoff player or a lower throw', 'Is respectful to the teammate']),
      ask(
        branch({ id: 'out-u1-l3-e3-wet-grass', concept: 'out-throw-decision', tier: 4, prompt: 'New situation. You are in left field in a tie game, last inning. There is a runner on second with one out, and the grass is wet. A sharp single comes right at you.', sources: [CUT, COACH], explanation: 'The score made you charge, the grass made you careful, and the runner stopping changed your target.', limitation: JUDGEMENT }, [
          ['field', 'The runner is trying to score the go-ahead run. How do you field the ball?', [
            ['Drop to one knee and block it, since a miss would be terrible', 0.5, 'Blocking is safest with nobody trying to score. Here it takes away nearly any chance of a throw home.', 'stop'],
            ['Charge hard, then gather yourself before the ball', 1, 'Yes. You save time and still give yourself control on wet grass.', 'stop'],
            ['Sprint at full speed right through the ball', 0, 'On wet grass, full speed makes a slip or a miss more likely.', 'stop']]],
          ['stop', 'You field it cleanly and come up ready to throw. The runner sees this and stops at third. The batter is taking a wide turn at first. What now?', [
            ['Throw home anyway, as you had planned', 0, 'The runner has stopped. A long throw now only adds a chance for something to go wrong.', null],
            ['Throw behind the batter to first as hard as you can', 0, 'If that throw gets away, the go-ahead run can score from third.', null],
            ['Get it in to the infielder at second base', 1, 'Yes. You hold the batter and keep the ball safe while a runner is on third.', null]]]]),
        reasoning({ id: 'out-u1-l3-e3r-no-assists', concept: 'out-throw-decision', tier: 4, prompt: 'Your center fielder has thrown out nobody all season. A teammate says, "That arm is not helping us." You notice that on singles to center, runners on second usually stop at third. On singles to left, they usually try to score. Respond with evidence.', sources: [THROW], explanation: 'A throw that is never needed can still save a base. Keeping runners from trying counts as value, not just outs.', limitation: 'You need to compare similar hits and runners before you are confident.' },
          [['The center fielder has no outs on throws', 0.5, 'True, but it is the fact your teammate already used. Add what the runners do.'], ['Runners stop at third more often on balls to center', 1, 'Yes. That is behavior you can count.'], ['The center fielder has the best arm in the league', 0, 'Nothing here compares this player with the league.']],
          [['Coaches may hold runners because they respect the arm', 1, 'Yes. Stopping a runner from trying can be worth a base.'], ['Runners get more tired on hits to center', 0, 'There is no reason to think so.'], ['Throws from center are always shorter', 0, 'They often are not, and this would not explain it by itself.']],
          [['Only outs can be counted, so nothing more can be said', 0, 'You can also count when runners advance or stop.'], ['The teammate may not like the center fielder', 0, 'Keep to the evidence. Motives do not test the claim.'], ['Singles to center may be hit harder or fielded closer in', 1, 'Yes. That could hold runners as well, whatever the arm is like.']])),
    ],
    takeaway: 'Secure the ball, find the runner you can still stop and throw through the cutoff player.',
    goDeeper: [CUT, THROW, COACH],
    stretch: 'Watch one inning of any game. On each hit to the outfield, say which base you would throw to before the outfielder lets go. Note one choice that surprised you.',
  }),
]
