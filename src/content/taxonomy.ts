import type { Academy, AcademyId, Concept } from './schema.ts'

const c = (academy: AcademyId, id: string, name: string, ...prerequisites: string[]): Concept => ({ id, academy, name, prerequisites })

export const academies: Academy[] = [
  { id: 'hitting', name: 'Hitting', tagline: 'Timing, space and swing decisions', roadmap: ['Load, gather and landing', 'Pitch height and barrel space', 'Approach by count', 'Evaluating unfamiliar swings'] },
  { id: 'pitching', name: 'Pitching', tagline: 'Movement, release and sequencing', roadmap: ['Reading a delivery', 'Release, spin and movement', 'Tunnelling and sequencing', 'Hitter matchups'] },
  { id: 'infield', name: 'Infield', tagline: 'Hops, feet and the clock', roadmap: ['Choosing the hop', 'Forehand and backhand', 'Feeds and pivots', 'Throwing on the move'] },
  { id: 'outfield', name: 'Outfield', tagline: 'First reads and honest routes', roadmap: ['First read and first step', 'Routes and wall awareness', 'Ground balls and transfer', 'Cutoff decisions'] },
  { id: 'baserunning', name: 'Baserunning', tagline: 'Leads, reads and risk', roadmap: ['Leads and secondary leads', 'Pitcher tendencies and jumps', 'Turns and tags', 'Risk by game context'] },
  { id: 'iq', name: 'Baseball IQ', tagline: 'Think one play ahead', roadmap: ['Counts and run value', 'Positioning and anticipation', 'Relays and responsibilities', 'Inning simulations'] },
  { id: 'athletic', name: 'Athletic development', tagline: 'Move well, build gradually', roadmap: ['Movement vocabulary and adaptation', 'Sprint and jump', 'Rotational power', 'Measuring progress honestly'] },
  { id: 'recovery', name: 'Recovery and nutrition', tagline: 'Sleep, fuel and workload', roadmap: ['Sleep, fluid and fuel basics', 'Throwing workload and rest', 'Travel and tournament days', 'Knowing when to ask for help'] },
  { id: 'mental', name: 'Mental performance', tagline: 'Attention, routines and resets', roadmap: ['Attention and the reset', 'Pre-pitch routines', 'Pressure and confidence', 'Judging decisions, not outcomes'] },
  { id: 'analytics', name: 'Advanced analytics', tagline: 'Evidence, noise and honest claims', roadmap: ['Samples and noise', 'Contact quality', 'Pitch movement and release', 'Writing a scouting report'] },
]

