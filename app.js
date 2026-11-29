(() => {
'use strict';

const USERS_KEY = 'nebula_users_v1';
const SESSION_KEY = 'nebula_session_v1';
const MARKET_KEY = 'nebula_market_v3';

const START_CASH = 100000;
const FEE = 0.001;
const SYMBOLS = ['AAPL','TSLA','GOOGL','MSFT','NVDA','AMZN','META','AMD','BTC','ETH'];

let state = {cash: START_CASH, holdings: {}};
let market = {};
let marketDirection = 'normal';
let selected = 'AAPL';
let timer = null;
let rows = {};
let adminMode = false;

// ==============================
// STORAGE
// ==============================

function readUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || {};
  } catch(e) {
    return {};
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readMarket() {
  try {
    return JSON.parse(localStorage.getItem(MARKET_KEY)) || {};
  } catch(e) {
    return {};
  }
}

function writeMarket() {
  localStorage.setItem(MARKET_KEY, JSON.stringify(market));
}

function currentUser() {
  return localStorage.getItem(SESSION_KEY);
}

// ==============================
// AUTHENTICATION
// ==============================

function randomHex(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return Array.from(a)
    .map(x => x.toString(16).padStart(2,'0'))
    .join('');
}

function fallbackHash(s) {
  let h = 2166136261;
  for(let i=0;i<s.length;i++) {
    h = Math.imul(h ^ s.charCodeAt(i),16777619);
  }
  return (h>>>0).toString(16);
}

async function hashPassword(password,salt) {
  const input = salt+'::'+password;

  if(crypto.subtle) {
    try {
      const result = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(input)
      );

      return Array.from(new Uint8Array(result))
        .map(x => x.toString(16).padStart(2,'0'))
        .join('');
    } catch(e) {}
  }

  return fallbackHash(input);
}

window.NebulaAuth = {
  currentUser,

  hasSession: () => !!currentUser(),

  validateSession: () => {
    const u = currentUser();
    return !!(u && readUsers()[u]);
  },

  logout: () => localStorage.removeItem(SESSION_KEY),

  usersKey: USERS_KEY,
  sessionKey: SESSION_KEY,
  startCash: START_CASH,

  validUser: name =>
    /^[a-z0-9_]{3,16}$/i.test(String(name||'').trim()),

  getAccount: () => {
    const u = currentUser();
    const users = readUsers();
    const rec = users[u];

    if(!u || !rec) return null;

    return {
      name: u,
      cash: Number(rec.cash ?? START_CASH),
      holdings: rec.holdings || {}
    };
  },

  saveAccount: acc => {
    const u = currentUser();
    const users = readUsers();

    if(!u || !users[u]) return;

    users[u].cash = acc.cash;
    users[u].holdings = acc.holdings;

    writeUsers(users);
  },

  register: async (name,password) => {
    const u = String(name||'').trim().toLowerCase();

    if(!/^[a-z0-9_]{3,16}$/.test(u)) {
      return {
        ok:false,
        error:'Username must be 3-16 characters: a-z, 0-9, _'
      };
    }

    if(!password || password.length < 6) {
      return {
        ok:false,
        error:'Password must be at least 6 characters.'
      };
    }

    const users = readUsers();

    if(users[u]) {
      return {
        ok:false,
        error:'Username already exists.'
      };
    }

    const salt = randomHex(16);
    const hash = await hashPassword(password,salt);

    users[u] = {
      name:u,
      salt,
      hash,
      created:Date.now(),
      cash:START_CASH,
      holdings:{}
    };

    writeUsers(users);

    return {ok:true,user:users[u]};
  },

  login: async (name,password) => {
    const u = String(name||'').trim().toLowerCase();
    const rec = readUsers()[u];

    if(!rec) {
      return {
        ok:false,
        error:'No account with that username.'
      };
    }

    const hash = await hashPassword(password||'',rec.salt);

    if(hash !== rec.hash) {
      return {
        ok:false,
        error:'Incorrect password.'
      };
    }

    localStorage.setItem(SESSION_KEY,u);

    return {ok:true,user:rec};
  }
};

// ==============================
// HELPERS
// ==============================

function $(id) {
  return document.getElementById(id);
}

function money(n) {
  return '$'+Number(n||0).toLocaleString('en-US',{
    minimumFractionDigits:2,
    maximumFractionDigits:2
  });
}

// ==============================
// GLOBAL MARKET
// ==============================

function quote(sym) {
  const index = SYMBOLS.indexOf(sym);
  const base = 40 + index * 83;
  const t = Date.now()/10000;

  return +(
    base * (
      1 +
      Math.sin(t+index)*0.04 +
      Math.sin(t/3)*0.025
    )
  ).toFixed(2);
}

function loadMarket() {
  const saved = readMarket();
  marketDirection = ['up','down'].includes(saved._direction) ? saved._direction : 'normal';
  market._direction = marketDirection;

  SYMBOLS.forEach(sym => {
    if(saved[sym] && Number(saved[sym].price) > 0) {
      market[sym] = {
        price:Number(saved[sym].price),
        prevClose:Number(saved[sym].prevClose || saved[sym].price),
        history:Array.isArray(saved[sym].history)
          ? saved[sym].history.slice(-60)
          : []
      };
    }
  });

  // Create missing market symbols only once.
  SYMBOLS.forEach(sym => {
    if(!market[sym]) {
      const price = quote(sym);

      market[sym] = {
        price,
        prevClose:price,
        history:[price]
      };
    }
  });

  writeMarket();
}

function refreshMarket() {
  if(!Object.keys(market).length) {
    loadMarket();
    return;
  }

  SYMBOLS.forEach(sym => {
    const naturalPrice = quote(sym);
    const previousPrice = market[sym]?.price || naturalPrice;

    const randomChange = 0.01 + Math.random() * 0.19;
    const chance = Math.random();

    let price;

    if(marketDirection === 'up') {
      // 80% up, 20% down.
      price = chance < 0.8
        ? previousPrice * (1 + randomChange)
        : previousPrice * (1 - randomChange);

    } else if(marketDirection === 'down') {
      // 80% down, 20% up.
      price = chance < 0.8
        ? previousPrice * (1 - randomChange)
        : previousPrice * (1 + randomChange);

    } else {
      // NORMAL: random movement between -2% and +2%.
      const normalChange = Math.random() * 0.04 - 0.02;
      price = previousPrice * (1 + normalChange);
    }

    price = Math.max(0.01, +price.toFixed(2));

    if(!market[sym]) {
      market[sym] = {
        price,
        prevClose: price,
        history: [price]
      };
    } else {
      market[sym].price = price;
      market[sym].history.push(price);

      if(market[sym].history.length > 60) {
        market[sym].history.shift();
      }
    }
  });

  writeMarket();
}

// ==============================
// ACCOUNT
// ==============================

function account() {
  return window.NebulaAuth.getAccount();
}

function save() {
  const a = account();

  if(a) {
    a.cash = state.cash;
    a.holdings = state.holdings;

    window.NebulaAuth.saveAccount(a);
  }
}

function load() {
  const a = account();

  state = a
    ? {
        cash:Number(a.cash),
        holdings:a.holdings || {}
      }
    : {
        cash:START_CASH,
        holdings:{}
      };
}

function summary() {
  let value = 0;
  let cost = 0;

  for(const s in state.holdings) {
    const h = state.holdings[s];

    if(!market[s]) continue;

    value += h.shares * market[s].price;
    cost += h.shares * h.avgCost;
  }

  return {
    value,
    profit:value-cost,
    net:state.cash+value,
    pct:cost ? (value-cost)/cost*100 : 0
  };
}

// ==============================
// RENDER
// ==============================

function renderSummary() {
  const s = summary();

  $('cashDisplay').textContent = money(state.cash);
  $('netWorth').textContent = money(s.net);
  $('holdingsValue').textContent = money(s.value);

  $('totalPL').textContent =
    (s.profit >= 0 ? '+' : '-') + money(Math.abs(s.profit));

  $('totalPLpct').textContent =
    (s.pct >= 0 ? '+' : '') + s.pct.toFixed(2) + '%';
}

function renderMarket() {
  const body = $('marketBody');

  body.innerHTML = '';
  rows = {};

  SYMBOLS.forEach(sym => {
    const m = market[sym];

    const chg = m.prevClose
      ? (m.price-m.prevClose)/m.prevClose*100
      : 0;

    const tr = document.createElement('tr');

    tr.innerHTML =
      '<td class="sym"></td>' +
      '<td class="num price"></td>' +
      '<td class="num change"></td>' +
      '<td class="num held"></td>' +
      '<td class="num"><button class="mini-trade">Trade</button></td>';

    tr.querySelector('.sym').textContent = sym;
    tr.querySelector('.price').textContent = money(m.price);

    tr.querySelector('.change').textContent =
      (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';

    tr.querySelector('.held').textContent =
      state.holdings[sym]?.shares || 0;

    tr.addEventListener('click',() => selectSymbol(sym));

    tr.querySelector('button').addEventListener('click',e => {
      e.stopPropagation();
      selectSymbol(sym);
      $('qtyInput').focus();
    });

    body.appendChild(tr);
    rows[sym] = tr;
  });
}

function renderHoldings() {
  const body = $('holdingsBody');

  body.innerHTML = '';

  let count = 0;

  for(const sym in state.holdings) {
    const h = state.holdings[sym];
    const m = market[sym];

    if(!h || !m || h.shares <= 0) continue;

    count++;

    const pl = (m.price-h.avgCost)*h.shares;
    const tr = document.createElement('tr');

    [
      sym,
      h.shares,
      money(h.avgCost),
      money(m.price),
      money(h.shares*m.price),
      (pl >= 0 ? '+' : '-')+money(Math.abs(pl))
    ].forEach(v => {
      const td = document.createElement('td');
      td.textContent = v;
      tr.appendChild(td);
    });

    body.appendChild(tr);
  }

  $('holdingsEmpty').style.display = count ? 'none' : 'block';
}

function updateTrade() {
  const m = market[selected];

  if(!m) return;

  const q = Math.max(
    0,
    parseInt($('qtyInput').value,10) || 0
  );

  $('selPrice').textContent = money(m.price);
  $('estCost').textContent = money(m.price*q*(1+FEE));
  $('chartSymbol').textContent = selected;
  $('chartPrice').textContent = money(m.price);
}

function renderChart() {
  const c = $('priceChart');
  if (!c) return;

  const ctx = c.getContext('2d');

  if (window.nebulaVisibleCandles === undefined) {
    window.nebulaVisibleCandles = 35;
  }

  if (!c.dataset.zoomBound) {
    c.dataset.zoomBound = '1';

    const updateZoom = (amount) => {
      window.nebulaVisibleCandles = Math.max(
        8,
        Math.min(70, window.nebulaVisibleCandles + amount)
      );
      renderChart();
    };

    $('chartZoomIn')?.addEventListener('click', () => updateZoom(-5));
    $('chartZoomOut')?.addEventListener('click', () => updateZoom(5));
    $('chartZoomReset')?.addEventListener('click', () => {
      window.nebulaVisibleCandles = 35;
      renderChart();
    });
  }

  const label = $('chartZoomLabel');
  if (label) label.textContent = window.nebulaVisibleCandles + ' candles';

  const w = c.clientWidth;
  const h = c.clientHeight;
  if (!w || !h) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.floor(w*dpr) || c.height !== Math.floor(h*dpr)) {
    c.width = Math.floor(w*dpr);
    c.height = Math.floor(h*dpr);
  }

  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);

  const raw = (market[selected]?.history || [])
    .map(Number).filter(v => Number.isFinite(v) && v > 0)
    .slice(-window.nebulaVisibleCandles);

  ctx.fillStyle = '#101d20';
  ctx.fillRect(0,0,w,h);

  const left = 8;
  const right = w-62;
  const top = 14;
  const mainBottom = h*0.69;
  const rsiTop = h*0.77;
  const rsiBottom = h-27;
  const chartW = right-left;

  ctx.font = '10px monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  if (raw.length < 2) {
    ctx.fillStyle = '#8a97a8';
    ctx.textAlign = 'center';
    ctx.fillText('Waiting for market data...', w/2, h/2);
    return;
  }

  const candles = raw.map((close,i) => {
    const open = i ? raw[i-1] : close;
    const movement = Math.abs(close-open);
    const wick = Math.max(movement*0.35, close*0.00015);
    return {
      open,
      close,
      high: Math.max(open,close)+wick,
      low: Math.min(open,close)-wick
    };
  });

  let min = Math.min(...candles.map(x=>x.low));
  let max = Math.max(...candles.map(x=>x.high));
  const padding = (max-min)*0.10 || max*0.001;
  min -= padding;
  max += padding;

  const yPrice = v => mainBottom-(v-min)/(max-min)*(mainBottom-top);
  const spacing = chartW/candles.length;
  const bodyW = Math.max(2,Math.min(10,spacing*0.62));

  // Price grid and right-side scale
  ctx.strokeStyle = 'rgba(180,200,210,.12)';
  ctx.lineWidth = 1;

  for (let i=0;i<=5;i++) {
    const y = top+(mainBottom-top)*i/5;
    const price = max-(max-min)*i/5;
    ctx.beginPath();
    ctx.moveTo(left,y);
    ctx.lineTo(right,y);
    ctx.stroke();

    ctx.fillStyle = '#a8b4bd';
    const absPrice = Math.abs(price);
    const priceLabel = absPrice >= 1e12
      ? (price/1e12).toFixed(2)+'T'
      : absPrice >= 1e9
        ? (price/1e9).toFixed(2)+'B'
        : absPrice >= 1e6
          ? (price/1e6).toFixed(2)+'M'
          : absPrice >= 1e3
            ? (price/1e3).toFixed(2)+'K'
            : price.toFixed(2);

    ctx.fillText(priceLabel,w-5,y);
  }

  // Candlesticks
  candles.forEach((bar,i) => {
    const x = left+i*spacing+spacing/2;
    const up = bar.close >= bar.open;
    const color = up ? '#20c997' : '#ef5350';

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(x,yPrice(bar.high));
    ctx.lineTo(x,yPrice(bar.low));
    ctx.stroke();

    const y1 = yPrice(bar.open);
    const y2 = yPrice(bar.close);
    const bodyTop = Math.min(y1,y2);
    const bodyHeight = Math.max(2,Math.abs(y2-y1));

    ctx.fillRect(x-bodyW/2,bodyTop,bodyW,bodyHeight);
  });

  // Current price line
  const last = raw[raw.length-1];
  const currentY = yPrice(last);
  ctx.save();
  ctx.setLineDash([4,4]);
  ctx.strokeStyle = 'rgba(220,230,235,.45)';
  ctx.beginPath();
  ctx.moveTo(left,currentY);
  ctx.lineTo(right,currentY);
  ctx.stroke();
  ctx.restore();

  // RSI 14
  const rsi = raw.map((value,i) => {
    if (i === 0) return 50;
    const start = Math.max(1,i-14);
    let gains=0, losses=0, count=0;

    for (let j=start;j<=i;j++) {
      const change = raw[j]-raw[j-1];
      if (change>0) gains+=change;
      else losses-=change;
      count++;
    }

    if (!count) return 50;
    const avgGain = gains/count;
    const avgLoss = losses/count;
    if (avgLoss===0) return avgGain===0 ? 50 : 100;
    return 100-(100/(1+avgGain/avgLoss));
  });

  ctx.strokeStyle = 'rgba(180,200,210,.16)';
  ctx.lineWidth = 1;

  [30,50,70].forEach(level => {
    const y = rsiBottom-(level/100)*(rsiBottom-rsiTop);
    ctx.beginPath();
    ctx.moveTo(left,y);
    ctx.lineTo(right,y);
    ctx.stroke();

    ctx.fillStyle = '#8998a2';
    ctx.fillText(String(level),w-5,y);
  });

  // RSI line
  ctx.beginPath();
  rsi.forEach((value,i) => {
    const x = left+i*spacing+spacing/2;
    const y = rsiBottom-(value/100)*(rsiBottom-rsiTop);
    if (i===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  });
  ctx.strokeStyle = '#c5bd4b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // RSI label
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c5bd4b';
  ctx.fillText('RSI (14)  '+rsi[rsi.length-1].toFixed(1),left,rsiTop-8);

  // Time labels
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9aa7af';
  const labels = 5;
  for (let i=0;i<labels;i++) {
    const index = Math.round(i*(raw.length-1)/(labels-1));
    const time = new Date(Date.now()-(raw.length-1-index)*2000);
    const label = time.toLocaleTimeString([],{
      hour:'2-digit',minute:'2-digit',hour12:false
    });
    const x = left+index*spacing+spacing/2;
    ctx.fillText(label,x,h-10);
  }
}

