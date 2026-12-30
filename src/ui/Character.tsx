import type { ReactNode } from 'react';
import type { Avatar } from '../types';

/**
 * A Peking-opera bust drawn in code, so every learner gets their own face paint, costume colour and rank.
 * The costume grows with the character: back flags from Lv 11, pheasant plumes from Lv 21, gold trim from Lv 31.
 */
export type Look = Omit<Avatar, 'role'> & { role: Avatar['role'] | 'hau' };

const INK = '#14262c';
const SKIN = '#fbdcc4';
const RED = '#d8322c';
const GOLD = '#f2b01e';
const WHITE = '#fffaf2';

const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 110;
};
const flip = (node: ReactNode) => (
  <>
    {node}
    <g transform="translate(240 0) scale(-1 1)">{node}</g>
  </>
);

function Motif({ paint, fill }: { paint: number; fill: string }) {
  if (paint === 0) return <path d="M111 101a10 10 0 1 0 17 8a11 11 0 0 1-17-8z" fill={fill} />;
  if (paint === 1) return <path d="M120 92c7 8 9 13 6 19-2 4-10 4-12 0-3-6-1-11 6-19z" fill={fill} />;
  return (
    <g fill={fill}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx="120" cy="98" r="4.4" transform={`rotate(${a} 120 104)`} />
      ))}
      <circle cx="120" cy="104" r="2.4" fill={GOLD} />
    </g>
  );
}

function Eye({ brow, browFill = INK }: { brow: string; browFill?: string }) {
  return (
    <>
      <path d={brow} fill={browFill} />
      <g className="op-eye">
        <path d="M84 136c8-10 20-9 27 1-8 6-19 6-27-1z" fill={WHITE} />
        <circle cx="99" cy="135.5" r="5.2" fill={INK} />
        <circle cx="100.8" cy="133.6" r="1.5" fill={WHITE} />
        <path d="M112 138c-7-11-20-13-30-3l-10-9c3 8 6 11 11 12 8-7 20-8 29 0z" fill={INK} />
      </g>
    </>
  );
}

const FACE = 'M76 112c0-34 88-34 88 0 2 26-1 48-14 63-9 11-19 17-30 17s-21-6-30-17c-13-15-16-37-14-63z';

function Face({ look }: { look: Look }) {
  const { role, paint, color } = look;
  if (role === 'dan')
    return (
      <>
        <path d={FACE} fill="#fff1ea" />
        {flip(
          <>
            <path d="M78 116c12-10 32-8 38 6 4 14-2 30-14 36-14 2-26-14-24-42z" fill="#ef7f9b" opacity=".62" />
            <Eye brow="M80 119c10-9 22-10 32-5-10-1-21 1-31 8z" />
          </>,
        )}
        <Motif paint={paint} fill={RED} />
        <path d="M120 146l-3 13h6z" fill="#f3c9bd" />
        <path d="M111 172c4-5 7-4 9-2 2-2 5-3 9 2-4 8-14 8-18 0z" fill={RED} />
        {/* lacquered side curls */}
        {flip(<path d="M75 104c-4 22-3 48 10 68 4-10 2-19-1-25 5-9 2-16-2-20 5-9 1-17-7-23z" fill={INK} />)}
      </>
    );
  if (role === 'tinh') {
    const line = isDark(color) ? WHITE : INK;
    return (
      <>
        <path d={FACE} fill={color} />
        {flip(
          <>
            <path d="M72 122c6-14 34-16 43 4 3 12-3 22-16 23-16 1-28-10-27-27z" fill={isDark(color) ? WHITE : '#fff6e6'} />
            <Eye brow="M70 116c10-22 34-22 46-3 1 5-2 8-5 6-10-12-26-13-36 2-4 2-7-1-5-5z" browFill={INK} />
            <path d="M92 158c-8 0-12 6-9 13 6-6 12-7 20-5-2-5-6-8-11-8z" fill={line} opacity=".9" />
          </>,
        )}
        <Motif paint={paint} fill={isDark(color) ? '#ffe08a' : WHITE} />
        <path d="M120 128c-4 12-7 20-12 26 3 5 21 5 24 0-5-6-8-14-12-26z" fill={line} opacity=".85" />
        {/* stage beard hangs over the mouth */}
        <path d="M88 166c16-8 48-8 64 0 5 22 2 44-6 62-5-9-7-9-10 4-4-10-7-10-10 5-3-13-9-13-12 0-3-15-6-15-10-5-3-13-5-13-10-4-8-18-11-40-6-62z" fill={INK} />
        <path d="M110 169c6 3 14 3 20 0-4 6-16 6-20 0z" fill={RED} />
      </>
    );
  }
  if (role === 'suu')
    return (
      <>
        <path d={FACE} fill={SKIN} />
        <path d="M88 124c12-9 20-4 32-4s20-5 32 4c3 14-4 25-14 27-5 11-31 11-36 0-10-2-17-13-14-27z" fill={WHITE} />
        {flip(
          <>
            <Eye brow="M88 114c4-7 12-9 17-4-1 4-5 3-8 4-4 1-6 3-9 0z" />
            <circle cx="88" cy="160" r="8" fill="#ee7a63" opacity=".5" />
          </>,
        )}
        <Motif paint={paint} fill={color} />
        <circle cx="120" cy="150" r="7" fill="#f0917a" />
        <path d="M118 160c-8-3-16 0-20 6 8-1 14 0 20-1 6 1 12 0 20 1-4-6-12-9-20-6z" fill={INK} />
        <path d="M106 170c8 8 20 8 28 0-3 12-25 12-28 0z" fill={RED} />
      </>
    );
  if (role === 'hau')
    return (
      <>
        {flip(<path d="M80 124c-14-6-22 4-19 16 3 10 14 13 21 6z" fill="#e8a63a" stroke={INK} strokeWidth="2" />)}
        <path d={FACE} fill="#f2b84b" />
        <path d="M120 116c-10-14-36-10-34 14 2 14 13 18 18 28 4 10 28 10 32 0 5-10 16-14 18-28 2-24-24-28-34-14z" fill={RED} />
        {flip(
          <>
            <path d="M84 132c4-10 24-10 28 3-4 10-22 11-28-3z" fill={GOLD} />
            <Eye brow="M82 119c8-10 22-10 30 2-10-4-20-4-30 0z" />
          </>,
        )}
        <Motif paint={1} fill={GOLD} />
        <path d="M116 148c0 5 8 5 8 0l-2 9h-4z" fill={INK} />
        <path d="M102 170c10 9 26 9 36 0-2 14-34 14-36 0z" fill={WHITE} stroke={INK} strokeWidth="2.5" />
      </>
    );
  return (
    <>
      <path d={FACE} fill={SKIN} />
      {flip(
        <>
          <path d="M79 120c10-14 34-10 38 6 0 12-6 22-16 27-12-2-23-14-22-33z" fill="#ea6a50" opacity=".5" />
          <Eye brow="M72 112c14-9 30-8 43 6-14-7-28-7-41 1z" />
        </>,
      )}
      <path d="M120 88l-5 26c3 4 7 4 10 0z" fill={RED} opacity=".85" />
      <Motif paint={paint} fill={paint === 0 ? 'none' : RED} />
      <path d="M120 142l-5 15c3 3 7 3 10 0z" fill="#efb99b" />
      <path d="M108 172c6-3 18-3 24 0-5 6-19 6-24 0z" fill="#b8352f" />
    </>
  );
}

