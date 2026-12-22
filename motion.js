/* Two small moments: the plane on the Home map, and the live chats.
   Without JavaScript, everything simply shows in its finished state.
   With "reduce motion" on, nothing plays by itself, but the plane is there and flies when clicked. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const whenSeen = (el, run) => new IntersectionObserver((es, o) => {
    if (es.some(e => e.isIntersecting)) { o.disconnect(); run(); }
  }, { threshold: .35 }).observe(el);
  const addButton = (panel, label, run) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'again'; b.textContent = label; b.hidden = true;
    b.onclick = run; panel.append(b); return b;
  };

  // Plane
  const route = document.getElementById('route');
  if (route) {
    const panel = route.closest('.pic'), plane = document.getElementById('plane');
    const len = route.getTotalLength(); let there = calm, flying = false;
    const place = (t, back) => {                       // t: 0 = Seoul, 1 = Toronto
      const s = Math.min(.95, Math.max(.05, t));         // stop just short of the city names
      const p = route.getPointAtLength(len * s);
      const a = route.getPointAtLength(len * s - 1), b = route.getPointAtLength(len * s + 1);
      const deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + (back ? 180 : 0);
      plane.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${deg})`);
      route.style.strokeDashoffset = back ? -len * t : len * (1 - t);
    };
    route.style.strokeDasharray = len;
    document.getElementById('route-faint').style.opacity = 1;
    const rest = () => {                               // turn around, keep the line
      place(there ? 1 : 0, there); route.style.strokeDashoffset = 0; plane.classList.add('ready');
      plane.setAttribute('aria-label', there ? 'Fly back to Seoul' : 'Fly to Toronto');
    };
    const fly = () => {
      if (flying) return;
      flying = true; plane.classList.remove('ready');
      const back = there, start = performance.now(), ms = 3200;
      requestAnimationFrame(function step(now) {
        const x = Math.min(1, Math.max(0, (now - start) / ms)), e = x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
        place(back ? 1 - e : e, back);
        if (x < 1) return requestAnimationFrame(step);
        there = !back; flying = false; rest();
      });
    };
    plane.setAttribute('role', 'button'); plane.setAttribute('tabindex', '0');
    plane.onclick = fly;
    plane.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fly(); } };
    rest();
    if (!calm) { route.style.strokeDashoffset = len; whenSeen(panel, () => setTimeout(fly, 300)); }
  }

  // Chats
  if (calm) return;
  document.querySelectorAll('.phones').forEach(panel => {
    const phones = [...panel.querySelectorAll('.ph')].map(ph => ({
      ph, field: ph.querySelector('.bar span'),
      items: [...ph.querySelectorAll('.m:not(.ty)')], dl: ph.querySelector('.dl'), end: ph.querySelector('.ty')
    }));
    const all = phones.flatMap(p => [...p.items, p.dl, p.end].filter(Boolean));
    const reset = () => all.forEach(e => { e.hidden = true; });
    const pop = e => { e.hidden = false; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
    const typeOut = async (p, text) => {
      const f = p.field, pause = Math.min(55, 1500 / text.length); f.classList.add('typing'); f.textContent = '';
      for (const c of text) { f.textContent += c; f.scrollLeft = f.scrollWidth; await wait(pause); }
      await wait(260); f.classList.remove('typing'); f.textContent = 'Message';
    };
    const dots = p => {
      const d = document.createElement('div'); d.className = 'm in t ty pop'; d.innerHTML = '<i></i><i></i><i></i>';
      p.ph.insertBefore(d, p.ph.querySelector('.bar')); return d;
    };
    const play = async () => {
      button.hidden = true; reset(); await wait(500);
      for (let k = 0; k < phones[0].items.length; k++) {
        const typing = [], writers = [];
        phones.forEach(p => p.items[k].classList.contains('out') ? writers.push(p) : typing.push(dots(p)));
        await (writers.length ? Promise.all(writers.map(p => typeOut(p, p.items[k].textContent))) : wait(1300));
        typing.forEach(d => d.remove());
        phones.forEach(p => pop(p.items[k]));
        for (const p of phones) if (p.dl && p.dl.previousElementSibling === p.items[k]) setTimeout(() => pop(p.dl), 350);
        await wait(700);
      }
      phones.forEach(p => p.end && pop(p.end)); button.hidden = false;
    };
    const button = addButton(panel, 'Play again', play);
    reset(); whenSeen(panel, play);
    addEventListener('beforeprint', () => all.forEach(e => { e.hidden = false; }));
  });
})();