function renderAll() {
  renderSummary();
  renderMarket();
  renderHoldings();
  updateTrade();
  renderChart();
}

function selectSymbol(sym) {
  if(!market[sym]) return;

  selected = sym;
  $('symbolSelect').value = sym;

  renderAll();
}

function message(text,type='') {
  $('msg').textContent = text;
  $('msg').className = 'msg '+type;
}

// ==============================
// TRADING
// ==============================

function buy() {
  const q = Math.floor(Number($('qtyInput').value));
  const m = market[selected];

  if(!Number.isFinite(q) || q <= 0) {
    return message('Enter a valid quantity.','err');
  }

  const total = m.price*q*(1+FEE);

  if(total > state.cash) {
    return message('Not enough cash.','err');
  }

  const h = state.holdings[selected] || {
    shares:0,
    avgCost:0
  };

  h.avgCost =
    (h.avgCost*h.shares+total)/(h.shares+q);

  h.shares += q;
  state.holdings[selected] = h;
  state.cash -= total;

  save();
  renderAll();

  message('Purchase successful.','ok');
}

function sell() {
  const q = Math.floor(Number($('qtyInput').value));
  const h = state.holdings[selected];
  const m = market[selected];

  if(!Number.isFinite(q) || q <= 0) {
    return message('Enter a valid quantity.','err');
  }

  if(!h || h.shares < q) {
    return message('Not enough shares.','err');
  }

  state.cash += m.price*q*(1-FEE);
  h.shares -= q;

  if(!h.shares) {
    delete state.holdings[selected];
  }

  save();
  renderAll();

  message('Sale successful.','ok');
}

