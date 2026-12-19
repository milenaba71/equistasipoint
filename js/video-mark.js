/* Marchio «Equistasi Academy» in basso a destra su tutti i video (app e Academy).
   È un livello sopra il lettore: resta anche a schermo intero dove il browser lo permette (pulsante ⛶ del riquadro).
   Non impedisce la registrazione dello schermo: su un sito non si può senza un servizio DRM. */
(function () {
  var me = document.currentScript, LOGO = new URL('../img/logo.png', me.src).href;
  var css = '.vwm-wrap{position:relative;display:block}' +
    '.vwm{position:absolute;right:10px;bottom:52px;z-index:3;display:flex;align-items:center;gap:6px;pointer-events:none;opacity:.9;user-select:none;-webkit-user-select:none}' +
    '.vwm img{height:18px;width:auto;background:#fff;border-radius:6px;padding:2px 5px;position:static!important;inset:auto!important}' +
    '.vwm span{font:700 9.5px/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;background:#FFD400;color:#29235C;border-radius:99px;padding:3px 7px}' +
    '.vwm-fs{position:absolute;right:10px;top:10px;z-index:3;width:36px;height:36px;border:0;border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font-size:18px;line-height:1;cursor:pointer}' +
    ':fullscreen.vwm-host{width:100vw!important;height:100vh!important;aspect-ratio:auto!important;border-radius:0!important;background:#000;margin:0!important}' +
    ':fullscreen.vwm-host video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:contain;border-radius:0!important;margin:0!important}' +
    ':fullscreen.vwm-host .vwm{right:18px;bottom:76px}:fullscreen.vwm-host .vwm img{height:26px}:fullscreen.vwm-host .vwm span{font-size:12px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function mark(v) {
    if (v.dataset.vwm || !v.controls) return;   // solo i lettori veri: non la fotocamera, l'analisi del cammino o le anteprime
    v.dataset.vwm = '1';
    var host = v.closest('.player');
    if (!host) { host = document.createElement('div'); host.className = 'vwm-wrap'; v.parentNode.insertBefore(host, v); host.appendChild(v); }
    host.classList.add('vwm-host');
    var m = document.createElement('div'); m.className = 'vwm'; m.setAttribute('aria-hidden', 'true');
    var i = document.createElement('img'); i.src = LOGO; i.alt = ''; var s = document.createElement('span'); s.textContent = 'Academy'; m.append(i, s); host.appendChild(m);
    v.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback'); v.disablePictureInPicture = true;
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // schermo intero del riquadro (video + marchio). Su iPhone il browser non lo permette: resta lo schermo intero del telefono
    if (document.fullscreenEnabled && host.requestFullscreen) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'vwm-fs'; b.textContent = '⛶';
      b.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Full screen' : 'Schermo intero');
      b.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else host.requestFullscreen().catch(function () {}); });
      host.appendChild(b);
    } else v.setAttribute('controlslist', 'nodownload noremoteplayback');
  }
  function scan(root) { if (root.querySelectorAll) root.querySelectorAll('video').forEach(mark); if (root.tagName === 'VIDEO') mark(root); }
  new MutationObserver(function (ms) { ms.forEach(function (x) { x.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); }); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(document); }); else scan(document);
})();
