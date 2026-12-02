import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, staticFile, Easing, delayRender, continueRender, random} from 'remotion';
import cues from './cues.json';

export const FPS = 30, W = 1080, H = 1920;
export const fr = (s: number) => Math.round(s * FPS);
const clampO = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const spr = (frame: number, delay = 0, damping = 11, stiffness = 170) =>
  spring({frame: Math.max(0, frame - delay), fps: FPS, config: {damping, stiffness, mass: 0.7}});
export const lin = (frame: number, a: number, b: number, from = 0, to = 1, easing = Easing.inOut(Easing.cubic)) =>
  interpolate(frame, [a, b], [from, to], {...clampO, easing});
export const shake = (f: number, amp = 14) => (f >= 0 && f < 14 ? Math.sin(f * 2.4) * (14 - f) / 14 * amp : 0);
export const squash = (f: number) => {
  const k = Math.max(0, 1 - f / 10) * Math.cos(f * 0.9);
  return {sx: 1 + 0.25 * k, sy: 1 - 0.25 * k};
};

const BG = '#0A0E0B', PANEL = '#101711', PANEL2 = '#0D130E', LINE = '#22301F';
const GREEN = '#3DFF7A', GDIM = '#22C55E', AMBER = '#FFB224', RED = '#FF4440';
const TXT = '#EDF7EE', MUT = '#8FAE94', BLUE = '#3FA7D6', ORANGE = '#E2603C';

export const useFonts = () => {
  const [h] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    Promise.all([
      new FontFace('Pop', `url(${staticFile('pop-900.woff2')})`, {weight: '900'}).load(),
      new FontFace('Pop', `url(${staticFile('pop-600.woff2')})`, {weight: '600'}).load(),
      new FontFace('Mono', `url(${staticFile('mono-700.woff2')})`, {weight: '700'}).load(),
      new FontFace('Mono', `url(${staticFile('mono-400.woff2')})`, {weight: '400'}).load(),
    ]).then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); })
      .catch((e) => { console.error(e); continueRender(h); });
  }, [h]);
};