// ==============================
// APP START
// ==============================

function initTrading() {
  load();
  loadMarket();

  const select = $('symbolSelect');

  select.innerHTML = '';

  SYMBOLS.forEach(s => {
    const o = document.createElement('option');

    o.value = s;
    o.textContent = s;

    select.appendChild(o);
  });

  select.value = selected;

  renderAll();
}

window.initApp = function() {
  $('authView').hidden = true;
  $('appView').hidden = false;

  const u = window.NebulaAuth.currentUser();

  $('navUser').textContent = u || 'Trader';

  initTrading();

  if(timer) clearInterval(timer);

  timer = setInterval(() => {
    refreshMarket();
    renderAll();
  },2000);

  if (window.nebulaChartTimer) {
    clearInterval(window.nebulaChartTimer);
  }

  window.nebulaChartTimer = setInterval(() => {
    renderChart();
  },100);
};

function showAuth() {
  if(timer) clearInterval(timer);

  timer = null;

  $('appView').hidden = true;
  $('authView').hidden = false;
}

function bindTrading() {
  $('symbolSelect').addEventListener('change',e => {
    selectSymbol(e.target.value);
  });

  $('qtyInput').addEventListener('input',updateTrade);
  $('buyBtn').addEventListener('click',buy);
  $('sellBtn').addEventListener('click',sell);

  document.querySelectorAll('.qty-chip').forEach(b => {
    b.addEventListener('click',() => {
      $('qtyInput').value = b.dataset.qty;
      updateTrade();
    });
  });

  $('resetBtn').addEventListener('click',() => {
    if(!confirm('Reset your account?')) return;

    state = {
      cash:START_CASH,
      holdings:{}
    };

    save();
    renderAll();

    message('Account reset.','ok');
  });

  $('logoutBtn').addEventListener('click',() => {
    window.NebulaAuth.logout();
    showAuth();
  });
}