const Pom = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={fill} />
    <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.38} fill="#fff" opacity=".45" />
  </g>
);

function Headdress({ look, trim }: { look: Look; trim: string }) {
  const { role, color } = look;
  if (role === 'dan')
    return (
      <>
        <path d="M70 114c-8-50 26-76 50-76s58 26 50 76c-10-16-28-24-50-24s-40 8-50 24z" fill={INK} />
        <path d="M74 98c2-34 24-52 46-52s44 18 46 52c-12-12-28-17-46-17s-34 5-46 17z" fill={color} />
        {[-60, -36, -12, 12, 36, 60].map((a) => (
          <g key={a} transform={`rotate(${a} 120 104)`}>
            <circle cx="120" cy="38" r="8" fill="#7fd6d2" stroke={INK} strokeWidth="2" />
            <circle cx="120" cy="38" r="3" fill={WHITE} />
          </g>
        ))}
        {[-48, -24, 0, 24, 48].map((a) => (
          <circle key={a} cx="120" cy="60" r="4.5" fill={WHITE} transform={`rotate(${a} 120 108)`} />
        ))}
        <path d="M120 44c9 9 10 20 0 30-10-10-9-21 0-30z" fill={trim} stroke={INK} strokeWidth="2" />
        <circle cx="120" cy="60" r="4.5" fill={RED} />
        {flip(
          <g className="op-tassel">
            <path d="M66 108v42" stroke={trim} strokeWidth="2.5" />
            <path d="M61 150h10l3 28H58z" fill={RED} />
            <circle cx="66" cy="108" r="6" fill="#f7a8bf" stroke={INK} strokeWidth="2" />
            <circle cx="66" cy="130" r="3.5" fill={WHITE} />
          </g>,
        )}
      </>
    );
  if (role === 'suu')
    return (
      <>
        {flip(
          <g className="op-tassel">
            <path d="M76 86C60 84 52 80 46 74" stroke={INK} strokeWidth="4" fill="none" />
            <circle cx="40" cy="70" r="13" fill={color} stroke={INK} strokeWidth="3" />
            <circle cx="40" cy="70" r="5" fill={trim} />
          </g>,
        )}
        <path d="M72 108c-3-22 6-34 22-38 2-20 50-20 52 0 16 4 25 16 22 38-24-10-72-10-96 0z" fill={INK} />
        <path d="M75 106c14-9 76-9 90 0l1-12c-20-9-72-9-92 0z" fill={color} />
        <rect x="112" y="72" width="16" height="16" rx="3" fill={trim} />
        <Pom x={120} y={54} r={8} fill={RED} />
      </>
    );
  const row = role === 'hau' ? [RED, GOLD, RED, GOLD, RED] : [color, GOLD, color, GOLD, color];
  return (
    <>
      <path d="M70 112c-10-42 18-70 50-70s60 28 50 70c-20-17-80-17-100 0z" fill={role === 'hau' ? GOLD : trim} stroke={INK} strokeWidth="3" />
      <path d="M78 98c0-28 20-46 42-46s42 18 42 46c-18-10-66-10-84 0z" fill={role === 'tinh' && !isDark(color) ? INK : '#17616a'} />
      <path d="M120 50c8 10 14 18 14 28 0 8-6 13-14 13s-14-5-14-13c0-10 6-18 14-28z" fill={trim} stroke={INK} strokeWidth="2.5" />
      <circle cx="120" cy="76" r="6.5" fill={RED} />
      {[-52, -27, 0, 27, 52].map((a, i) => {
        const t = ((a - 90) * Math.PI) / 180;
        return <Pom key={a} x={120 + Math.cos(t) * 62} y={104 + Math.sin(t) * 68} r={i === 2 ? 12 : 9.5} fill={row[i] === '#2f3e46' ? RED : row[i]} />;
      })}
      {flip(
        <g className="op-tassel">
          <circle cx="68" cy="112" r="7.5" fill={trim} stroke={INK} strokeWidth="2.5" />
          <path d="M63 119h10l4 48H59z" fill={role === 'hau' ? RED : isDark(color) || color === '#f4f1ea' ? RED : color} />
          <path d="M66 122v42M70 122v42" stroke="#0002" strokeWidth="1.5" />
        </g>,
      )}
    </>
  );
}