export const KineticWords: React.FC<{text: string; frame: number; delay?: number; size: number; color: string; stagger?: number; align?: string}> =
({text, frame, delay = 0, size, color, stagger = 3, align = 'center'}) => (
  <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: align === 'left' ? 'flex-start' : 'center', gap: size * 0.25, fontFamily: 'Pop', fontWeight: 900, fontSize: size, lineHeight: 1.05, color}}>
    {text.split(' ').map((w, i) => {
      const p = spr(frame, delay + i * stagger, 10, 190);
      return (
        <span key={i} style={{display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.12}}>
          <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 115}%) rotate(${(1 - p) * 6}deg)`}}>{w}</span>
        </span>
      );
    })}
  </div>
);

const Cam: React.FC<{frame: number; dur: number; depth?: number; children: React.ReactNode}> =
({frame, dur, depth = 0.35, children}) => {
  const t = lin(frame, 0, dur, 0, 1, Easing.linear);
  return <AbsoluteFill style={{transform: `scale(${1 + 0.05 * depth * t}) translate(${-30 * depth * t}px, ${-14 * depth * t}px)`}}>{children}</AbsoluteFill>;
};

const Bg: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{background: BG}}>
    <svg width={W} height={H} style={{position: 'absolute'}}>
      {Array.from({length: 13}).map((_, i) => <line key={`v${i}`} x1={i * 90} y1={0} x2={i * 90} y2={H} stroke={LINE} strokeWidth={1} opacity={0.35} />)}
      {Array.from({length: 22}).map((_, i) => <line key={`h${i}`} x1={0} y1={i * 90} x2={W} y2={i * 90} stroke={LINE} strokeWidth={1} opacity={0.35} />)}
      {Array.from({length: 26}).map((_, i) => {
        const x = random(`px${i}`) * W, sp = 0.3 + random(`ps${i}`) * 0.9, r = 2 + random(`pr${i}`) * 5;
        const y = H - ((frame * sp * 1.6 + random(`py${i}`) * H) % H);
        return <circle key={i} cx={x + Math.sin(frame * 0.04 + i) * 12} cy={y} r={r} fill={GREEN} opacity={0.10 + 0.16 * random(`po${i}`)} />;
      })}
      <rect x={0} y={((frame * 3.2) % (H + 300)) - 300} width={W} height={180} fill={GREEN} opacity={0.045} />
    </svg>
  </AbsoluteFill>
);

const Header: React.FC<{frame: number}> = ({frame}) => (
  <div style={{position: 'absolute', top: 64, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 3}}>
    <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 42, color: TXT}}>
      DIBEDAH<span style={{color: GREEN}}>_</span>
      <span style={{color: GREEN, opacity: Math.floor(frame / 16) % 2 === 0 ? 1 : 0.15}}>▊</span>
    </div>
    <div style={{fontFamily: 'Mono', fontWeight: 400, fontSize: 25, color: MUT, border: `2px solid ${LINE}`, borderRadius: 999, padding: '8px 20px', background: PANEL2}}>
      EP.02 · ISI FILE APK
    </div>
  </div>
);

/* Caption: blok WAJIB selesai di <=72% tinggi frame (1920*0.72=1382).
   bottom:552 -> tepi bawah blok di y=1368 (71.25%). Font besar + outline tebal. */
const Captions: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / FPS;
  const idx = cues.captions.findIndex((c) => t >= c.start && t < c.end);
  if (idx < 0) return null;
  const c = cues.captions[idx];
  const local = frame - fr(c.start);
  const p = spr(local, 0, 13, 200);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, bottom: 552, display: 'flex', justifyContent: 'center', zIndex: 4}}>
      <div style={{background: 'rgba(6,10,7,0.92)', border: `2px solid ${LINE}`, borderRadius: 22, padding: '20px 34px', transform: `scale(${0.92 + 0.08 * p})`, opacity: p}}>
        <div style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 46, color: TXT, textAlign: 'center', lineHeight: 1.25,
          textShadow: '2px 0 0 rgba(0,0,0,0.85), -2px 0 0 rgba(0,0,0,0.85), 0 2px 0 rgba(0,0,0,0.85), 0 -2px 0 rgba(0,0,0,0.85), 3px 3px 0 rgba(0,0,0,0.6)'}}>{c.text}</div>
      </div>
    </div>
  );
};

const AppIcon: React.FC<{size: number}> = ({size}) => (
  <div style={{width: size, height: size, borderRadius: size * 0.24, background: GDIM, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.45)'}}>
    <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
      <path d="M12 2 L21 7 V17 L12 22 L3 17 V7 Z" stroke="#fff" strokeWidth={2} />
      <path d="M3 7 L12 12 L21 7 M12 12 V22" stroke="#fff" strokeWidth={2} />
    </svg>
  </div>
);

/* ---------------- SCENE 1 — HOOK ---------------- */
const Scene1: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = fr(cues.bounds[0]);
  const landF = fr(cues.ev.drop_land);
  const dropP = lin(frame, 6, landF, 0, 1, Easing.in(Easing.quad));
  const iconY = -300 + 300 * dropP;
  const sq = frame >= landF ? squash(frame - landF) : {sx: 1, sy: 1};
  const mb = Math.round(lin(frame, fr(cues.ev.count0), fr(cues.ev.mb_slam), 0, 200, Easing.out(Easing.cubic)));
  const slamP = spr(frame, fr(cues.ev.mb_slam), 9, 210);
  const phoneShake = shake(frame - fr(cues.ev.mb_slam), 6) + shake(frame - landF, 5);
  const qs = [
    {x: 150, y: 620, s: 110, c: AMBER, d: 0}, {x: 872, y: 560, s: 88, c: GREEN, d: 7}, {x: 888, y: 930, s: 128, c: BLUE, d: 13},
  ];
  return (
    <Cam frame={frame} dur={dur}>
      <div style={{position: 'absolute', top: 246, left: 60, right: 60}}>
        <KineticWords text="ISINYA APA AJA" frame={frame} delay={fr(3.2)} size={82} color={GREEN} />
        <KineticWords text="SAMPE SEGEDE ITU?" frame={frame} delay={fr(3.2) + 9} size={82} color={TXT} />
      </div>
      <div style={{position: 'absolute', top: 540, left: 300, width: 480, height: 570, borderRadius: 46, border: `3px solid ${LINE}`, background: PANEL2, transform: `translateX(${phoneShake}px)`, overflow: 'hidden'}}>
        <div style={{display: 'flex', justifyContent: 'center', paddingTop: 18}}>
          <div style={{width: 120, height: 16, borderRadius: 8, background: LINE}} />
        </div>
        <div style={{display: 'flex', justifyContent: 'center', marginTop: 44}}>
          <div style={{transform: `translateY(${iconY}px) scale(${sq.sx}, ${sq.sy})`}}>
            <AppIcon size={168} />
          </div>
        </div>
        <div style={{textAlign: 'center', fontFamily: 'Mono', fontSize: 30, color: TXT, marginTop: 30}}>aplikasi.apk</div>
        <div style={{textAlign: 'center', marginTop: 26, transform: `scale(${0.8 + 0.2 * slamP})`}}>
          <span style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 118, color: AMBER}}>{mb}</span>
          <span style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 52, color: AMBER}}> MB</span>
        </div>
        <div style={{margin: '18px 60px 0', height: 18, borderRadius: 9, background: PANEL, border: `2px solid ${LINE}`, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${mb / 2}%`, background: AMBER}} />
        </div>
        <div style={{textAlign: 'center', fontFamily: 'Mono', fontSize: 23, color: MUT, marginTop: 16}}>ukuran unduhan</div>
      </div>
      {qs.map((q, i) => {
        const p = spr(frame, fr(cues.ev.qmark) + q.d, 9, 200);
        return (
          <div key={i} style={{position: 'absolute', left: q.x, top: q.y + Math.sin(frame * 0.07 + i * 2) * 10, fontFamily: 'Pop', fontWeight: 900, fontSize: q.s, color: q.c, transform: `scale(${p}) rotate(${-8 + i * 7}deg)`, opacity: p}}>?</div>
        );
      })}
    </Cam>
  );
};

