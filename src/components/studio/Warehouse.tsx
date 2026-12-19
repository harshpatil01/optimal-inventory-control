// Original vector artwork. Each repeated carton, window and wall rib is drawn locally.
export function Warehouse() {
  return (
    <svg viewBox="0 -16 500 282" aria-hidden="true" className="warehouse">
      <defs>
        <pattern id="grid" width="72" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 16 36 0 72 16 36 32Z" stroke="#abd3bd" strokeWidth=".8" fill="none" />
        </pattern>
        <g id="carton">
          <path fill="#cb7837" d="M0 0v22l23 10V10Z" />
          <path fill="#ec9a48" d="M23 10v22l23-10V0Z" />
          <path d="M0 0l23-10L46 0 23 10Z" fill="#ffca78" />
          <path d="M10-4l23 10v7l4-2V4L14-6Z" fill="#fff1ba" />
          <path d="M4 10v7l9 4v-7Z" fill="#fff6dc" />
        </g>
        <g id="dock">
          <path d="M0 0v55l48-21v-55Z" fill="#133d39" />
          <path d="M5 2v38l39-17v-38Z" fill="#79afa1" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d="M5 0l39-17"
              stroke="#427d72"
              transform={"translate(0 " + (6 + i * 7) + ")"}
            />
          ))}
          <path d="M-3-7v9l54-24v-9Z" fill="#ffb751" />
        </g>
        <g id="pine">
          <path d="M0 0v-24" stroke="#30584b" strokeWidth="4" />
          <path d="M0-65l-17 48 17 7 17-7Z" fill="#45927a" />
          <path d="M0-65v55l17-7Z" fill="#1c6455" />
        </g>
      </defs>
      <path fill="url(#grid)" d="M0 0h500v260H0Z" opacity=".55" />
      <path fill="#b0d8c3" d="M24 162 290 44 496 136 229 254Z" />
      <path
        d="M252 237 464 143M230 227 440 134"
        stroke="#f6fff4"
        strokeWidth="2"
        strokeDasharray="13 6"
      />
      <use href="#pine" x="462" y="126" />
      <use href="#pine" transform="translate(480 135) scale(.72)" />
      <use href="#pine" x="119" y="144" />
      <use href="#pine" transform="translate(94 147) scale(.74)" />
      <path fill="#276956" d="M143 55v89l153 68v-89Z" />
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d="M0 0v86"
          stroke="#205d50"
          strokeWidth="2"
          transform={"translate(" + (148 + i * 8) + " " + (60 + i * 3.55) + ")"}
        />
      ))}
      <path d="M296 123v89l146-65V58l-73-5Z" fill="#519982" />
      <path d="m143 55 146-65 153 68-146 65Z" fill="#fffcdf" transform="translate(0 0)" />
      <path d="m166 55 123-55 130 58-123 55Z" fill="#d2e8d4" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d="M0 0l123-55"
          stroke="white"
          strokeWidth="3"
          transform={"translate(" + (169 + i * 11) + " " + (56 + i * 4.9) + ")"}
        />
      ))}
      <path d="M140 53v9l156 69 149-66v-9l-149 66Z" fill="#f8f6df" />
      <path d="M143 71v5l153 68 146-65v-5l-146 65Z" fill="#ffa74a" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={"translate(" + (156 + i * 33) + " " + (88 + i * 14.67) + ")"}>
          <path fill="#113e39" d="M0 0v21l26 12V12Z" />
          <path fill="#a2dacc" d="M3 5v8l20 9v-8Z" />
        </g>
      ))}
      <use href="#dock" x="315" y="149" />
      <use href="#dock" x="379" y="121" />
      <use href="#carton" x="368" y="171" />
      <use href="#carton" x="344" y="183" />
      <use href="#carton" x="368" y="147" />
      <use href="#carton" x="199" y="205" />
      <use href="#carton" x="224" y="194" />
      <use href="#carton" x="224" y="171" />
      <g transform="translate(49 156)">
        <path d="M0 9 42-10l77 34-43 20Z" fill="#80b69f" />
        <path d="M12-33v39l54 24V-9Z" fill="#e69128" />
        <path d="M66-9v39l31-14v-39Z" fill="#ffba40" />
        <path d="M12-33 42-47 97-23 66-9Z" fill="#ffda74" />
        <path d="M35-20v-30l30 13v30Z" fill="#16463d" />
        <path d="M40-43v20l20 9v-20Z" fill="#a0d4c1" />
        <path d="M35-50 64-63l31 14-30 12Z" fill="#ffcd5a" />
        <path d="M65-37 95-49v30L65-7Z" fill="#34796b" />
        <path d="M72 28v-75M96 16v-74M72 28l30 13M96 16l30 13" strokeWidth="5" stroke="#123f37" />
        {[25, 57].map((x) => (
          <g key={x} transform={"translate(" + x + " " + (x * 0.44 - 2) + ") rotate(-18)"}>
            <ellipse rx="9" ry="12" fill="#153d37" />
            <ellipse rx="4" ry="6" fill="#dce8da" />
          </g>
        ))}
        <use href="#carton" x="75" y="4" />
      </g>
    </svg>
  );
}