export default function Character({ look, level = 1, className, title }: { look: Look; level?: number; className?: string; title?: string }) {
  const trim = level >= 31 ? GOLD : '#f6d58a';
  const robe = look.color === '#f4f1ea' ? '#7b2d3a' : look.color;
  return (
    <svg viewBox="0 -8 240 268" className={`op ${className ?? ''}`} role="img" aria-label={title ?? 'Nhân vật kinh kịch'}>
      <g className="op-sway">
        {level >= 11 &&
          flip(
            <>
              {[-62, -36].map((a, i) => (
                <g key={a} transform={`rotate(${a} 106 196)`}>
                  <path d="M106 200V62" stroke={INK} strokeWidth="3.5" />
                  <path d="M106 64c22 10 34 30 40 56l-40 22z" fill={i ? '#0f8f8c' : robe} stroke={INK} strokeWidth="2.5" />
                  <path d="M112 82c10 8 18 18 22 32l-22 12z" fill="none" stroke={trim} strokeWidth="3" />
                </g>
              ))}
            </>,
          )}
        {level >= 21 &&
          flip(
            <g className="op-plume">
              <path d="M96 62C84 18 46-6 10 14c-10 8-6 20 4 18" fill="none" stroke="#8a4b20" strokeWidth="7" strokeLinecap="round" />
              <path d="M96 62C84 18 46-6 10 14c-10 8-6 20 4 18" fill="none" stroke={GOLD} strokeWidth="3.5" strokeDasharray="7 6" />
            </g>,
          )}
        {/* robe */}
        <path d="M18 262c4-44 34-66 72-72h60c38 6 68 28 72 72z" fill={robe} stroke={INK} strokeWidth="3" />
        <path d="M100 182h40v24l-20 14-20-14z" fill={look.role === 'dan' ? '#fff1ea' : SKIN} />
        {/* cloud collar */}
        <path d="M64 200c10-6 22-9 34-10l22 28 22-28c12 1 24 4 34 10 6 14-2 22-12 22 0 12-14 16-22 10-4 12-18 14-22 4-4 10-18 8-22-4-8 6-22 2-22-10-10 0-18-8-12-22z" fill={WHITE} stroke={INK} strokeWidth="2.5" />
        <path d="M74 204c8-4 16-6 23-7l23 30 23-30c7 1 15 3 23 7 2 8-4 11-12 10-1 11-12 12-19 6-4 11-12 11-15 2-3 9-11 9-15-2-7 6-18 5-19-6-8 1-14-2-12-10z" fill={look.color === '#0f8f8c' ? '#f2b01e' : '#0f8f8c'} />
        <circle cx="120" cy="232" r="7" fill={trim} stroke={INK} strokeWidth="2.5" />
        <Face look={look} />
        <g transform={`translate(0 ${look.role === 'dan' ? -4 : look.role === 'suu' ? -8 : -15})`}>
          <Headdress look={look} trim={trim} />
        </g>
      </g>
    </svg>
  );
}
