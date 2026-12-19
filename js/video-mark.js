/* Marchio «Equistasi Academy» piccolo, in basso a destra, per tutta la durata di tutti i video (app e Academy).
   Sta sopra la riga dei sottotitoli (in basso al centro) per non coprire i testi.
   È un livello sopra il lettore: resta anche a schermo intero dove il browser lo permette (pulsante ⛶ del riquadro).
   Sul sito non si può impedire la registrazione dello schermo (servirebbe un servizio DRM); nelle app sì: vedi ScreenGuard più sotto. */
(function () {
  var me = document.currentScript, LOGO = new URL('../img/logo.png', me.src).href;
  var css = '.vwm-wrap{position:relative;display:block}' +
    '.vwm{position:absolute;right:2.2%;bottom:17%;z-index:3;display:flex;align-items:center;gap:4px;pointer-events:none;opacity:.85;user-select:none;-webkit-user-select:none}' +
    '.vwm img{height:clamp(11px,2.6vw,15px);width:auto;background:#fff;border-radius:4px;padding:1px 4px;position:static!important;inset:auto!important}' +
    '.vwm span{font:700 clamp(7px,1.7vw,9px)/1 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;background:#FFD400;color:#29235C;border-radius:99px;padding:2px 6px}' +
    '.vwm-note{margin:8px 2px 0;font:400 12px/1.4 system-ui,sans-serif;color:#6b6f85;text-align:center}' +
    '.vwm-fs{position:absolute;right:10px;top:10px;z-index:3;width:36px;height:36px;border:0;border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font-size:18px;line-height:1;cursor:pointer}' +
    ':fullscreen.vwm-host{width:100vw!important;height:100vh!important;aspect-ratio:auto!important;border-radius:0!important;background:#000;margin:0!important}' +
    ':fullscreen.vwm-host video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:contain;border-radius:0!important;margin:0!important}' +
    '.vwm-cap video[data-vwm]{visibility:hidden}.vwm-cap .vwm-host{background:#000}' +
    '.vwm-cap .vwm-host::after{content:attr(data-capmsg);position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:#fff;font:600 15px/1.4 system-ui,sans-serif}' +
    ':fullscreen.vwm-host .vwm img{height:20px}:fullscreen.vwm-host .vwm span{font-size:10px}';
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
    var note = document.createElement('p'); note.className = 'vwm-note';
    note.textContent = EN() ? '© Equistasi S.r.l. Videos, protocols and materials are the property of Equistasi and may not be reproduced or copied without permission.' : '© Equistasi S.r.l. Video, protocolli e materiali sono di proprietà di Equistasi e non possono essere riprodotti o copiati senza autorizzazione.';
    host.parentNode.insertBefore(note, host.nextSibling);
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.addEventListener('play', function () { if (captured) stop(v); });
    host.setAttribute('data-capmsg', EN() ? 'Screen recording is on: the video is paused.' : 'Registrazione dello schermo attiva: il video è in pausa.');
    // schermo intero del riquadro (video + marchio). Su iPhone il browser non lo permette: resta lo schermo intero del telefono
    if (document.fullscreenEnabled && host.requestFullscreen) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'vwm-fs'; b.textContent = '⛶';
      b.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Full screen' : 'Schermo intero');
      b.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else host.requestFullscreen().catch(function () {}); });
      host.appendChild(b);
    } else v.setAttribute('controlslist', 'nodownload noremoteplayback');
  }
  /* App per telefono: componente nativo ScreenGuard.
     Android: finché c'è un video aperto, foto e registrazione dello schermo escono nere.
     iPhone: se parte una registrazione (o la duplicazione dello schermo) il video si ferma e viene nascosto. */
  var EN = function () { return (window.LANG || document.documentElement.lang) === 'en'; };
  function guard() { var C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.ScreenGuard; }
  var captured = false, secured = null, tick = 0, hooked = false;
  function stop(v) { try { v.pause(); if (v.webkitDisplayingFullscreen && v.webkitExitFullscreen) v.webkitExitFullscreen(); } catch (e) { /* niente */ } }
  function setCaptured(on) {
    captured = !!on; document.documentElement.classList.toggle('vwm-cap', captured);
    if (captured) document.querySelectorAll('video[data-vwm]').forEach(stop);
  }
  function sync() {
    var G = guard(); if (!G) return;
    if (!hooked) {
      hooked = true;
      try { G.addListener('capture', function (e) { setCaptured(e && e.captured); }); G.status().then(function (r) { setCaptured(r && r.captured); }).catch(function () {}); } catch (e) { /* niente */ }
    }
    var on = !!document.querySelector('video[data-vwm]');
    if (on !== secured) { secured = on; try { G.secure({ on: on }).catch(function () {}); } catch (e) { /* niente */ } }
  }
  function later() { clearTimeout(tick); tick = setTimeout(sync, 250); }
  function scan(root) { if (root.querySelectorAll) root.querySelectorAll('video').forEach(mark); if (root.tagName === 'VIDEO') mark(root); }
  new MutationObserver(function (ms) { ms.forEach(function (x) { x.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); }); }); later(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(document); }); else scan(document);
  later();
})();
