import type { Clip } from './schema.ts'

const base = 'https://upload.wikimedia.org/wikipedia/commons/'
const page = 'https://commons.wikimedia.org/wiki/File:'
/** Commons keeps smaller versions of each original. WebM first, then an MPEG-4 fallback for older Apple devices. */
const versions = (dir: string, name: string): Clip['files'] => [
  { src: `${base}transcoded/${dir}/${name}/${name}.480p.vp9.webm`, type: 'video/webm' }, { src: `${base}transcoded/${dir}/${name}/${name}.360p.mpeg4.mov`, type: 'video/quicktime' },
]
const GAME = 'Samanes_vs_Delfines_-_LIGA_MAYOR_DE_B%C3%89ISBOL_PROFESIONAL.webm'
const review = { method: 'Frames viewed one by one in a browser at 0.06 to 0.9 second spacing, then timestamps written from those frames', on: '2026-12-30', status: 'verified' as const }
type Facts = Pick<Clip, 'id' | 'title' | 'start' | 'end' | 'camera' | 'observed' | 'cannotShow' | 'textAlternative' | 'marks'> & Partial<Pick<Clip, 'slowMotion' | 'alternative' | 'files'>>
const game = (f: Facts): Clip => ({
  files: [{ src: `${base}e/e7/${GAME}`, type: 'video/webm' }, { src: `${base}transcoded/e/e7/${GAME}/${GAME}.240p.vp9.webm`, type: 'video/webm' }],
  sourceUrl: page + GAME, creator: 'TVES (Venezuela), 2023 professional league broadcast', licence: 'Public domain', fps: 30, slowMotion: false, genuine: true, review, ...f,
})
const own = (dir: string, name: string, creator: string, licence: Clip['licence'], licenceUrl: string, f: Facts): Clip => ({
  files: versions(dir, name), sourceUrl: page + name, creator, licence, licenceUrl, fps: 30, slowMotion: false, genuine: true, review, ...f,
})
const BYSA3 = 'https://creativecommons.org/licenses/by-sa/3.0/', BYSA4 = 'https://creativecommons.org/licenses/by-sa/4.0/', BY4 = 'https://creativecommons.org/licenses/by/4.0/', CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'