// ==============================
// ADMIN
// ==============================

function createAdminPage() {
  if($('nebulaAdmin')) return;

  loadMarket();

  const page = document.createElement('div');

  page.id = 'nebulaAdmin';
  page.hidden = true;

  page.style =
    'position:fixed;inset:0;z-index:99999;overflow:auto;' +
    'background:#080b18;color:#eaf3ff;padding:24px;' +
    'font-family:Arial,sans-serif';

  page.innerHTML =
    '<div style="max-width:900px;margin:auto">' +
    '<h1>NEBULA ADMIN</h1>' +
    '<p>Global Market Administration</p>' +
    '<button id="adminBack">← Back</button> ' +
    '<button id="adminLogout">Log out admin</button>' +
    '<hr><h2>Global Market</h2>' +
    '<p>Prices below are shared by all accounts.</p>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:16px 0">' +
    '<button id="marketUpToggle" type="button">↗ MARKET UP: OFF</button>' +
    '<button id="marketDownToggle" type="button">↘ MARKET DOWN: OFF</button>' +
    '</div>' +
    '<p id="marketDirectionStatus">Market is in normal mode.</p>' +
    '<div id="adminMarket"></div>' +
    '<hr><h2>Accounts</h2>' +
    '<div id="adminUsers"></div>' +
    '</div>';

  document.body.appendChild(page);

  $('adminBack').onclick = () => {
    page.hidden = true;
    showAuth();
  };

  $('adminLogout').onclick = () => {
    adminMode = false;
    page.hidden = true;
    showAuth();
  };

  $('marketUpToggle').onclick = () => {
    setMarketDirection(marketDirection === 'up' ? 'normal' : 'up');
  };
  $('marketDownToggle').onclick = () => {
    setMarketDirection(marketDirection === 'down' ? 'normal' : 'down');
  };
  renderMarketDirection();
  renderAdminMarket();
  renderAdminUsers();
}

