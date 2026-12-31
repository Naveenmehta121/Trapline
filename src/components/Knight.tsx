export type Mood = 'idle' | 'happy' | 'oops' | 'think';
/** The teacher: a chess knight in the colours of the logo. The moods and movements are in coach.css. */
export const Knight = ({ mood, talking }: { mood: Mood; talking: boolean }) => (
  <svg className={`knight ${mood}${talking ? ' talking' : ''}`} viewBox="0 0 200 226" aria-hidden>
    <ellipse className="kn-shadow" cx="98" cy="217" rx="62" ry="6" />
    <g className="kn-all">
      <g className="kn-edge">
        <path d="M44 198q0-9 8-13l10-6h74l10 6q8 4 8 13v8q0 7-7 7H51q-7 0-7-7z" />
        <rect x="56" y="165" width="86" height="15" rx="7.500" />
      </g>
      <path fill="#1c2235" d="M44 198q0-9 8-13l10-6h74l10 6q8 4 8 13v8q0 7-7 7H51q-7 0-7-7z" />
      <path fill="#343c56" d="M70 185h64l9 6q5 3 5 8H60q1-9 10-14z" />
      <g className="kn-body">
        <path className="kn-edge" d="M62 168C64 146 48 124 50 92 52 58 78 36 108 38c26 2 42 18 56 36 10 13 16 22 14 34-2 13-14 19-27 16-10-2-15-7-24-6-9 2-10 10-6 20 5 12 14 18 15 30z" />
        <path className="kn-jaw" d="M122 108c10 5 16 9 27 11 9 2 17-1 21-6-2 13-13 20-26 17-10-3-19-10-22-22z" />
        <g className="kn-mane">
          <path d="M69 47c5-6 12-10 19-12l5 15c-7 2-12 5-16 9z" /><path d="M44 78c3-12 11-22 21-29l9 13c-7 6-12 13-14 21z" />
          <path d="M39 114c-1-12 0-23 4-33l16 5c-2 9-3 18-1 27z" /><path d="M46 149c-4-10-6-20-7-31l19-1c1 9 4 18 7 26z" />
        </g>
        <path fill="#262d44" d="M62 168C64 146 52 124 54 92 56 60 80 40 108 41c25 2 40 17 54 35 10 13 14 21 12 31-2 11-12 16-23 13-10-2-16-7-26-5-12 2-14 13-9 25 5 12 14 17 15 28z" />
        <path fill="#1a2033" d="M62 168C64 146 52 124 54 92 56 62 78 42 102 41 82 52 74 74 77 100c3 26 16 44 17 68z" />
        <path fill="#3b4462" d="M108 132c4 14 15 22 18 36h-14c0-14-6-22-4-36z" />
        <g className="kn-head">
          <path fill="#3b4462" d="M141 75c12 6 24 17 30 28 2 5-1 11-7 13-9 2-17-3-21-12-3-9-5-18-2-29z" />
          <path className="kn-smile" d="M133 111c10 5 21 9 34 3" />
          <ellipse cx="163" cy="97" rx="3.200" ry="4.500" fill="#141929" transform="rotate(-28 163 97)" />
          <path className="kn-ear" fill="#262d44" stroke="#3b4462" strokeWidth="3" strokeLinejoin="round" d="M70 58c-7-12-8-24-4-35 12 4 20 13 23 26z" />
          <g className="kn-eye"><ellipse cx="121" cy="76" rx="15" ry="17" fill="#fff" /><g className="kn-pupil"><circle cx="125" cy="78" r="8.500" fill="#141929" /><circle cx="128.500" cy="74" r="3" fill="#fff" /></g></g>
          <path className="kn-joy" d="M107 80c4-13 23-13 28 0" />
          <path className="kn-brow" d="M106 55c7-6 17-7 25-2" />
          <ellipse className="kn-cheek" cx="118" cy="101" rx="9" ry="5.500" />
          <g className="kn-crown">
            <path className="kn-edge" d="M83 39 74 8l15 11 13-19 13 18 16-9-6 31c-14-6-28-6-42-1z" />
            <path fill="#e4003a" d="M83 39 74 8l15 11 13-19 13 18 16-9-6 31c-14-6-28-6-42-1z" /><path fill="#ff4d6d" d="m102 0 13 18 16-9-6 31c-7-3-15-5-22-5z" />
            <path fill="#dfe3e8" d="M82 38c14-6 30-6 44 1l-1 8c-14-6-28-6-41-1z" /><path fill="#9aa1ad" d="M82 38c6-2 11-4 16-4l1 8c-5 0-10 2-15 4z" />
          </g>
        </g>
      </g>
      <path fill="#e4003a" d="M63.500 165h71a7.500 7.500 0 0 1 0 15h-71a7.500 7.500 0 0 1 0-15z" /><path fill="#ff4d6d" d="M92 165h42.500a7.500 7.500 0 0 1 7 10H86z" opacity=".55" />
    </g>
  </svg>
);
