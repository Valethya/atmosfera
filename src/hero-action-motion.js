/* The hero's navigation has its own short assembly, not a replay of the intro.
   The real links remain in the DOM, including for modified clicks and no JS. */
export function initHeroActionMotion(hero) {
  const doc = hero.ownerDocument;
  const view = doc.defaultView;
  const stage = hero.querySelector('.kinetic-stage');
  const nav = hero.querySelector('.kinetic-actions');
  const links = [...nav.querySelectorAll('.kinetic-action')];
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const ASSEMBLE_MS = 930;
  let assembly = null, timer = 0, restoreTimer = 0, selected = null;

  function restore() {
    view.clearTimeout(timer);
    view.clearTimeout(restoreTimer);
    assembly?.remove();
    assembly = null;
    selected = null;
    hero.classList.remove('motion-selecting');
    nav.removeAttribute('aria-busy');
  }
  function navigate(target) {
    if (!selected) return;
    const hash = selected.hash;
    if (view.location.hash !== hash) view.history.pushState(null,'',hash);
    // Respect native history and make the destination accessible without
    // moving the viewport before the symbol's twelve-point form is complete.
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once:true});
    }
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
    restoreTimer = view.setTimeout(restore, 1000);
  }
  const click = event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced.matches) return;
    const link = event.currentTarget;
    const target = doc.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (selected) return;
    if (hero.classList.contains('motion-playing')) {
      // During the first intro the links are inert; never queue a second scene.
      return;
    }
    selected = link;
    const stageRect = stage.getBoundingClientRect();
    const centerX = stageRect.width * .5;
    const centerY = stageRect.height * .46;
    assembly = doc.createElement('div');
    assembly.className = 'kinetic-navigation-assembly';
    assembly.setAttribute('aria-hidden','true');
    const sparks = links.map((action,i) => {
      const svg = action.querySelector('.motion-spark');
      const rect = svg.getBoundingClientRect();
      const size = svg.clientWidth || rect.width;
      const x = rect.left + rect.width/2 - stageRect.left;
      const y = rect.top + rect.height/2 - stageRect.top;
      const wrapper = doc.createElement('div');
      wrapper.className = 'kinetic-assembly-spark';
      const copy = svg.cloneNode(true);
      copy.classList.remove('motion-spark');
      const angle = [-30,0,30][i];
      wrapper.style.left = x+'px';
      wrapper.style.top = y+'px';
      wrapper.style.setProperty('--assembly-size',size+'px');
      wrapper.style.setProperty('--assembly-x',(centerX-x)+'px');
      wrapper.style.setProperty('--assembly-y',(centerY-y)+'px');
      wrapper.style.setProperty('--assembly-angle',angle+'deg');
      const transform = view.getComputedStyle(svg).transform;
      wrapper.style.setProperty('--assembly-start',transform==='none'?'rotate(0deg)':transform);
      wrapper.append(copy);
      return wrapper;
    });
    assembly.append(...sparks);
    stage.append(assembly);
    nav.setAttribute('aria-busy','true');
    hero.classList.add('motion-selecting');
    timer = view.setTimeout(() => navigate(target), ASSEMBLE_MS);
  };
  links.forEach(link => link.addEventListener('click',click));
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected) restore();
  });
  view.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  reduced.addEventListener('change',() => {
    if (reduced.matches && selected) {
      view.clearTimeout(timer);
      const target = doc.getElementById(selected.hash.slice(1));
      if (target) navigate(target);
      restore();
    }
  });
}