function setMarketDirection(direction) {
  marketDirection = ['up','down'].includes(direction) ? direction : 'normal';
  market._direction = marketDirection;
  writeMarket();
  renderMarketDirection();
  if(window.NebulaAuth.validateSession()) renderAll();
}

function renderMarketDirection() {
  const up = $('marketUpToggle');
  const down = $('marketDownToggle');
  const status = $('marketDirectionStatus');
  if(!up || !down) return;

  up.textContent = '↗ MARKET UP: ' + (marketDirection === 'up' ? 'ON' : 'OFF');
  down.textContent = '↘ MARKET DOWN: ' + (marketDirection === 'down' ? 'ON' : 'OFF');

  up.style.background = marketDirection === 'up' ? '#0aff88' : '#263447';
  up.style.color = marketDirection === 'up' ? '#04120b' : '#ffffff';
  down.style.background = marketDirection === 'down' ? '#ff4d6d' : '#263447';
  down.style.color = '#ffffff';

  if(status) status.textContent = marketDirection === 'up'
    ? 'Market direction: UP'
    : marketDirection === 'down'
      ? 'Market direction: DOWN'
      : 'Market is in normal mode.';
}

function renderAdminMarket() {
  const box = $('adminMarket');

  if(!box) return;

  box.innerHTML = '';

  SYMBOLS.forEach(sym => {
    const m = market[sym];

    const card = document.createElement('div');

    card.style =
      'padding:12px;margin:10px 0;' +
      'background:#151d30;border-radius:12px';

    const title = document.createElement('h3');

    title.textContent =
      sym+' — '+money(m.price);

    const input = document.createElement('input');

    input.type = 'number';
    input.step = '0.01';
    input.placeholder = 'New global price';
    input.style = 'padding:10px;margin:5px';

    const button = document.createElement('button');

    button.textContent = 'Update Global Price';

    button.onclick = () => {
      const price = Number(input.value);

      if(!Number.isFinite(price) || price <= 0) {
        return alert('Enter a valid price.');
      }

      // Update one shared price for every account.
      market[sym].price = price;
      market[sym].history.push(price);

      if(market[sym].history.length > 60) {
        market[sym].history.shift();
      }

      writeMarket();
      renderAdminMarket();

      if(window.NebulaAuth.validateSession()) {
        renderAll();
      }

      alert(sym+' global price updated.');
    };

    card.append(title,input,button);
    box.appendChild(card);
  });
}