/* ---------------- SCENE 2 — APK = ZIP ---------------- */
const CHIPS = [
  {n: 'AndroidManifest.xml', c: AMBER}, {n: 'classes.dex', c: GREEN}, {n: 'resources.arsc', c: BLUE}, {n: 'res/', c: '#8B5CF6'},
  {n: 'assets/', c: ORANGE}, {n: 'lib/', c: '#0EA5A5'}, {n: 'META-INF/', c: RED}, {n: 'ikon.png', c: GDIM},
];
const Scene2: React.FC = () => {
  const frame = useCurrentFrame();
  const start = 0; // local
  const dur = fr(cues.bounds[1] - cues.bounds[0]);
  const renL = fr(cues.ev.rename - cues.bounds[0]);
  const burL = fr(cues.ev.burst - cues.bounds[0]);
  const renamed = frame >= renL;
  const glitching = frame >= renL && frame < renL + 12;
  const gl = glitching ? (random(`g${frame}`) - 0.5) * 22 : 0;
  const pullX = lin(frame, burL - 16, burL + 4, 150, 905, Easing.inOut(Easing.cubic));
  return (
    <Cam frame={frame} dur={dur}>
      <div style={{position: 'absolute', top: 252, left: 60, right: 60}}>
        <KineticWords text="APK ITU CUMA ZIP" frame={frame} delay={10} size={78} color={GREEN} />
        <div style={{textAlign: 'center', fontFamily: 'Mono', fontSize: 29, color: MUT, marginTop: 24, opacity: lin(frame, 40, 58)}}>
          ganti namanya, isinya langsung keliatan
        </div>
      </div>
      <div style={{position: 'absolute', top: 500, left: 130, width: 820, background: PANEL, border: `2px solid ${renamed ? GDIM : LINE}`, borderRadius: 26, padding: '38px 0', textAlign: 'center', transform: `translateX(${gl}px)`}}>
        <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 66, color: TXT}}>aplikasi</span>
        {!renamed && <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 66, color: AMBER}}>.apk</span>}
        {renamed && <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 66, color: GREEN}}>.zip</span>}
        {glitching && <span style={{position: 'absolute', right: 118, top: 38, fontFamily: 'Mono', fontWeight: 700, fontSize: 66, color: RED, opacity: 0.6, transform: `translateX(${-gl * 1.6}px)`}}>.apk</span>}
      </div>
      <svg style={{position: 'absolute', top: 716, left: 0}} width={W} height={70}>
        {Array.from({length: 40}).map((_, i) => (
          <rect key={i} x={140 + i * 20} y={i % 2 === 0 ? 8 : 26} width={11} height={22} rx={3} fill={LINE} />
        ))}
        <line x1={140} y1={36} x2={940} y2={36} stroke={MUT} strokeWidth={3} />
        <g transform={`translate(${pullX}, 36)`}>
          <rect x={-13} y={-24} width={26} height={48} rx={9} fill={AMBER} stroke="#0A0E0B" strokeWidth={3} />
          <circle cx={0} cy={30} r={9} fill={AMBER} stroke="#0A0E0B" strokeWidth={3} />
        </g>
      </svg>
      <div style={{position: 'absolute', top: 836, left: 0, right: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 198px)', gap: 14, justifyContent: 'center'}}>
        {CHIPS.map((c, i) => {
          const col = i % 4, row = Math.floor(i / 4);
          const tx = 127 + col * 212 + 99, ty = 836 + row * 98 + 42;
          const p = spr(frame, burL + i * 3, 11, 185);
          const sx = 540 + (random(`cx${i}`) - 0.5) * 120, sy = 745;
          return (
            <div key={i} style={{width: 198, height: 84, borderRadius: 16, background: PANEL, border: `2px solid ${LINE}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', boxSizing: 'border-box',
              transform: `translate(${sx - tx + (tx - sx) * p}px, ${sy - ty + (ty - sy) * p}px) scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * (random(`cr${i}`) - 0.5) * 40}deg)`, opacity: p, zIndex: 2}}>
              <div style={{width: 16, height: 16, borderRadius: 5, background: c.c, flexShrink: 0}} />
              <div style={{fontFamily: 'Mono', fontSize: 19, color: TXT, whiteSpace: 'nowrap', overflow: 'hidden'}}>{c.n}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: 1076, left: 60, right: 60, textAlign: 'center', fontFamily: 'Mono', fontSize: 27, color: MUT, opacity: lin(frame, burL + 26, burL + 44)}}>
        satu file, isinya ribuan file kecil
      </div>
    </Cam>
  );
};

/* ---------------- SCENE 3 — ISI UTAMA ---------------- */
const S3START = cues.bounds[1];
const ST = cues.steps.map((s) => fr(s - S3START)); // awal tiap stage (frame lokal)
const STAMP_LOCAL = fr(cues.ev.stamp - S3START);

const StepDots3: React.FC<{frame: number}> = ({frame}) => {
  const active = frame < ST[1] ? 1 : frame < ST[2] ? 2 : frame < ST[3] ? 3 : 4;
  return (
    <div style={{display: 'flex', gap: 14, alignItems: 'center'}}>
      {[1, 2, 3, 4].map((n) => {
        const on = active >= n;
        return (
          <div key={n} style={{width: 54, height: 54, borderRadius: 27, border: `3px solid ${on ? GREEN : LINE}`, background: on ? GREEN : 'transparent', color: on ? '#0A0E0B' : MUT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Mono', fontWeight: 700, fontSize: 26, transform: `scale(${active === n ? 1.15 : 1})`}}>{n}</div>
        );
      })}
    </div>
  );
};

const StageHead: React.FC<{badge: string; word: string; color: string; frame: number}> = ({badge, word, color, frame}) => (
  <>
    <div style={{position: 'absolute', top: 348, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 28, color: '#0A0E0B', background: color, borderRadius: 12, padding: '9px 22px', transform: `scale(${spr(frame, 2, 11, 190)})`}}>{badge}</div>
    </div>
    <div style={{position: 'absolute', top: 424, left: 60, right: 60}}>
      <KineticWords text={word} frame={frame} delay={6} size={62} color={TXT} />
    </div>
  </>
);

const StageManifest: React.FC<{frame: number}> = ({frame}) => {
  const p = spr(frame, 4, 12, 175);
  const perms = [
    {n: 'KAMERA', d: 102}, {n: 'LOKASI', d: 138}, {n: 'KONTAK', d: 174},
  ];
  return (
    <div>
      <StageHead badge="AndroidManifest.xml" word="KTP-NYA APLIKASI" color={AMBER} frame={frame} />
      <div style={{position: 'absolute', top: 580, left: 130, width: 820, background: PANEL, border: `2px solid ${LINE}`, borderRadius: 26, padding: '30px 36px', transform: `scale(${0.93 + 0.07 * p}) rotate(${-1 + p}deg)`, opacity: p}}>
        <div style={{fontFamily: 'Mono', fontSize: 24, color: MUT, letterSpacing: 2}}>KARTU IDENTITAS APLIKASI</div>
        <div style={{display: 'flex', gap: 28, marginTop: 24}}>
          <AppIcon size={128} />
          <div style={{fontFamily: 'Mono', fontSize: 27, color: TXT, lineHeight: 1.65}}>
            <div>nama&nbsp;&nbsp;: <span style={{color: GREEN}}>Aplikasi Serbaguna</span></div>
            <div>paket&nbsp;: com.contoh.app</div>
            <div>versi&nbsp;: 3.2.1</div>
          </div>
        </div>
        <div style={{fontFamily: 'Mono', fontSize: 24, color: MUT, marginTop: 28}}>DAFTAR IZIN:</div>
        <div style={{display: 'flex', gap: 16, marginTop: 14}}>
          {perms.map((pm, i) => {
            const pp = spr(frame, pm.d, 9, 205);
            return (
              <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, background: PANEL2, border: `2px solid ${GDIM}`, borderRadius: 999, padding: '12px 22px', transform: `scale(${pp})`, opacity: pp}}>
                <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 25, color: TXT}}>{pm.n}</span>
                <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 25, color: GREEN}}>✓</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const Gear: React.FC<{x: number; y: number; r: number; rot: number; color: string}> = ({x, y, r, rot, color}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    {Array.from({length: 8}).map((_, i) => (
      <rect key={i} x={-r * 0.17} y={-r * 1.22} width={r * 0.34} height={r * 0.4} rx={r * 0.08} fill={color} transform={`rotate(${i * 45})`} />
    ))}
    <circle r={r * 0.95} fill={color} />
    <circle r={r * 0.4} fill={BG} />
  </g>
);

const hexLine = (seed: string) => {
  const chars = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 8; i++) s += chars[Math.floor(random(`${seed}b${i}`) * 16)] + chars[Math.floor(random(`${seed}c${i}`) * 16)] + ' ';
  return s.trim();
};

const StageDex: React.FC<{frame: number}> = ({frame}) => {
  return (
    <div>
      <StageHead badge="classes.dex" word="OTAKNYA" color={GREEN} frame={frame} />
      <svg style={{position: 'absolute', top: 545, left: 60}} width={400} height={400}>
        <Gear x={150} y={160} r={105} rot={frame * 1.1} color={GDIM} />
        <Gear x={308} y={268} r={70} rot={-frame * 1.65 + 22} color={AMBER} />
      </svg>
      <div style={{position: 'absolute', top: 560, left: 500, width: 470, background: PANEL2, border: `2px solid ${LINE}`, borderRadius: 20, padding: '24px 26px'}}>
        <div style={{fontFamily: 'Mono', fontSize: 22, color: MUT, marginBottom: 14}}>classes.dex — bytecode</div>
        {Array.from({length: 9}).map((_, i) => {
          const lp = spr(frame, 14 + i * 9, 12, 200);
          return (
            <div key={i} style={{fontFamily: 'Mono', fontSize: 23, color: i % 3 === 0 ? GREEN : MUT, lineHeight: 1.5, opacity: lp, transform: `translateX(${(1 - lp) * 30}px)`}}>
              <span style={{color: AMBER}}>{`0${i * 16}`.slice(-4)}</span>&nbsp;&nbsp;{hexLine(`hx${i}`)}
            </div>
          );
        })}
        <div style={{fontFamily: 'Mono', fontSize: 23, color: GREEN, opacity: Math.floor(frame / 14) % 2 === 0 ? 1 : 0.2}}>▊</div>
      </div>
      <div style={{position: 'absolute', top: 1052, left: 60, right: 60, textAlign: 'center', fontFamily: 'Mono', fontSize: 27, color: MUT, opacity: lin(frame, 60, 80)}}>
        kode yang udah dikompilasi jadi bahasa mesin
      </div>
    </div>
  );
};

const TILES = [
  {k: 'img', label: 'gambar'}, {k: 'layout', label: 'layout'}, {k: 'snd', label: 'suara'}, {k: 'txt', label: 'teks'},
  {k: 'vid', label: 'video'}, {k: 'Aa', label: 'font'}, {k: 'img', label: 'ikon'}, {k: 'layout', label: 'tema'},
];
const TileGlyph: React.FC<{k: string}> = ({k}) => {
  if (k === 'img') return (
    <svg width={86} height={64} viewBox="0 0 86 64"><rect x={2} y={2} width={82} height={60} rx={8} fill={BLUE} /><circle cx={26} cy={22} r={8} fill="#FFC93C" /><path d="M4 58 L32 32 L52 48 L64 38 L82 56 L82 58 Z" fill={GDIM} /></svg>
  );
  if (k === 'layout') return (
    <svg width={86} height={64} viewBox="0 0 86 64"><rect x={4} y={4} width={78} height={16} rx={4} fill={MUT} /><rect x={4} y={28} width={36} height={32} rx={4} fill={BLUE} /><rect x={48} y={28} width={34} height={14} rx={4} fill={GDIM} /><rect x={48} y={48} width={34} height={12} rx={4} fill={AMBER} /></svg>
  );
  if (k === 'snd') return (
    <svg width={86} height={64} viewBox="0 0 86 64">{[10, 24, 40, 22, 48, 30, 14].map((h, i) => <rect key={i} x={8 + i * 11} y={32 - h / 2} width={6} height={h} rx={3} fill={GREEN} />)}</svg>
  );
  if (k === 'vid') return (
    <svg width={86} height={64} viewBox="0 0 86 64"><rect x={2} y={6} width={82} height={52} rx={9} fill={ORANGE} /><path d="M36 22 L58 32 L36 42 Z" fill="#fff" /></svg>
  );
  return <div style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 44, color: TXT}}>Aa</div>;
};
const StageRes: React.FC<{frame: number}> = ({frame}) => (
  <div>
    <StageHead badge="res/ + assets/" word="TAMPILAN + MEDIA" color={BLUE} frame={frame} />
    <div style={{position: 'absolute', top: 566, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16}}>
      {['res/', 'assets/'].map((f, i) => {
        const p = spr(frame, 8 + i * 8, 11, 190);
        return <div key={i} style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 27, color: '#0A0E0B', background: i === 0 ? BLUE : ORANGE, borderRadius: '14px 14px 0 0', padding: '10px 26px', transform: `translateY(${(1 - p) * 16}px)`, opacity: p}}>{f}</div>;
      })}
    </div>
    <div style={{position: 'absolute', top: 632, left: 0, right: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 198px)', gap: 14, justifyContent: 'center'}}>
      {TILES.map((tl, i) => {
        const p = spr(frame, 16 + i * 5, 10, 195);
        return (
          <div key={i} style={{width: 198, height: 168, borderRadius: 18, background: PANEL, border: `2px solid ${LINE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, transform: `scale(${0.6 + 0.4 * p})`, opacity: p}}>
            <TileGlyph k={tl.k} />
            <div style={{fontFamily: 'Mono', fontSize: 21, color: MUT}}>{tl.label}</div>
          </div>
        );
      })}
    </div>
    <div style={{position: 'absolute', top: 1052, left: 60, right: 60, textAlign: 'center', fontFamily: 'Mono', fontSize: 27, color: MUT, opacity: lin(frame, 70, 90)}}>
      semua aset tampilan numpuk di sini
    </div>
  </div>
);

