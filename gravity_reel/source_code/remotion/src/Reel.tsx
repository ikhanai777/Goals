import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Subtitles} from './Subtitles';
import {Atmosphere, Body, City, Cutaway, Evolve, Hook, Ocean, Physics, Rocket, Sunrise} from './scenes';
// scene, first frame, length  (30 fps) — the storyboard timing
export const EDL: [React.FC, number, number][] = [
  [Hook, 0, 150], [Physics, 150, 180], [Body, 330, 240], [City, 570, 120], [Cutaway, 690, 120],
  [Ocean, 810, 210], [Atmosphere, 1020, 210], [Rocket, 1230, 240], [Sunrise, 1470, 135], [Evolve, 1590, 210],
];
const Flash = () => { const f = useCurrentFrame(); return <AbsoluteFill style={{background: '#9fd0ff', mixBlendMode: 'screen', opacity: 0.20 * Math.exp(-f / 1.8)}} />; };
export const Reel = () => <AbsoluteFill style={{background: '#02050c'}}>
  {EDL.map(([S, a, n], i) => <Sequence key={i} from={a} durationInFrames={n}><S /></Sequence>)}
  {EDL.slice(1, 8).map(([, a], i) => <Sequence key={'f' + i} from={a} durationInFrames={8}><Flash /></Sequence>)}
  <Subtitles /><Audio src={staticFile('mix.wav')} /></AbsoluteFill>;