function renderAdminUsers() {
  const box = $('adminUsers');

  if(!box) return;

  box.innerHTML = '';

  const users = readUsers();

  Object.keys(users).forEach(name => {
    const user = users[name];

    const card = document.createElement('div');

    card.style =
      'padding:16px;margin:12px 0;' +
      'background:#151d30;border-radius:12px';

    const title = document.createElement('h3');

    title.textContent =
      name+' — '+money(user.cash);

    const moneyInput = document.createElement('input');

    moneyInput.type = 'number';
    moneyInput.placeholder = 'Amount to add';
    moneyInput.style = 'padding:10px;margin:5px';

    const add = document.createElement('button');

    add.textContent = 'Add Money';

    add.onclick = () => {
      const amount = Number(moneyInput.value);

      if(!Number.isFinite(amount) || amount <= 0) {
        return alert('Enter a positive amount');
      }

      const all = readUsers();

      all[name].cash =
        Number(all[name].cash||0)+amount;

      writeUsers(all);

      renderAdminUsers();
    };

    const symbol = document.createElement('select');

    SYMBOLS.forEach(s => {
      const o = document.createElement('option');

      o.value = s;
      o.textContent = s;

      symbol.appendChild(o);
    });

    const qty = document.createElement('input');

    qty.type = 'number';
    qty.placeholder = 'Shares';
    qty.style = 'padding:10px;margin:5px';

    const addStock = document.createElement('button');

    addStock.textContent = 'Add Shares';

    addStock.onclick = () => {
      const amount = Math.floor(Number(qty.value));

      if(!Number.isFinite(amount) || amount <= 0) {
        return alert('Enter valid shares');
      }

      const all = readUsers();
      const h = all[name].holdings || {};

      const old = h[symbol.value] || {
        shares:0,
        avgCost:market[symbol.value]?.price || 100
      };

      old.shares += amount;
      h[symbol.value] = old;

      all[name].holdings = h;

      writeUsers(all);
      renderAdminUsers();
    };

    card.append(
      title,
      moneyInput,
      add,
      symbol,
      qty,
      addStock
    );

    box.appendChild(card);
  });

  if(!Object.keys(users).length) {
    box.textContent = 'No registered users yet.';
  }
}