const StageSign: React.FC<{frame: number}> = ({frame}) => {
  const stampL = STAMP_LOCAL - ST[3];
  const sp = spr(frame, stampL, 8, 165);
  const ringP = lin(frame, stampL, stampL + 22, 0, 1, Easing.out(Easing.cubic));
  const cardShake = shake(frame - stampL, 9);
  return (
    <div>
      <StageHead badge="META-INF/" word="TANDA TANGAN DIGITAL" color={RED} frame={frame} />
      <div style={{position: 'absolute', top: 580, left: 170, width: 740, background: PANEL, border: `3px solid ${frame >= stampL + 4 ? GDIM : LINE}`, borderRadius: 26, padding: '38px 42px', transform: `translateX(${cardShake}px)`}}>
        <div style={{fontFamily: 'Mono', fontSize: 25, color: MUT}}>sertifikat pengembang</div>
        <div style={{fontFamily: 'Mono', fontSize: 30, color: TXT, marginTop: 20}}>developer : <span style={{color: GREEN}}>studio.asli</span></div>
        <div style={{marginTop: 30, display: 'flex', flexDirection: 'column', gap: 16}}>
          {[640, 560, 610].map((w, i) => <div key={i} style={{width: w, height: 17, borderRadius: 8, background: LINE}} />)}
        </div>
        <div style={{position: 'absolute', right: 44, bottom: 36}}>
          <svg width={130} height={130} viewBox="0 0 100 100">
            <circle cx={50} cy={50} r={44} fill="none" stroke={AMBER} strokeWidth={4} />
            <circle cx={50} cy={50} r={33} fill="none" stroke={AMBER} strokeWidth={2.5} />
            <path d="M50 28 L57 42 L72 43 L61 53 L64 68 L50 60 L36 68 L39 53 L28 43 L43 42 Z" fill={AMBER} />
          </svg>
        </div>
        <div style={{height: 130}} />
        {frame >= stampL - 2 && (
          <div style={{position: 'absolute', left: 150, top: 120, transform: `scale(${2.3 - 1.3 * sp}) rotate(-11deg)`, opacity: Math.min(1, sp * 2)}}>
            <div style={{border: `6px solid ${GREEN}`, borderRadius: 18, padding: '16px 30px', background: 'rgba(10,20,12,0.55)'}}>
              <div style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 47, color: GREEN, letterSpacing: 1}}>ASLI ✓ TERVERIFIKASI</div>
            </div>
          </div>
        )}
        {frame >= stampL && (
          <svg style={{position: 'absolute', left: 330, top: 130, overflow: 'visible'}} width={10} height={10}>
            <circle r={30 + ringP * 190} fill="none" stroke={GREEN} strokeWidth={5} opacity={0.55 * (1 - ringP)} />
          </svg>
        )}
      </div>
      <div style={{position: 'absolute', top: 1052, left: 60, right: 60, textAlign: 'center', fontFamily: 'Mono', fontSize: 27, color: MUT, opacity: lin(frame, stampL + 30, stampL + 50)}}>
        bukti aplikasi beneran dari developer aslinya
      </div>
    </div>
  );
};

