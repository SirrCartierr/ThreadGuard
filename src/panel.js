// Chrome serializes this function for execution in its isolated world. Keep it
// self-contained. The sample inbox supplies its own bridge and row references.
export function mountPanel({items, scanId, css, categories, check = false}, demo) {
  const source = demo || globalThis.__tgRows;
  delete globalThis.__tgRows;
  if (!source || source.url !== location.href) return false;
  const {handles} = source;
  const nodes = new Map();
  let current = items;
  let filter = 'all';
  let selected = null;
  let disposed = false;
  let busy = false;
  let badgesOn = true;
  let open = !!demo;
  let timer;
  const events = new AbortController();
  const listen = (node, name, handler) => node.addEventListener(name, handler, {signal:events.signal});
  const create = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  };
  function button(text, cls, action, label) {
    const el = create('button',cls,text);
    el.type = 'button';
    if (label) {
      el.title = label;
      el.setAttribute('aria-label',label);
    }
    el.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      if (!disposed && (!busy || cls === 'exit')) action();
    };
    return el;
  }
  const capital = s => s.slice(0,1).toUpperCase() + s.slice(1);
  const badgeLabel = item => item.warnings.length ? 'Phishing risk' : item.decision ? (item.decision === 'keep' ? 'Kept' : 'Unwanted') :
    item.alert ? 'Spam alert' : item.matches ? 'Personal match' : capital(item.category);
  const sheets = new Map();
  function shadow(host, text) {
    const root = host.attachShadow({mode:demo ? 'open' : 'closed'});
    if ('adoptedStyleSheets' in root && typeof CSSStyleSheet.prototype.replaceSync === 'function') {
      let sheet = sheets.get(text);
      if (!sheet) {
        sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        sheets.set(text,sheet);
      }
      root.adoptedStyleSheets = [sheet];
    } else {
      root.append(create('style','',text));
    }
    return root;
  }
  const host = create('div');
  const root = shadow(host,css);
  const dock = create('div','dock');
  const panel = create('aside','panel');
  panel.setAttribute('aria-label','ThreadGuard email review');
  const head = create('header');
  const title = create('strong','brand','Thread');
  title.append(create('span','','Guard'));
  const toggle = button('Badges','toggle',() => {
    badgesOn = !badgesOn;
    paint();
  },'Toggle inbox badges');
  const hide = button('−','icon',() => setOpen(false),'Minimise sidebar');
  const exit = button('×','exit',dispose,'Remove ThreadGuard from this page');
  head.append(title,toggle,hide,exit);
  const tabs = create('nav');
  tabs.setAttribute('aria-label','Quick filters');
  const content = create('div','list');
  const status = create('div','status');
  status.setAttribute('role','status');
  const bar = button('','bar',() => setOpen(true),'Open ThreadGuard sidebar');
  const mark = create('span','mark');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('width','24');
  svg.setAttribute('height','24');
  for (const flip of [false,true]) {
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('fill','currentColor');
    if (flip) path.setAttribute('transform','translate(100) scale(-1 1)');
    path.setAttribute('d','M50 9 37 29 42 43 26 29 23 14 8 1 17 17 19 33 40 51 15 40 1 19 9 45 40 55 13 57 0 82 18 63 43 60 26 73 23 89 12 100 30 91 33 77 46 66 44 78 50 72Z');
    svg.append(path);
  }
  mark.append(svg);
  const total = create('span','total');
  bar.append(mark,create('strong','','ThreadGuard'),total);
  const dismiss = button('×','exit',dispose,'Remove ThreadGuard from this page');
  dock.append(bar,dismiss);
  panel.append(head,tabs,content,status);
  root.append(dock,panel);
  document.body.append(host);
  // Avoid bubbling clicks or keyboard shortcuts into the underlying mail UI.
  for (const type of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','keyup','keypress','keydown']) {
    listen(host,type,event => event.stopPropagation());
  }
  listen(root,'keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (selected) { selected = null; render(); tabs.querySelector('[aria-pressed=true]')?.focus(); }
      else setOpen(false);
    }
  });

  const filters = [
    ['all','All',() => true], ['review','Review',i => i.suggested === 'review'],
    ['alert','Alerts',i => i.alert || i.warnings.length || i.matches], ['offers','Offers',i => i.category === 'promotional']
  ];
  function setOpen(value) {
    open = value;
    render();
    if (!check) (open ? hide : bar).focus({preventScroll:true});
  }
  function inspect(id) {
    if (!nodes.has(id)) return;
    selected = id;
    open = true;
    render();
    if (!check) content.querySelector('.back')?.focus({preventScroll:true});
  }
  const badgeCSS = `
    :host{all:initial;display:inline-flex;vertical-align:middle!important;margin-right:6px!important}
    button{display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap;
      font:600 11px/17px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
      border:1px solid #ffffff36;background:linear-gradient(165deg,#3b3742,#17151e);
      box-shadow:0 1px 3px #11041729,inset 0 1px #ffffff23;color:#fff;border-radius:7px;padding:1px 7px}
    button:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--dot,#c9c5dd)}
    button:hover,button:focus-visible{outline:2px solid #ff4166;outline-offset:1px}
    .important{--dot:#61dfb6}.transactional{--dot:#94c7ff}.social{--dot:#c6a6ff}.promotional{--dot:#ffc175}
    .spam{background:linear-gradient(160deg,#a62144,#620923);--dot:#ff99a7}
  `;
  for (const item of items) {
    const ref = handles.get(item.id);
    if (!ref?.valid()) continue;
    const wrapper = create('span');
    const badge = button('','',() => inspect(item.id));
    shadow(wrapper,badgeCSS).append(badge);
    for (const type of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','keydown','keyup']) {
      listen(wrapper,type,e => e.stopPropagation());
    }
    ref.anchor.before(wrapper);
    nodes.set(item.id,{...ref,wrapper,badge});
  }

  function paint() {
    toggle.setAttribute('aria-pressed',String(badgesOn));
    for (const item of current) {
      const node = nodes.get(item.id);
      if (!node) continue;
      node.badge.hidden = !badgesOn;
      node.wrapper.style.setProperty('display', badgesOn ? 'inline-flex' : 'none', 'important');
      node.badge.textContent = badgeLabel(item);
      node.badge.title = 'Review in ThreadGuard';
      node.badge.className = item.warnings.length || (item.alert && !item.decision) ? 'spam' : item.matches ? 'social' : item.category;
    }
  }
  function summary(item) {
    const {message} = nodes.get(item.id);
    const row = button('', 'message', () => inspect(item.id));
    const line = create('span','line');
    line.append(create('strong','sender',message.sender.replace(/\s*<[^>]+>$/, '') || message.sender),
      create('span',item.warnings.length || item.alert ? 'tag warning' : 'tag',badgeLabel(item)));
    row.append(line,create('span','subject',message.subject));
    return row;
  }
  function detail(item) {
    const {message} = nodes.get(item.id);
    const box = create('div','detail');
    const back = button('‹  Back to list','back',() => {selected = null; render();});
    box.append(back,create('h2','',message.subject),create('p','address',message.sender),
      create('p','snippet',message.snippet || 'No preview available.'));
    if (item.warnings.length) {
      const card = create('section','risk-card');
      const reasons = create('ul');
      for (const reason of item.warnings) reasons.append(create('li','',reason));
      card.append(create('strong','',item.alert ? 'Possible phishing · Spam alert' : 'Possible phishing'),
        reasons,create('p','','Open the official app or website yourself. Avoid links in this email and keep private codes to yourself.'));
      box.append(card);
    } else if (item.alert) box.append(create('p','warning','Possible spam. Verify the sender before following links.'));
    box.append(create('p','reason',item.reason + ' · ' + ({keep:'Keep',filter:'Unwanted',review:'Needs review'})[item.suggested]));
    if (!item.warnings.length && item.evidence.length) box.append(create('p','evidence','Category words · ' + item.evidence.join(', ')));
    const label = create('label','','Category');
    const select = create('select');
    for (const key of categories) {
      const option = create('option','',capital(key));
      option.value = key;
      option.selected = key === item.category;
      select.append(option);
    }
    label.append(select);
    const remember = create('label','remember');
    const checkbox = create('input');
    checkbox.type = 'checkbox';
    const caption = create('span');
    remember.append(checkbox,caption);
    function updateRule() {
      remember.hidden = !item.ruleCategories.includes(select.value);
      checkbox.checked = false;
      caption.textContent = 'Remember my choice for ' + select.value + ' emails from this sender';
    }
    select.onchange = updateRule;
    updateRule();
    const actions = create('div','actions');
    for (const [value,text] of [['keep','Keep'],['filter','Mark unwanted']]) {
      actions.append(button(text,value,() => save(item.id,select.value,value,checkbox.checked)));
    }
    box.append(label,remember,actions);
    return box;
  }
  function render() {
    if (disposed) return;
    const visible = current.filter(i => nodes.has(i.id));
    panel.hidden = !open;
    dock.hidden = open;
    total.textContent = visible.filter(i => i.suggested === 'review').length + ' to review';
    paint();
    const active = visible.find(i => i.id === selected);
    tabs.replaceChildren();
    tabs.hidden = !!active;
    if (active) content.replaceChildren(detail(active));
    else {
      selected = null;
      for (const [key,name,match] of filters) {
        const group = visible.filter(match);
        const tab = button(name + ' ' + group.length,'tab',() => {
          filter = key;
          render();
          if (!check) tabs.querySelector('[aria-pressed=true]')?.focus();
        });
        tab.setAttribute('aria-pressed',String(key === filter));
        tabs.append(tab);
        if (filter === key) content.replaceChildren(...group.map(summary));
      }
      if (!content.childElementCount) content.append(create('p','empty','No messages in this filter.'));
    }
    content.scrollTop = 0;
    status.textContent = demo ? 'Sample inbox · Changes stay in demo mode' : 'On device · Gmail stays unchanged';
  }
  async function request(payload) {
    const res = demo ? await demo.request(payload) : await chrome.runtime.sendMessage({...payload,scanId});
    if (!res?.ok) throw new Error(res?.error || 'Scan this Gmail tab again.');
    return res.items;
  }
  async function save(id,category,decision,remember) {
    if (check || busy) return;
    if (!nodes.get(id)?.valid()) { prune(); return; }
    busy = true;
    status.textContent = 'Saving…';
    try {
      current = await request({type:'TG_REVIEW',id,category,decision,remember});
      selected = null;
      render();
      status.textContent = remember ? 'Rule saved · Manage in Learning' : 'Review saved on this device';
      tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    } catch { status.textContent = 'Could not save. Scan this tab again.'; }
    finally { busy = false; }
  }
  async function changed(changes, area) {
    const change = changes['threadguard.v1'];
    if (area !== 'local' || !change) return;
    if (change.newValue?.scanId !== scanId) return dispose();
    if (busy || disposed) return;
    try { current = await request({type:'TG_REFRESH'}); render(); }
    catch { dispose(); }
  }
  function prune() {
    if (location.href !== source.url || !host.isConnected) return dispose();
    let dirty = false;
    for (const [key,node] of nodes) {
      if (!node.valid() || !node.wrapper.isConnected || node.wrapper.nextSibling !== node.anchor) {
        node.wrapper.remove();
        nodes.delete(key);
        dirty = true;
      }
    }
    if (!nodes.size) return dispose();
    if (dirty) render();
  }
  const observer = new MutationObserver(() => {
    if (!timer) timer = setTimeout(() => { timer = null; prune(); },120);
  });
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    clearTimeout(timer);
    events.abort();
    host.remove();
    for (const node of nodes.values()) node.wrapper.remove();
    nodes.clear();
    if (!demo) {
      delete globalThis.__tgPanel;
      try { chrome.storage.onChanged.removeListener(changed); } catch { /* extension reloaded */ }
    }
  }
  if (!nodes.size) { dispose(); return false; }
  // Run synchronously while the popup has focus. Exercise only our own controls.
  // No Gmail click, storage write, new tab, notification or message body access.
  if (check) {
    const laidOut = el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const onScreen = el => {
      const r = el.getBoundingClientRect();
      return laidOut(el) && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
    };
    const report = {};
    try {
      render();
      const all = [...nodes.values()];
      report.badges = all.filter(node => laidOut(node.badge)).length;
      report.visible = all.filter(node => onScreen(node.badge)).length;
      report.toolbar = onScreen(dock) && onScreen(bar);
      bar.click();
      report.sidebar = onScreen(panel) && content.querySelectorAll('.message').length === nodes.size;
      report.filters = filters.every(([key,,match],index) => {
        tabs.children[index].click();
        const count = current.filter(i => nodes.has(i.id) && match(i)).length;
        return filter === key && content.querySelectorAll('.message').length === count;
      });
      // Call the same inspector as a badge. Never dispatch a click within a Gmail row.
      inspect(nodes.keys().next().value);
      report.detail = !!content.querySelector('.detail select') && onScreen(panel);
    } finally {
      const wrappers = [...nodes.values()].map(node => node.wrapper);
      dispose();
      report.cleaned = !host.isConnected && wrappers.every(node => !node.isConnected);
    }
    return report;
  }
  if (!demo) {
    globalThis.__tgPanel = {dispose};
    chrome.storage.onChanged.addListener(changed);
  }
  if (demo) demo.dispose = dispose;
  listen(window,'hashchange',dispose);
  listen(window,'popstate',dispose);
  listen(window,'pagehide',dispose);
  render();
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['email','name','data-thread-id','data-legacy-thread-id']});
  return true;
}