function bindAdmin() {
  const button = document.createElement('button');

  button.type = 'button';
  button.textContent = 'Admin';
  button.className = 'btn btn-ghost btn-sm';
  button.style = 'margin-top:12px';

  button.onclick = () => {
    const username = prompt('Admin username');

    if(username !== 'admin') {
      return alert('Access denied');
    }

    const password = prompt('Admin password');

    if(password !== '1234') {
      return alert('Access denied');
    }

    adminMode = true;

    $('authView').hidden = true;
    $('appView').hidden = true;

    createAdminPage();

    $('nebulaAdmin').hidden = false;
  };

  const card = document.querySelector('.auth-card');

  if(card) card.appendChild(button);
}

// ==============================
// CROSS-TAB MARKET SYNC
// ==============================

window.addEventListener('storage',e => {
  if(e.key === MARKET_KEY) {
    market = readMarket();

    // Keep market direction synchronized across browser tabs.
    marketDirection = ['up','down'].includes(market._direction)
      ? market._direction : 'normal';

    market._direction = marketDirection;

    if(window.NebulaAuth.validateSession()) {
      renderAll();
    }

    if($('nebulaAdmin') && !$('nebulaAdmin').hidden) {
      renderMarketDirection();
      renderAdminMarket();
    }
  }
});

// ==============================
// BOOT
// ==============================

function boot() {
  bindTrading();
  bindAdmin();

  if(window.NebulaAuth.validateSession()) {
    window.initApp();
  } else {
    showAuth();
  }
}

if(document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded',boot);
} else {
  boot();
}

})();
