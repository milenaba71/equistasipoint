/* Videochiamata Equistasi (pannello admin e ospiti): WebRTC tra browser (fino a 5-6 persone),
   segnalazione con Supabase Realtime (canale «riunione:<codice>»), condivisione schermo,
   chat, trascrizione con il riconoscimento vocale del browser (Chrome/Edge) e, per chi organizza,
   registrazione dal proprio computer in parti da 3 minuti caricate nel bucket privato «riunioni».
   Uso: EqRiunione.start({ el, sb, codice, nome, host, meetingId, uploadPart, onFine }) */
(function () {
  var ICE_BASE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var CSS = '.rr{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px}@media(max-width:900px){.rr{grid-template-columns:1fr}}' +
    '.rr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;background:#0f1230;border-radius:14px;padding:8px;min-height:300px}' +
    '.rr-t{position:relative;background:#1b1f4a;border-radius:10px;overflow:hidden;aspect-ratio:16/9}.rr-t video{width:100%;height:100%;object-fit:contain;background:#000}' +
    '.rr-n{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;padding:2px 8px;border-radius:99px}' +
    '.rr-bar{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.rr-bar button{border-radius:99px}.rr-bar .on{background:#c8372d;color:#fff;border-color:#c8372d}' +
    '.rr-side{display:flex;flex-direction:column;background:#fff;border:1px solid #e1e5ef;border-radius:14px;min-height:300px;max-height:70vh}' +
    '.rr-tabs{display:flex;border-bottom:1px solid #e1e5ef}.rr-tabs button{flex:1;border:0;border-radius:0;background:none;padding:10px;font-weight:600}.rr-tabs .sel{box-shadow:inset 0 -2px 0 #23266f}' +
    '.rr-log{flex:1;overflow:auto;padding:10px;font-size:14px}.rr-log p{margin:0 0 8px}.rr-log b{color:#23266f}.rr-log .t{color:#5d6480;font-size:11px}' +
    '.rr-in{display:flex;gap:6px;padding:8px;border-top:1px solid #e1e5ef}.rr-in input{flex:1}' +
    '.rr-note{font-size:13px;padding:8px 12px;border-radius:10px;background:#fff4e5;color:#8a4b00;margin-bottom:8px}';

  function start(o) {
    if (!document.getElementById('rr-css')) { var st = document.createElement('style'); st.id = 'rr-css'; st.textContent = CSS; document.head.appendChild(st); }
    var me = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    var turnOk = false, ICE = ICE_BASE, peers = {}, attesa = {}, local = null, cam = null, screen = null, micOn = true, camOn = true, chiuso = false;
    var el = o.el;
    el.innerHTML = '<div class="rr-note">🔴 Questa riunione viene <b>trascritta</b> per creare il verbale' + (o.host ? ' e la puoi <b>registrare</b> con il tasto ⏺' : '') + '. Tutti i partecipanti lo vedono.</div>' +
      '<div class="rr"><div><div class="rr-grid" id="rr-grid"></div>' +
      '<div class="rr-bar"><button type="button" id="rr-mic">🎙️ Microfono</button><button type="button" id="rr-cam">📷 Video</button>' +
      '<button type="button" id="rr-scr">🖥️ Condividi schermo</button>' +
      (o.host ? '<button type="button" id="rr-rec">⏺ Registra</button><button type="button" id="rr-link">🔗 Copia link per gli ospiti</button><button type="button" class="primary" id="rr-end">⏹ Termina e crea il verbale</button>'
              : '<button type="button" id="rr-exit">🚪 Esci</button>') +
      '</div><p class="muted" id="rr-msg" style="margin:0"></p></div>' +
      '<div class="rr-side"><div class="rr-tabs"><button type="button" class="sel" data-v="chat">💬 Chat</button><button type="button" data-v="tr">📝 Trascrizione</button></div>' +
      '<div class="rr-log" id="rr-chat"></div><div class="rr-log" id="rr-tr" hidden></div>' +
      '<form class="rr-in" id="rr-form"><input id="rr-txt" maxlength="1000" placeholder="Scrivi un messaggio…" autocomplete="off"><button class="primary">Invia</button></form></div></div>';
    var $ = function (id) { return el.querySelector('#' + id); };
    var msg = function (t) { $('rr-msg').textContent = t || ''; };
    el.querySelectorAll('.rr-tabs button').forEach(function (b) { b.onclick = function () {
      el.querySelectorAll('.rr-tabs button').forEach(function (x) { x.classList.toggle('sel', x === b); });
      $('rr-chat').hidden = b.dataset.v !== 'chat'; $('rr-tr').hidden = b.dataset.v !== 'tr'; }; });
    var ora = function () { return new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
    function riga(box, chi, testo) { var p = document.createElement('p'); p.innerHTML = '<span class="t">' + ora() + '</span> <b>' + esc(chi) + '</b> ' + esc(testo); box.appendChild(p); box.scrollTop = box.scrollHeight; }
    function salva(tipo, testo) { return o.sb.rpc('riunione_riga', { p_codice: o.codice, p_chi: o.nome, p_tipo: tipo, p_testo: testo }).then(function (r) { if (r.error) console.warn(r.error); }); }

    // ── riquadri video ──
    function tile(id, nome) {
      var t = $('rr-grid').querySelector('[data-p="' + id + '"]');
      if (!t) { t = document.createElement('div'); t.className = 'rr-t'; t.dataset.p = id; t.innerHTML = '<video autoplay playsinline></video><span class="rr-n"></span>'; $('rr-grid').appendChild(t); }
      t.querySelector('.rr-n').textContent = nome || '';
      return t;
    }

    // ── audio misto per la registrazione ──
    var actx = null, mix = null;
    function mixa(stream) {
      if (!actx || !stream || !stream.getAudioTracks().length) return;
      try { actx.createMediaStreamSource(stream).connect(mix); } catch (e) { }
    }

    // ── connessioni con gli altri ──
    var ch = o.sb.channel('riunione:' + o.codice, { config: { broadcast: { self: false }, presence: { key: me } } });
    function invia(to, data) { ch.send({ type: 'broadcast', event: 'sig', payload: { to: to, from: me, data: data } }); }
    function videoTrack() { return screen ? screen.getVideoTracks()[0] : (cam && cam.getVideoTracks()[0]) || null; }
    function nuovaPc(id, nome, iniziatore) {
      if (peers[id]) return peers[id];
      var pc = new RTCPeerConnection({ iceServers: ICE, iceTransportPolicy: 'all' });
      var p = peers[id] = { pc: pc, nome: nome, stream: new MediaStream() };
      pc.onicecandidate = function (e) { if (e.candidate) invia(id, { c: e.candidate }); };
      pc.ontrack = function (e) {
        p.stream.addTrack(e.track);
        var v = tile(id, p.nome).querySelector('video'); if (v.srcObject !== p.stream) v.srcObject = p.stream;
        if (e.track.kind === 'audio') mixa(new MediaStream([e.track]));
      };
      pc.onconnectionstatechange = function () {
        if (pc.connectionState === 'failed') {
          msg('⚠️ Connessione con ' + p.nome + ' non riuscita: riprovo…');
          // ritenta da capo (chi ha iniziato rifà l'offerta, con un nuovo giro di candidati)
          if (iniziatore && !p.ritentato) { p.ritentato = true; pc.restartIce && pc.restartIce(); pc.createOffer({ iceRestart: true }).then(function (d) { return pc.setLocalDescription(d); }).then(function () { invia(id, { sdp: pc.localDescription, nome: o.nome }); }); }
          else if (p.ritentato || !iniziatore) msg('⚠️ Connessione con ' + p.nome + ' non riuscita (rete o firewall).' + (turnOk ? '' : ' Manca il server ponte (TURN): avvisa l’ufficio.'));
        }
        if (pc.connectionState === 'connected') msg('');
      };
      if (iniziatore) {
        var a = pc.addTransceiver('audio', { direction: 'sendrecv' }), v = pc.addTransceiver('video', { direction: 'sendrecv' });
        a.sender.replaceTrack(local && local.getAudioTracks()[0] || null); v.sender.replaceTrack(videoTrack());
        pc.createOffer().then(function (d) { return pc.setLocalDescription(d); }).then(function () { invia(id, { sdp: pc.localDescription, nome: o.nome }); });
      }
      return p;
    }
    async function segnale(m) {
      if (m.to !== me) return;
      var d = m.data, p = peers[m.from];
      if (d.sdp && d.sdp.type === 'offer' && p && p.pc && p.pc.remoteDescription) {
        await p.pc.setRemoteDescription(d.sdp);
        await p.pc.setLocalDescription(await p.pc.createAnswer());
        invia(m.from, { sdp: p.pc.localDescription, nome: o.nome });
      } else if (d.sdp && d.sdp.type === 'offer') {
        p = nuovaPc(m.from, d.nome || (p && p.nome) || 'Ospite', false);
        p.coda = (attesa[m.from] || []).concat(p.coda || []); delete attesa[m.from];
        await p.pc.setRemoteDescription(d.sdp);
        p.pc.getTransceivers().forEach(function (t) {
          t.direction = 'sendrecv';
          var k = t.receiver.track && t.receiver.track.kind;
          t.sender.replaceTrack(k === 'audio' ? (local && local.getAudioTracks()[0] || null) : videoTrack());
        });
        await p.pc.setLocalDescription(await p.pc.createAnswer());
        invia(m.from, { sdp: p.pc.localDescription, nome: o.nome });
        (p.coda || []).forEach(function (c) { p.pc.addIceCandidate(c).catch(function () { }); }); p.coda = [];
      } else if (d.sdp && p) {
        await p.pc.setRemoteDescription(d.sdp);
        (p.coda || []).forEach(function (c) { p.pc.addIceCandidate(c).catch(function () { }); }); p.coda = [];
      } else if (d.c && p) {
        if (p.pc.remoteDescription) p.pc.addIceCandidate(d.c).catch(function () { }); else (p.coda = p.coda || []).push(d.c);
      } else if (d.c) { (attesa[m.from] = attesa[m.from] || []).push(d.c); }
    }
    function chiudiPeer(id) { var p = peers[id]; if (p && p.pc) p.pc.close(); delete peers[id]; var t = $('rr-grid').querySelector('[data-p="' + id + '"]'); if (t) t.remove(); }

    ch.on('broadcast', { event: 'sig' }, function (e) { segnale(e.payload).catch(function (err) { console.warn(err); }); })
      .on('broadcast', { event: 'chat' }, function (e) { riga($('rr-chat'), e.payload.nome, e.payload.testo); })
      .on('broadcast', { event: 'voce' }, function (e) { riga($('rr-tr'), e.payload.nome, e.payload.testo); })
      .on('broadcast', { event: 'fine' }, function () { if (!o.host) fine('La riunione è terminata. Grazie!'); })
      .on('presence', { event: 'sync' }, function () {
        var stato = ch.presenceState(), presenti = {};
        Object.keys(stato).forEach(function (id) {
          if (id === me) return; presenti[id] = 1;
          var nome = (stato[id][0] && stato[id][0].nome) || 'Ospite';
          if (!peers[id] && me < id) nuovaPc(id, nome, true);
          else if (peers[id]) { peers[id].nome = nome; if ($('rr-grid').querySelector('[data-p="' + id + '"]')) tile(id, nome); }
        });
        Object.keys(peers).forEach(function (id) { if (!presenti[id]) chiudiPeer(id); });
      });

    // ── avvio: telecamera e microfono ──
    (async function () {
      try { local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: 640, height: 360 } }); }
      catch (e) { try { local = await navigator.mediaDevices.getUserMedia({ audio: true }); camOn = false; msg('Telecamera non disponibile: partecipi solo con l\'audio.'); } catch (e2) { local = new MediaStream(); micOn = false; camOn = false; msg('⚠️ Microfono e telecamera non disponibili: controlla i permessi del browser.'); } }
      cam = local;
      var t = tile(me, o.nome + ' (tu)'); var v = t.querySelector('video'); v.muted = true; v.srcObject = local;
      aggiornaTasti();
      try {
        var ri = await fetch(o.iceUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: o.apikey || '' }, body: JSON.stringify({ codice: o.codice }) });
        var dj = await ri.json(); if (dj.iceServers && dj.iceServers.length) { ICE = dj.iceServers; turnOk = !!dj.turn; }
      } catch (e) { }
      ch.subscribe(function (s) {
        if (s === 'SUBSCRIBED') { ch.track({ nome: o.nome }); salva('evento', o.nome + ' è entrato nella riunione'); }
        else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') msg('⚠️ Collegamento alla riunione non riuscito: ricarica la pagina.');
      });
      trascrivi();
    })();

    // ── trascrizione ──
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
    function trascrivi() {
      if (!SR) { riga($('rr-tr'), 'ℹ️', 'La trascrizione automatica funziona solo con Chrome o Edge: con questo browser le tue frasi non entrano nel verbale.'); return; }
      rec = new SR(); rec.lang = 'it-IT'; rec.continuous = true; rec.interimResults = false;
      rec.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) {
          var t = e.results[i][0].transcript.trim(); if (!t) continue;
          riga($('rr-tr'), o.nome, t); salva('voce', t);
          ch.send({ type: 'broadcast', event: 'voce', payload: { nome: o.nome, testo: t } });
        }
      };
      rec.onend = function () { if (!chiuso && micOn) setTimeout(function () { try { rec.start(); } catch (e) { } }, 300); };
      rec.onerror = function (e) { if (e.error === 'not-allowed') riga($('rr-tr'), 'ℹ️', 'Il browser non permette la trascrizione: consenti il microfono.'); };
      try { rec.start(); } catch (e) { }
    }

    // ── tasti ──
    function aggiornaTasti() {
      $('rr-mic').textContent = micOn ? '🎙️ Microfono attivo' : '🔇 Microfono spento'; $('rr-mic').classList.toggle('on', !micOn);
      $('rr-cam').textContent = camOn ? '📷 Video attivo' : '🚫 Video spento'; $('rr-cam').classList.toggle('on', !camOn);
      $('rr-scr').textContent = screen ? '🛑 Smetti di condividere' : '🖥️ Condividi schermo'; $('rr-scr').classList.toggle('on', !!screen);
    }
    $('rr-mic').onclick = function () {
      micOn = !micOn; local.getAudioTracks().forEach(function (t) { t.enabled = micOn; });
      if (rec) { if (micOn) { try { rec.start(); } catch (e) { } } else rec.stop(); }
      aggiornaTasti();
    };
    $('rr-cam').onclick = function () { camOn = !camOn; (cam || local).getVideoTracks().forEach(function (t) { t.enabled = camOn; }); aggiornaTasti(); };
    function mettiVideo(track) {
      Object.keys(peers).forEach(function (id) { var p = peers[id]; if (!p.pc) return;
        p.pc.getTransceivers().forEach(function (t) { if ((t.receiver.track && t.receiver.track.kind) === 'video') t.sender.replaceTrack(track); }); });
      var v = tile(me, o.nome + ' (tu)').querySelector('video'); v.srcObject = screen ? screen : local;
    }
    $('rr-scr').onclick = async function () {
      if (screen) { screen.getTracks().forEach(function (t) { t.stop(); }); screen = null; mettiVideo(cam && cam.getVideoTracks()[0] || null); aggiornaTasti(); return; }
      if (!navigator.mediaDevices.getDisplayMedia) { msg('Questo dispositivo non permette di condividere lo schermo.'); return; }
      try {
        screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 10 }, audio: false });
        var tr = screen.getVideoTracks()[0];
        tr.onended = function () { if (screen) $('rr-scr').onclick(); };
        mettiVideo(tr); aggiornaTasti(); salva('evento', o.nome + ' condivide lo schermo');
      } catch (e) { screen = null; }
    };
    $('rr-form').onsubmit = function (e) {
      e.preventDefault(); var t = $('rr-txt').value.trim(); if (!t) return; $('rr-txt').value = '';
      riga($('rr-chat'), o.nome, t); salva('chat', t);
      ch.send({ type: 'broadcast', event: 'chat', payload: { nome: o.nome, testo: t } });
    };

    // ── registrazione (solo chi organizza): video della griglia + audio di tutti ──
    var recorder = null, parte = 0, invii = [], canvas = null, disegno = null, giro = null;
    function disegna() {
      var c = canvas.getContext('2d'), vs = [].slice.call($('rr-grid').querySelectorAll('video')).filter(function (v) { return v.videoWidth; });
      c.fillStyle = '#0f1230'; c.fillRect(0, 0, canvas.width, canvas.height);
      var n = Math.max(1, vs.length), col = Math.ceil(Math.sqrt(n)), rig = Math.ceil(n / col), w = canvas.width / col, h = canvas.height / rig;
      vs.forEach(function (v, i) {
        var x = (i % col) * w, y = Math.floor(i / col) * h, s = Math.min(w / v.videoWidth, h / v.videoHeight), vw = v.videoWidth * s, vh = v.videoHeight * s;
        try { c.drawImage(v, x + (w - vw) / 2, y + (h - vh) / 2, vw, vh); } catch (e) { }
        var nome = v.parentNode.querySelector('.rr-n').textContent; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x + 6, y + h - 26, c.measureText(nome).width + 16, 20); c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.fillText(nome, x + 14, y + h - 11);
      });
    }
    function nuovaParte(stream) {
      var tipi = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'], tipo = tipi.filter(function (t) { return window.MediaRecorder && MediaRecorder.isTypeSupported(t); })[0];
      var pezzi = [], r = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 600000, audioBitsPerSecond: 64000 });
      r.ondataavailable = function (e) { if (e.data && e.data.size) pezzi.push(e.data); };
      r.onstop = function () {
        parte++; var blob = new Blob(pezzi, { type: tipo }), ext = /mp4/.test(tipo) ? 'mp4' : 'webm';
        invii.push(o.uploadPart(blob, 'registrazione-' + String(parte).padStart(2, '0') + '.' + ext).catch(function (e) { msg('⚠️ Una parte della registrazione non è stata salvata: ' + e.message); }));
      };
      r.start(1000); return r;
    }
    function avviaRegistrazione() {
      actx = new (window.AudioContext || window.webkitAudioContext)(); mix = actx.createMediaStreamDestination();
      mixa(local); Object.keys(peers).forEach(function (id) { if (peers[id].stream) mixa(peers[id].stream); });
      canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
      disegno = setInterval(disegna, 1000 / 12);
      var stream = new MediaStream(canvas.captureStream(12).getVideoTracks().concat(mix.stream.getAudioTracks()));
      recorder = nuovaParte(stream);
      giro = setInterval(function () { if (recorder && recorder.state === 'recording') { recorder.stop(); recorder = nuovaParte(stream); } }, 180000);
      salva('evento', 'Registrazione avviata da ' + o.nome);
    }
    function fermaRegistrazione() {
      clearInterval(giro); clearInterval(disegno); giro = disegno = null;
      if (recorder && recorder.state !== 'inactive') recorder.stop(); recorder = null;
      if (actx) actx.close().catch(function () { }); actx = mix = null;
    }
    if (o.host) {
      $('rr-rec').onclick = function () {
        if (!window.MediaRecorder) { msg('Questo browser non può registrare: usa Chrome o Edge.'); return; }
        if (recorder) { fermaRegistrazione(); this.textContent = '⏺ Registra'; this.classList.remove('on'); salva('evento', 'Registrazione fermata'); }
        else { avviaRegistrazione(); this.textContent = '⏹ Ferma registrazione'; this.classList.add('on'); msg('🔴 Registrazione in corso: resta su questa pagina finché non termini la riunione.'); }
      };
      $('rr-link').onclick = function () {
        var url = location.origin + '/riunione/?c=' + o.codice;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { msg('🔗 Link copiato: mandalo agli ospiti (vale 2 giorni).'); }, function () { prompt('Copia il link per gli ospiti:', url); });
      };
      $('rr-end').onclick = async function () {
        if (!confirm('Terminare la riunione per tutti e creare il verbale?')) return;
        this.disabled = true; msg('Chiudo la riunione e salvo la registrazione…');
        ch.send({ type: 'broadcast', event: 'fine', payload: {} });
        await salva('evento', 'Riunione terminata da ' + o.nome);
        fermaRegistrazione();
        await new Promise(function (r) { setTimeout(r, 1500); });
        await Promise.all(invii);
        chiudi();
        if (o.onFine) o.onFine();
      };
    } else {
      $('rr-exit').onclick = function () { salva('evento', o.nome + ' è uscito'); fine('Sei uscito dalla riunione.'); };
    }
    function chiudi() {
      chiuso = true; if (rec) try { rec.stop(); } catch (e) { }
      Object.keys(peers).forEach(chiudiPeer);
      [local, screen].forEach(function (s) { if (s) s.getTracks().forEach(function (t) { t.stop(); }); });
      try { o.sb.removeChannel(ch); } catch (e) { }
    }
    function fine(t) { fermaRegistrazione(); chiudi(); el.innerHTML = '<div class="card"><h2 style="margin-top:0">👋 ' + esc(t) + '</h2></div>'; }
    window.addEventListener('beforeunload', function (e) { if (!chiuso && recorder) { e.preventDefault(); e.returnValue = ''; } });
    return { chiudi: chiudi };
  }
  window.EqRiunione = { start: start };
})();