export const clips: Clip[] = [
  own('9/91', 'MCarpenter_hits_ball_2015.ogv', 'Johnmaxmena2, Wikimedia Commons', 'CC BY-SA 4.0', BYSA4, {
    id: 'clip-hit-front-live', title: 'Left-handed swing, front view', start: 3.0, end: 5.6, alternative: 'clip-hit-back',
    camera: 'Low and close, facing the front of a left-handed hitter.', observed: 'The front foot lifts and reaches near 4.10, is down by about 4.30, the hands start forward near 4.50 and the bat is through the hitting area by about 4.60.',
    cannotShow: 'The pitch type, exact contact frame, forces, or how far the hips and shoulders are apart.', textAlternative: 'A left-handed hitter waits, lifts the front foot, sets it down, then turns and swings. The hands stay back until after the foot is down.',
    marks: [{ t: 4.1, label: 'Front foot in the air' }, { t: 4.3, label: 'Front foot down' }, { t: 4.5, label: 'Hands start forward' }, { t: 4.6, label: 'Bat through the hitting area' }],
  }),
  own('9/91', 'MCarpenter_hits_ball_2015.ogv', 'Johnmaxmena2, Wikimedia Commons', 'CC BY-SA 4.0', BYSA4, {
    id: 'clip-hit-front-slow', title: 'Left-handed swing in slow motion', start: 7.6, end: 13.4, slowMotion: true, alternative: 'clip-hit-front-live',
    camera: 'Low and close, facing the front of a left-handed hitter.', observed: 'The front foot is reaching near 9.70 and down by about 10.10. The hands are still back near 10.40, the bat blurs near 10.80, and the turn is well through by 11.25.',
    cannotShow: 'Real elapsed time, because the clip is slowed. The bat blurs, so an exact contact frame is not visible.', textAlternative: 'In slow motion the front foot lands first. There is a clear gap before the hands and bat move forward, followed by a full turn.',
    marks: [{ t: 9.7, label: 'Front foot reaching' }, { t: 10.1, label: 'Front foot down' }, { t: 10.4, label: 'Hands still back' }, { t: 10.8, label: 'Bat moving fast' }, { t: 11.25, label: 'Follow-through' }],
  }),
  own('b/b0', 'Dustin_PedroiaBatting.ogv', 'Elgaard, Wikimedia Commons', 'CC BY-SA 3.0', BYSA3, {
    id: 'clip-hit-back', title: 'Right-handed swing, view from behind', start: 3.4, end: 6.7, alternative: 'clip-hit-front-live',
    camera: 'Field level, facing the back of a right-handed hitter.', observed: 'The front foot leaves the ground near 5.50, reaches forward near 5.73 and is down by about 5.88. The turn is under way by 6.06 and the swing finishes after 6.25.',
    cannotShow: 'The hands and bat before the swing, because the body hides them. Contact is not visible.', textAlternative: 'A right-handed hitter with his back to the camera lifts the front foot, takes a stride, lands, and then turns quickly.',
    marks: [{ t: 5.5, label: 'Front foot leaves the ground' }, { t: 5.73, label: 'Foot reaching' }, { t: 5.88, label: 'Front foot down' }, { t: 6.06, label: 'Turn under way' }],
  }),
  own('1/1a', 'Hyun-jin_Ryu_Pitching_motion.webm', 'Johnmaxmena2, Wikimedia Commons', 'CC BY-SA 4.0', BYSA4, {
    id: 'clip-pit-lhp-live', title: 'Left-handed delivery at full speed', start: 1.4, end: 4.3, alternative: 'clip-pit-rhp-high',
    camera: 'From the first-base side at field level, behind protective netting.', observed: 'Leg lift peaks near 2.65. The body moves forward from about 2.86. The front foot is down near 3.18, the arm is moving forward by 3.28 and the ball has left the hand by about 3.40.',
    cannotShow: 'Pitch type, spin, speed, or exact shoulder and hip angles.', textAlternative: 'A left-handed pitcher lifts the front leg, moves toward the plate, lands, turns and throws, finishing on the front leg.',
    marks: [{ t: 2.65, label: 'Top of leg lift' }, { t: 2.98, label: 'Moving forward' }, { t: 3.18, label: 'Front foot down' }, { t: 3.4, label: 'Ball has left the hand' }],
  }),
  own('1/1a', 'Hyun-jin_Ryu_Pitching_motion.webm', 'Johnmaxmena2, Wikimedia Commons', 'CC BY-SA 4.0', BYSA4, {
    id: 'clip-pit-lhp-slow', title: 'Left-handed delivery in slow motion', start: 7.9, end: 12.3, slowMotion: true, alternative: 'clip-pit-lhp-live',
    camera: 'From the first-base side at field level, behind protective netting.', observed: 'Leg lift is near its top around 8.90. The front foot is down near 10.28 with the throwing hand still behind the body. The ball is above the head near 10.42 and out of the hand by about 10.66.',
    cannotShow: 'Real elapsed time, because the clip is slowed. A single side view cannot measure turning angles.', textAlternative: 'In slow motion the front foot lands while the throwing arm is still coming up behind the body. The arm then passes the head and the ball is released.',
    marks: [{ t: 8.9, label: 'Near the top of leg lift' }, { t: 9.94, label: 'Arm swinging back' }, { t: 10.28, label: 'Front foot down' }, { t: 10.42, label: 'Ball above the head' }, { t: 10.66, label: 'Ball released' }],
  }),
  own('b/b4', "Tim_Peterson%27s_delivery.webm", 'D. Benjamin Miller, Wikimedia Commons', 'CC0', CC0, {
    id: 'clip-pit-rhp-high', title: 'Right-handed delivery from the stands', start: 1.9, end: 4.6, alternative: 'clip-pit-lhp-high',
    // The original is small, so Commons made no 480p copy of it.
    files: [{ src: `${base}b/b4/Tim_Peterson%27s_delivery.webm`, type: 'video/webm' }, { src: `${base}transcoded/b/b4/Tim_Peterson%27s_delivery.webm/Tim_Peterson%27s_delivery.webm.360p.mpeg4.mov`, type: 'video/quicktime' }],
    camera: 'High in the stands on the third-base side.', observed: 'The knee is near its top at 2.85. The body is moving down the mound by 3.27, the front foot is down near 3.45, and the ball is in flight by about 3.69.',
    cannotShow: 'Small arm details, pitch type or speed. The high view also shortens the apparent stride.', textAlternative: 'A right-handed pitcher lifts the front leg, drives down the mound, lands with a long stride and releases the ball.',
    marks: [{ t: 2.85, label: 'Top of leg lift' }, { t: 3.27, label: 'Moving down the mound' }, { t: 3.45, label: 'Front foot down' }, { t: 3.69, label: 'Ball in flight' }],
  }),
  own('d/de', 'Kyle_Harrison_vs._Rockies_2023.mpg', 'HRVdriveblue4449, Wikimedia Commons', 'CC BY 4.0', BY4, {
    id: 'clip-pit-lhp-high', title: 'Left-handed delivery from the top deck', start: 3.4, end: 5.6, alternative: 'clip-pit-rhp-high',
    camera: 'Top deck, third-base side, looking at the back of a left-handed pitcher.', observed: 'The leg lift is high from about 4.38 to 4.54. The front foot is down near 4.99 and the arm is blurring forward near 5.18.',
    cannotShow: 'Arm slot, release height or pitch type. The high rear view hides the front of the body.', textAlternative: 'Seen from high behind, a left-handed pitcher lifts the leg, takes a long stride, lands and throws.',
    marks: [{ t: 4.46, label: 'Top of leg lift' }, { t: 4.78, label: 'Moving forward' }, { t: 4.99, label: 'Front foot down' }, { t: 5.18, label: 'Arm coming forward' }],
  }),
  game({
    id: 'clip-inf-around-horn', title: 'Third base to second to first', start: 1063.9, end: 1071, alternative: 'clip-inf-short-feed',
    camera: 'Broadcast camera high behind home, following the ball.', observed: 'An infielder on the third-base side fields low near 1066.10 and throws near 1066.60. A runner slides into second near 1067.90 as the fielder there receives and throws. The first baseman is stretched out near 1069.10 with the batter-runner arriving.',
    cannotShow: 'The umpire calls. The camera moves with the ball, so footwork at second is only partly visible.', textAlternative: 'A ground ball to the left side is thrown to second as a runner slides, then relayed to first as the batter arrives.',
    marks: [{ t: 1066.1, label: 'Ball fielded low' }, { t: 1066.6, label: 'Throw to second' }, { t: 1067.9, label: 'Runner slides at second' }, { t: 1069.1, label: 'Stretch at first' }],
  }),
  game({
    id: 'clip-inf-around-horn-side', title: 'The same play from the first-base side', start: 1088, end: 1094.3, slowMotion: true, alternative: 'clip-inf-around-horn',
    camera: 'Low camera on the first-base side, tighter on each fielder.', observed: 'The same play as the previous angle. The infielder has the ball by about 1089.50 with the feet turning toward second. The fielder at second is above a sliding runner near 1091.30 to 1091.90. The first baseman receives near 1093.10.',
    cannotShow: 'Real elapsed time, because this replay runs slower than the live view. It also cannot show the whole field or the calls.', textAlternative: 'A closer replay shows the infielder set the feet and throw, the fielder at second receiving over a slide, and the relay to first.',
    marks: [{ t: 1088.9, label: 'Getting to the ball' }, { t: 1089.5, label: 'Ball secured, feet turning' }, { t: 1091.3, label: 'Slide at second' }, { t: 1093.1, label: 'Relay reaches first' }],
  }),
  game({
    id: 'clip-inf-short-feed', title: 'Short feed and pivot', start: 6211.8, end: 6217.6, alternative: 'clip-inf-around-horn',
    camera: 'Broadcast camera high behind home, following the ball.', observed: 'An infielder fields low between about 6213.90 and 6214.40, a short distance from second. A teammate arrives at second and has the ball near 6214.86, leaving the ground as he throws near 6215.04. The ball reaches first near 6216.20.',
    cannotShow: 'The grip, the exact feed technique or the umpire calls.', textAlternative: 'An infielder close to second fields a grounder and gives a short feed. The teammate at second throws to first while avoiding the runner.',
    marks: [{ t: 6214.1, label: 'Ball fielded low' }, { t: 6214.86, label: 'Teammate has it at second' }, { t: 6215.04, label: 'Pivot and throw' }, { t: 6216.2, label: 'Ball reaches first' }],
  }),
  game({
    id: 'clip-inf-routine', title: 'Ground ball on the edge of the dirt', start: 3432, end: 3438.2, alternative: 'clip-inf-around-horn',
    camera: 'Broadcast camera high behind home, following the ball.', observed: 'An infielder on the left side gets low to the ball between about 3434.10 and 3434.45, then throws near 3434.80. The first baseman is stretched toward the throw near 3436.55 while the batter-runner passes the base.',
    cannotShow: 'Which hop was chosen in detail, or the umpire call.', textAlternative: 'An infielder on the left side fields a grounder low near the back edge of the dirt and throws across to a stretching first baseman.',
    marks: [{ t: 3434.1, label: 'Low to the ball' }, { t: 3434.8, label: 'Throw' }, { t: 3436.55, label: 'First baseman stretched' }],
  }),
  game({
    id: 'clip-out-coming-in', title: 'Fly ball to left, outfielder moving in', start: 3771.4, end: 3781.3, alternative: 'clip-out-low-catch',
    camera: 'Broadcast camera high behind home, then a closer camera on the outfielder.', observed: 'The ball is hit near 3772. The left fielder moves in from about 3773.90, is nearly settled by 3775.95, reaches up with the glove near 3776.65, and throws near 3778.75.',
    cannotShow: 'The first step in the instant after contact, because the camera is still on the infield. The ball itself is hard to see.', textAlternative: 'A left fielder jogs in under a fly ball, settles, catches it above the head, takes a few steps and throws.',
    marks: [{ t: 3772.1, label: 'Ball in the air' }, { t: 3773.85, label: 'Outfielder moving in' }, { t: 3775.95, label: 'Nearly settled' }, { t: 3776.65, label: 'Glove up' }, { t: 3778.75, label: 'Throw' }],
  }),
  game({
    id: 'clip-out-converge', title: 'Two fielders, one shallow fly ball', start: 3954.8, end: 3962.2, alternative: 'clip-out-coming-in',
    camera: 'Broadcast camera high behind home, following the ball to right field.', observed: 'An infielder runs out while an outfielder runs in. They are close together by 3959. The outfielder reaches up near 3959.60 to 3959.90 and the infielder turns away.',
    cannotShow: 'What either player called. There is no usable player audio.', textAlternative: 'An infielder going back and an outfielder coming in meet in shallow right field. The outfielder takes the ball and the infielder moves aside.',
    marks: [{ t: 3956.9, label: 'Both fielders moving' }, { t: 3959, label: 'Close together' }, { t: 3959.8, label: 'Outfielder reaches' }],
  }),
  game({
    id: 'clip-out-low-catch', title: 'Running play and quick throw', start: 4476.2, end: 4482.7, alternative: 'clip-out-coming-in',
    camera: 'Broadcast camera high behind home, following the ball to right field.', observed: 'A right fielder runs toward the ball, reaches out with the glove near 4479.94 to 4480.16 and is low near 4480.40. He sets his feet near 4481.05 and throws near 4481.50.',
    cannotShow: 'The first instant of the read, and whether the ball touched the ground is not clear at this size.', textAlternative: 'A right fielder runs, stretches out for the ball, recovers his balance, sets his feet and throws back to the infield.',
    marks: [{ t: 4477.96, label: 'Running to the ball' }, { t: 4480.05, label: 'Full reach' }, { t: 4481.05, label: 'Feet set' }, { t: 4481.5, label: 'Throw' }],
  }),
  game({
    id: 'clip-out-low-slow', title: 'The same play, slowed and closer', start: 4513.7, end: 4517.4, slowMotion: true, alternative: 'clip-out-low-catch',
    camera: 'Close camera on the outfielder.', observed: 'The same play, slowed. The glove is reaching near 4514.20 to 4514.60, the body stays low near 4515.00, and he is upright with the arm back near 4516.60.',
    cannotShow: 'Real elapsed time, because it is slowed. The ball is too small to follow with certainty.', textAlternative: 'A close slow-motion replay shows the outfielder reach, stay low, stand up and get into a throwing position.',
    marks: [{ t: 4514.4, label: 'Reaching' }, { t: 4515, label: 'Still low' }, { t: 4516.6, label: 'Ready to throw' }],
  }),
  game({
    id: 'clip-run-return', title: 'Runner returning to first after a pitch', start: 7847.4, end: 7856.6, alternative: 'clip-run-advance',
    camera: 'Wide camera high behind home. The runner is in blue between first and second.', observed: 'After a pitch, the runner starts well off first and moves back toward the base from about 7851 to 7856. The first baseman, second baseman and pitcher are all in view.',
    cannotShow: 'The exact lead distance, and the pitch that came before this camera view.', textAlternative: 'Between pitches a runner who was well off first base walks back toward it while the defense resets.',
    marks: [{ t: 7848.2, label: 'Runner well off first' }, { t: 7852.2, label: 'Moving back' }, { t: 7856, label: 'Close to the base' }],
  }),
  game({
    id: 'clip-run-advance', title: 'Runner from first on a ground ball', start: 4890.7, end: 4896.2, alternative: 'clip-run-return',
    camera: 'Broadcast camera high behind home, following the ball.', observed: 'On a ground ball up the middle, the runner from first is already between the bases when the infielder has the ball near 4892.90. He passes close to the fielder near 4893.40. The fielder then throws toward first, where the batter-runner reaches the base area near 4895.30.',
    cannotShow: 'The calls, or how large the lead was before the pitch.', textAlternative: 'A runner from first runs toward second in front of an infielder who fields a grounder. The infielder throws to first as the batter arrives.',
    marks: [{ t: 4892.06, label: 'Runner between the bases' }, { t: 4892.9, label: 'Ball fielded' }, { t: 4893.4, label: 'Runner passes the fielder' }, { t: 4895.3, label: 'Play at first' }],
  }),
]