export const concepts: Concept[] = [
  c('hitting', 'hit-load-gather', 'Load and gather'), c('hitting', 'hit-stride-landing', 'Stride and front-foot landing', 'hit-load-gather'), c('hitting', 'hit-contact-point', 'Contact point by pitch location', 'hit-stride-landing'), c('hitting', 'hit-sequence', 'Pelvis, trunk and barrel order', 'hit-stride-landing'), c('hitting', 'hit-approach-count', 'Approach by count', 'iq-count-leverage'), c('hitting', 'hit-swing-decision', 'Swing decisions and visual cues', 'hit-approach-count'),
  c('pitching', 'pit-delivery-phases', 'Phases of a delivery'), c('pitching', 'pit-foot-contact', 'Front-foot contact and lead leg', 'pit-delivery-phases'), c('pitching', 'pit-arm-timing', 'Arm timing at landing', 'pit-foot-contact'), c('pitching', 'pit-movement', 'Spin and pitch movement'), c('pitching', 'pit-tunnel-sequence', 'Tunnelling and sequencing', 'pit-movement'), c('pitching', 'pit-command', 'Command and location intent', 'pit-delivery-phases'),
  c('infield', 'inf-ready-step', 'Ready position and first step'), c('infield', 'inf-hop-selection', 'Hop selection', 'inf-ready-step'), c('infield', 'inf-glove-angle', 'Approach angle and glove presentation', 'inf-hop-selection'), c('infield', 'inf-transfer-feet', 'Exchange and throwing footwork', 'inf-glove-angle'), c('infield', 'inf-feeds-pivots', 'Feeds and pivots', 'inf-transfer-feet'),
  c('outfield', 'out-first-read', 'Pre-pitch setup and first read'), c('outfield', 'out-drop-step', 'Drop step and crossover', 'out-first-read'), c('outfield', 'out-route', 'Route efficiency', 'out-drop-step'), c('outfield', 'out-throw-decision', 'Ground balls, transfer and cutoff choice', 'out-route'),
  c('baserunning', 'run-primary-secondary', 'Primary and secondary leads'), c('baserunning', 'run-pitcher-read', 'Reading the pitcher', 'run-primary-secondary'), c('baserunning', 'run-turns-tags', 'Turns and tag decisions', 'run-primary-secondary'), c('baserunning', 'run-risk', 'Risk by game context', 'iq-run-expectancy'),
  c('iq', 'iq-count-leverage', 'Count leverage'), c('iq', 'iq-run-expectancy', 'Run expectancy', 'iq-count-leverage'), c('iq', 'iq-positioning', 'Positioning and anticipation'), c('iq', 'iq-relays', 'Relays and responsibilities', 'iq-positioning'), c('iq', 'iq-tactics', 'Competing tactical choices', 'iq-run-expectancy'),
  c('athletic', 'ath-vocabulary', 'Movement vocabulary'), c('athletic', 'ath-adaptation', 'Training adaptation and progression', 'ath-vocabulary'), c('athletic', 'ath-sprint-jump', 'Sprint and jump mechanics', 'ath-vocabulary'), c('athletic', 'ath-measurement', 'Measurement limits', 'ath-adaptation'),
  c('recovery', 'rec-sleep', 'Sleep routines'), c('recovery', 'rec-fuel-fluid', 'Fuel and hydration'), c('recovery', 'rec-workload', 'Workload, fatigue and rest'), c('recovery', 'rec-ask-help', 'When to involve an adult or clinician', 'rec-workload'),
  c('mental', 'men-attention', 'Attention control'), c('mental', 'men-reset', 'Reset after errors', 'men-attention'), c('mental', 'men-routine', 'Routines and pressure', 'men-attention'), c('mental', 'men-decision-quality', 'Decision quality versus result', 'men-reset'),
  c('analytics', 'ana-sample-size', 'Sample size'), c('analytics', 'ana-selection-bias', 'Selection bias and causation', 'ana-sample-size'), c('analytics', 'ana-contact-quality', 'Exit velocity and launch angle', 'ana-sample-size'), c('analytics', 'ana-pitch-data', 'Pitch movement and release data', 'pit-movement'), c('analytics', 'ana-scouting', 'Scouting reports and uncertainty', 'ana-selection-bias'),
]

/** Launch units. Lesson and unit IDs are permanent. */
export const unitPlan = {
  hitting: ['hit-u1-landing', 'hit-u1-l1-gather', 'hit-u1-l2-landing-window', 'hit-u1-l3-contact-depth'],
  pitching: ['pit-u1-delivery', 'pit-u1-l1-phases', 'pit-u1-l2-foot-contact', 'pit-u1-l3-camera-limits'],
  infield: ['inf-u1-hop', 'inf-u1-l1-ready', 'inf-u1-l2-hop-choice', 'inf-u1-l3-exchange'],
  outfield: ['out-u1-read', 'out-u1-l1-first-read', 'out-u1-l2-drop-step', 'out-u1-l3-throw-choice'],
  baserunning: ['run-u1-leads', 'run-u1-l1-primary', 'run-u1-l2-pitcher-read', 'run-u1-l3-risk'],
  iq: ['iq-u1-value', 'iq-u1-l1-counts', 'iq-u1-l2-run-value', 'iq-u1-l3-positioning'],
  athletic: ['ath-u1-basics', 'ath-u1-l1-vocabulary', 'ath-u1-l2-adaptation', 'ath-u1-l3-measuring'],
  recovery: ['rec-u1-basics', 'rec-u1-l1-sleep', 'rec-u1-l2-fuel', 'rec-u1-l3-workload'],
  mental: ['men-u1-attention', 'men-u1-l1-attention', 'men-u1-l2-reset', 'men-u1-l3-decisions'],
  analytics: ['ana-u1-samples', 'ana-u1-l1-small-samples', 'ana-u1-l2-bias', 'ana-u1-l3-contact'],
} as const satisfies Record<AcademyId, readonly [string, string, string, string]>