const Scene3: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = fr(cues.bounds[2] - cues.bounds[1]);
  return (
    <Cam frame={frame} dur={dur} depth={0.25}>
      <div style={{position: 'absolute', top: 236, left: 90, right: 90, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 56, color: TXT}}>ISI UTAMA APK</div>
        <StepDots3 frame={frame} />
      </div>
      {frame < ST[1] && <StageManifest frame={frame - ST[0]} />}
      {frame >= ST[1] && frame < ST[2] && <StageDex frame={frame - ST[1]} />}
      {frame >= ST[2] && frame < ST[3] && <StageRes frame={frame - ST[2]} />}
      {frame >= ST[3] && <StageSign frame={frame - ST[3]} />}
    </Cam>
  );
};

/* ---------------- SCENE 4 — KESIMPULAN ---------------- */
const SEGS = [
  {n: 'kode', pct: 8, c: GREEN}, {n: 'gambar', pct: 34, c: BLUE}, {n: 'video', pct: 30, c: ORANGE}, {n: 'library', pct: 28, c: AMBER},
];
const Scene4: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = fr(cues.bounds[3] - cues.bounds[2]);
  const barL = fr(cues.ev.bar_in - cues.bounds[2]);
  const permL = fr(cues.ev.perm_in - cues.bounds[2]);
  const circL = fr(cues.ev.circle - cues.bounds[2]);
  const part1Op = lin(frame, permL - 10, permL + 4, 1, 0);
  const rows = [
    {n: 'nyalain lampu LED', ok: true}, {n: 'kamera', ok: true}, {n: 'baca SMS', ok: false},
  ];
  let acc = 0;
  return (
    <Cam frame={frame} dur={dur}>
      <div style={{opacity: part1Op}}>
        <div style={{position: 'absolute', top: 252, left: 90, right: 90}}>
          <KineticWords text="YANG BIKIN GEDE" frame={frame} delay={4} size={60} color={TXT} align="left" />
        </div>
        <div style={{position: 'absolute', top: 430, left: 120, width: 840, height: 100, borderRadius: 20, overflow: 'hidden', display: 'flex', background: PANEL2, border: `2px solid ${LINE}`}}>
          {SEGS.map((s, i) => {
            const w = lin(frame, barL + i * 10, barL + i * 10 + 34, 0, s.pct, Easing.out(Easing.cubic));
            return <div key={i} style={{width: `${w}%`, height: '100%', background: s.c}} />;
          })}
        </div>
        <div style={{position: 'absolute', top: 552, left: 120, width: 840}}>
          {SEGS.map((s, i) => {
            const left = acc; acc += s.pct;
            const lp = spr(frame, barL + 16 + i * 10, 11, 185);
            const val = Math.round(lin(frame, barL + i * 10, barL + i * 10 + 34, 0, s.pct, Easing.out(Easing.cubic)));
            return (
              <div key={i} style={{position: 'absolute', left: `${left}%`, width: `${s.pct}%`, textAlign: 'center', opacity: lp, transform: `translateY(${(1 - lp) * 18}px)`}}>
                <div style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 29, color: TXT}}>{s.n}</div>
                <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 29, color: s.c}}>{val}%</div>
              </div>
            );
          })}
        </div>
        <div style={{position: 'absolute', top: 700, left: 60, right: 60, textAlign: 'center', fontFamily: 'Mono', fontSize: 28, color: MUT, opacity: lin(frame, barL + 50, barL + 68)}}>
          kode cuma secuil. sisanya gambar, video, library.
        </div>
      </div>
      {frame >= permL - 6 && (
        <div>
          <div style={{position: 'absolute', top: 300, left: 110, width: 860, background: PANEL, border: `2px solid ${LINE}`, borderRadius: 26, padding: '32px 38px', opacity: lin(frame, permL - 6, permL + 6), transform: `translateY(${(1 - lin(frame, permL - 6, permL + 6)) * 40}px)`}}>
            <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 28, color: AMBER}}>APLIKASI SENTER MINTA IZIN:</div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 26}}>
              {rows.map((r, i) => {
                const rp = spr(frame, permL + 6 + i * 12, 11, 190);
                return (
                  <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: PANEL2, border: `2px solid ${r.ok ? LINE : RED}`, borderRadius: 16, padding: '20px 24px', transform: `translateX(${(1 - rp) * 70}px)`, opacity: rp}}>
                    <div style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 36, color: TXT}}>{r.n}</div>
                    {r.ok
                      ? <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 24, color: '#0A0E0B', background: GDIM, borderRadius: 9, padding: '6px 16px'}}>WAJAR</div>
                      : <div style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 24, color: '#fff', background: RED, borderRadius: 9, padding: '6px 16px'}}>BUAT APA??</div>}
                  </div>
                );
              })}
            </div>
          </div>
          {frame >= circL - 4 && (
            <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={H}>
              <ellipse cx={540} cy={667} rx={445} ry={57} fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round"
                pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - lin(frame, circL, circL + 18, 0, 1, Easing.out(Easing.cubic)))}
                transform={`rotate(-1.5 540 667)`} />
            </svg>
          )}
          {frame >= circL + 8 && (
            <div style={{position: 'absolute', top: 880, left: 60, right: 60}}>
              <KineticWords text="IZIN ANEH = LAMPU MERAH" frame={frame} delay={circL + 8} size={56} color={RED} />
            </div>
          )}
        </div>
      )}
    </Cam>
  );
};

