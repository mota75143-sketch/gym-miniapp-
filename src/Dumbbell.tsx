export function Dumbbell() {
  function plate(x: number, r: number, w: number, accent = false) {
    const a = r * 0.46;
    return (
      <g key={x} transform={"translate(" + x + " 0)"}>
        <ellipse rx={a} ry={r} fill="#111214" stroke="#545559" />
        <path
          d={`M0 ${-r}h${-w}v${2 * r}h${w}A${a} ${r} 0 0 0 0 ${-r}`}
          fill={accent ? "url(#lime)" : "url(#metal)"}
        />
        <ellipse
          cx={-w}
          rx={a}
          ry={r}
          fill="url(#face)"
          stroke={accent ? "#c8ff00" : "#77787b"}
          strokeWidth=".8"
        />
        <ellipse
          cx={-w}
          rx={a - 2}
          ry={r - 3}
          fill="none"
          stroke="#070708"
          strokeWidth="2"
        />
      </g>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 240 180" className="bell">
      <defs>
        {Object.entries({
          metal: [
            "#252527",
            "#88898c",
            "#393a3d",
            "#1c1c20",
            "#070709",
            "#19191d",
            "#070709",
          ],
          lime: ["#749600", "#e4ff77", "#c8ff00", "#81a400", "#455500"],
          chrome: ["#222", "#fff", "#696969", "#292929", "#aaa", "#111"],
          face: ["#56575a", "#191a1d", "#09090a"],
        }).map(([id, colors]) => (
          <linearGradient key={id} id={id} x2={id === "face" ? 1 : 0} y2="1">
            {colors.map((c, i) => (
              <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <pattern id="grip" width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 0L3 3M3 0L0 3" stroke="black" strokeWidth=".6" />
        </pattern>
      </defs>
      <g transform="translate(120 90) rotate(-30)">
        {plate(110, 27, 10)}
        {plate(99, 43, 14)}
        {plate(85, 44, 5, true)}
        {plate(80, 45, 16)}
        {plate(62, 41, 12)}
        {plate(50, 19, 7)}
        <rect x="-55" y="-10" width="100" height="20" fill="url(#chrome)" />
        <rect x="-44" y="-10" width="80" height="20" fill="url(#grip)" />
        {plate(-41, 45, 15)}
        {plate(-58, 48, 16)}
        {plate(-74, 47, 6, true)}
        {plate(-80, 46, 15)}
        <g transform="translate(-96 0) scale(.48 1)">
          <circle r="36" fill="url(#face)" stroke="#4b4b4d" />
          <text
            textAnchor="middle"
            y="5"
            fill="#c8ff00"
            fontWeight="900"
            fontSize="26"
          >
            20
          </text>
          <text
            y="20"
            fontSize="11"
            fill="#aaa"
            textAnchor="middle"
            fontWeight="800"
          >
            KG
          </text>
        </g>
      </g>
    </svg>
  );
}
