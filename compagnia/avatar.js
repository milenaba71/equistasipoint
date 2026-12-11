"use strict";
/* Avatar illustrati di Anima (SVG disegnati qui, nessuna immagine esterna).
   window.avatarSVG("f" | "m") → stringa SVG. Classi animate da style.css:
   .eyes (battito di ciglia), .mouth-talk (bocca che parla quando l'avatar ha la classe .talking), .breath (respiro). */
(function () {
  const F = {
    bg1: "#f7c6cf", bg2: "#b05a7a", skin: "#f3cfb6", skin2: "#e4b298", hair: "#5a2a22", hair2: "#7a3a2c",
    cloth: "#8e2f55", lip: "#c4566e", iris: "#4a2e22",
  };
  const M = {
    bg1: "#bcd6ea", bg2: "#2f4a6e", skin: "#e8bf9f", skin2: "#d6a585", hair: "#2b211d", hair2: "#3d2f28",
    cloth: "#24344f", lip: "#b06a5e", iris: "#3a2a20",
  };

  function svg(g) {
    const c = g === "m" ? M : F;
    const id = "a" + g + Math.random().toString(36).slice(2, 7);
    const female = g !== "m";
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${female ? "Avatar donna" : "Avatar uomo"}">
  <defs>
    <radialGradient id="${id}bg" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></radialGradient>
    <linearGradient id="${id}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.skin}"/><stop offset="1" stop-color="${c.skin2}"/></linearGradient>
    <linearGradient id="${id}hr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.hair2}"/><stop offset="1" stop-color="${c.hair}"/></linearGradient>
    <clipPath id="${id}cl"><circle cx="100" cy="100" r="100"/></clipPath>
  </defs>
  <g clip-path="url(#${id}cl)">
    <rect width="200" height="200" fill="url(#${id}bg)"/>
    <circle cx="40" cy="38" r="3" fill="#fff" opacity=".5"/><circle cx="165" cy="52" r="2" fill="#fff" opacity=".45"/><circle cx="150" cy="24" r="1.6" fill="#fff" opacity=".5"/>
    <g class="breath">
      ${female ? `<path d="M52 92 C46 40 82 22 104 24 C140 26 160 56 150 104 C156 140 164 170 150 196 L52 196 C38 168 46 140 52 92Z" fill="url(#${id}hr)"/>` : ""}
      <path d="M30 200 C34 160 62 146 100 146 C138 146 166 160 170 200Z" fill="${c.cloth}"/>
      ${female
        ? `<path d="M78 150 C88 166 112 166 122 150" fill="none" stroke="${c.skin2}" stroke-width="3" opacity=".6"/><circle cx="100" cy="168" r="3" fill="#f4e3b5"/><path d="M80 150 Q100 172 120 150" fill="none" stroke="#f4e3b5" stroke-width="1.3"/>`
        : `<path d="M82 146 L100 170 L118 146" fill="#e9eef5"/><path d="M100 170 L95 200 L105 200Z" fill="#7a2e3a"/>`}
      <rect x="88" y="124" width="24" height="28" rx="10" fill="${c.skin2}"/>
      <ellipse cx="61" cy="96" rx="7" ry="10" fill="${c.skin2}"/><ellipse cx="139" cy="96" rx="7" ry="10" fill="${c.skin2}"/>
      ${female ? `<circle cx="61" cy="109" r="2.6" fill="#f4e3b5"/><circle cx="139" cy="109" r="2.6" fill="#f4e3b5"/>` : ""}
      <ellipse cx="100" cy="92" rx="39" ry="46" fill="url(#${id}sk)"/>
      ${female
        ? `<path d="M60 86 C58 52 84 38 104 40 C128 42 146 58 141 90 C132 70 116 60 98 58 C86 66 72 72 60 86Z" fill="url(#${id}hr)"/>
           <path d="M98 58 C92 70 84 78 74 84" fill="none" stroke="${c.hair2}" stroke-width="2" opacity=".6"/>`
        : `<path d="M60 84 C56 50 82 38 102 40 C126 40 146 54 140 84 C136 70 128 62 116 60 C104 64 86 62 74 58 C66 64 62 72 60 84Z" fill="url(#${id}hr)"/>
           <path d="M72 120 C80 134 120 134 128 120 C126 132 114 140 100 140 C86 140 74 132 72 120Z" fill="${c.hair}" opacity=".18"/>`}
      <g class="brows" fill="none" stroke="${c.hair}" stroke-linecap="round" stroke-width="${female ? 2.4 : 3.4}">
        <path d="M72 76 Q81 ${female ? 70 : 72} 90 75"/><path d="M110 75 Q119 ${female ? 70 : 72} 128 76"/>
      </g>
      <g class="eyes">
        <ellipse cx="81" cy="89" rx="6" ry="${female ? 6.5 : 5.5}" fill="#fff"/><ellipse cx="119" cy="89" rx="6" ry="${female ? 6.5 : 5.5}" fill="#fff"/>
        <circle cx="81" cy="90" r="4.2" fill="${c.iris}"/><circle cx="119" cy="90" r="4.2" fill="${c.iris}"/>
        <circle cx="82.6" cy="88.3" r="1.4" fill="#fff"/><circle cx="120.6" cy="88.3" r="1.4" fill="#fff"/>
        ${female ? `<path d="M73 85 Q81 80 89 85 M111 85 Q119 80 127 85" fill="none" stroke="${c.hair}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M73 85 l-3 -2 M127 85 l3 -2" stroke="${c.hair}" stroke-width="1.6" stroke-linecap="round"/>` : ""}
      </g>
      <path d="M100 94 Q97 106 100 109 Q103 110 105 108" fill="none" stroke="${c.skin2}" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="72" cy="106" rx="8" ry="4.5" fill="#e88a95" opacity="${female ? .35 : .18}"/><ellipse cx="128" cy="106" rx="8" ry="4.5" fill="#e88a95" opacity="${female ? .35 : .18}"/>
      <g class="mouth">
        <path class="mouth-smile" d="M88 118 Q100 ${female ? 127 : 125} 112 118" fill="none" stroke="${c.lip}" stroke-width="${female ? 3.4 : 2.6}" stroke-linecap="round"/>
        <ellipse class="mouth-talk" cx="100" cy="121" rx="7" ry="4" fill="#7a2f3a"/>
      </g>
    </g>
  </g>
</svg>`;
  }
  window.avatarSVG = svg;
  // riempie tutti gli elementi .av[data-g]
  window.paintAvatars = function (root) {
    (root || document).querySelectorAll(".av[data-g]").forEach((n) => { if (n.dataset.done !== n.dataset.g) { n.innerHTML = svg(n.dataset.g); n.dataset.done = n.dataset.g; } });
  };
})();