/* ---------------- SCENE 5 — CTA ---------------- */
const Scene5: React.FC = () => {
  const frame = useCurrentFrame();
  const p = spr(frame, 4, 10, 170);
  const btnP = spr(frame, 58, 9, 200);
  return (
    <Cam frame={frame} dur={fr(cues.dur - cues.bounds[3])} depth={0.2}>
      <div style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', transform: `scale(${0.85 + 0.15 * p})`, opacity: p}}>
        <span style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 138, color: TXT}}>DIBEDAH</span>
        <span style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 138, color: GREEN}}>_</span>
        <span style={{fontFamily: 'Mono', fontWeight: 700, fontSize: 90, color: GREEN, opacity: Math.floor(frame / 16) % 2 === 0 ? 1 : 0.1}}>▊</span>
      </div>
      <div style={{position: 'absolute', top: 740, left: 110, right: 110, background: PANEL, border: `2px solid ${LINE}`, borderRadius: 26, padding: '36px 40px', textAlign: 'center', opacity: lin(frame, 24, 38)}}>
        <div style={{fontFamily: 'Mono', fontSize: 27, color: AMBER}}>EPISODE BERIKUTNYA</div>
        <div style={{fontFamily: 'Pop', fontWeight: 900, fontSize: 66, color: TXT, marginTop: 14, lineHeight: 1.12}}>BRUTE FORCE</div>
        <div style={{fontFamily: 'Pop', fontWeight: 600, fontSize: 38, color: MUT, marginTop: 10}}>Gimana Hacker Nebak Password Lo</div>
      </div>
      <div style={{position: 'absolute', top: 1086, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{background: GREEN, color: '#0A0E0B', fontFamily: 'Pop', fontWeight: 900, fontSize: 38, borderRadius: 999, padding: '20px 44px', transform: `scale(${btnP})`}}>FOLLOW BIAR NGGAK KETINGGALAN</div>
      </div>
    </Cam>
  );
};

/* ---------------- ROOT COMP ---------------- */
export const Wipes: React.FC = () => {
  const frame = useCurrentFrame();
  const palette = [[GREEN, BG], ['#14532D', GREEN], [BG, '#14532D'], [AMBER, BG]];
  return (
    <>
      {cues.bounds.map((bt, i) => {
        const b = fr(bt);
        const panel = (lag: number, color: string, z: number) => {
          const f = frame - lag;
          if (f < b - 9 || f > b + 9) return null;
          const y = f < b ? interpolate(f, [b - 9, b], [H, 0], {...clampO, easing: Easing.out(Easing.cubic)})
                          : interpolate(f, [b, b + 9], [0, -H], {...clampO, easing: Easing.in(Easing.cubic)});
          return <div key={`${i}-${z}`} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, background: color, transform: `translateY(${y}px)`, zIndex: z}} />;
        };
        const c = palette[i % palette.length];
        return <React.Fragment key={i}>{panel(3, c[1], 5)}{panel(0, c[0], 6)}</React.Fragment>;
      })}
    </>
  );
};

export const Main: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const bs = cues.bounds.map(fr), total = fr(cues.dur);
  const scenes = [Scene1, Scene2, Scene3, Scene4, Scene5] as React.FC[];
  const starts = [0, ...bs], ends = [...bs, total];
  return (
    <AbsoluteFill style={{background: BG}}>
      <Audio src={staticFile('mix.wav')} />
      <Bg frame={frame} />
      {scenes.map((S, i) => <Sequence key={i} from={starts[i]} durationInFrames={ends[i] - starts[i]}><S /></Sequence>)}
      <Header frame={frame} />
      <Captions frame={frame} />
      <Wipes />
      <AbsoluteFill style={{background: BG, opacity: lin(frame, total - 14, total), zIndex: 20, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
