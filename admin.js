function createAdminPage() {
  if ($('nebulaAdmin')) return;

  const page = document.createElement('div');
  page.id = 'nebulaAdmin';
  page.className = 'nebula-admin';
  page.hidden = true;

  page.innerHTML = `
    <style>
      .nebula-admin {
        --cyan:#00f2ff;
        --purple:#bc13fe;
        --green:#0aff88;
        --red:#ff4d6d;
        --muted:#8a97b8;
        position:fixed;
        inset:0;
        z-index:99999;
        overflow:auto;
        padding:24px;
        color:#e8ecf5;
        font-family:system-ui,sans-serif;
        background:
          radial-gradient(ellipse at 10% 10%,rgba(0,242,255,.15),transparent 40%),
          radial-gradient(ellipse at 90% 5%,rgba(188,19,254,.17),transparent 40%),
          linear-gradient(135deg,#04050a,#090d1b 55%,#080511);
      }
      .nebula-admin * { box-sizing:border-box; }
      .nebula-admin::before {
        content:"";
        position:fixed;
        inset:0;
        pointer-events:none;
        background-image:
          linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),
          linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);
        background-size:45px 45px;
        mask-image:radial-gradient(ellipse,#000 20%,transparent 85%);
      }
      .na-wrap {
        max-width:1250px;
        margin:auto;
        position:relative;
        z-index:1;
      }
      .na-top {
        display:flex;
        justify-content:space-between;
        align-items:center;
        flex-wrap:wrap;
        gap:15px;
        padding:15px 0 22px;
        border-bottom:1px solid rgba(0,242,255,.18);
      }
      .na-logo {
        font-size:29px;
        font-weight:950;
        letter-spacing:2px;
        background:linear-gradient(90deg,#fff,#00f2ff,#bc13fe);
        -webkit-background-clip:text;
        background-clip:text;
        color:transparent;
        filter:drop-shadow(0 0 15px rgba(0,242,255,.3));
      }
      .na-sub {
        color:#8292b7;
        font-size:10px;
        letter-spacing:4px;
      }
      .na-card {
        background:linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.018));
        border:1px solid rgba(255,255,255,.12);
        border-radius:19px;
        padding:20px;
        backdrop-filter:blur(18px);
        box-shadow:0 15px 45px rgba(0,0,0,.28);
        transition:border-color .2s,box-shadow .2s;
        min-width:0;
      }
      .na-card:hover {
        border-color:rgba(0,242,255,.4);
        box-shadow:0 15px 40px rgba(0,242,255,.07);
      }
      .na-grid {
        display:grid;
        grid-template-columns:repeat(4,minmax(0,1fr));
        gap:14px;
        margin:22px 0;
      }
      .na-label {
        color:#91a0c2;
        font-size:10px;
        letter-spacing:2px;
        text-transform:uppercase;
      }
      .na-value {
        font-size:26px;
        font-weight:900;
        margin-top:8px;
        background:linear-gradient(90deg,#fff,#00f2ff);
        -webkit-background-clip:text;
        background-clip:text;
        color:transparent;
        overflow-wrap:anywhere;
      }
      .na-nav {
        display:flex;
        flex-wrap:wrap;
        gap:8px;
        padding:7px;
        border:1px solid rgba(255,255,255,.1);
        border-radius:15px;
        background:rgba(0,0,0,.3);
        margin:20px 0;
        width:fit-content;
        max-width:100%;
      }
      .na-btn {
        padding:10px 16px;
        border:1px solid rgba(255,255,255,.13);
        border-radius:11px;
        background:rgba(255,255,255,.045);
        color:#dce8ff;
        font-family:inherit;
        font-weight:750;
        cursor:pointer;
        transition:all .2s;
      }
      .na-btn:hover {
        border-color:var(--cyan);
        color:var(--cyan);
        box-shadow:0 0 18px rgba(0,242,255,.13);
        transform:translateY(-2px);
      }
      .na-btn.active,.na-primary {
        background:linear-gradient(110deg,#00f2ff,#bc13fe);
        color:#020712;
        border-color:transparent;
        box-shadow:0 0 22px rgba(0,242,255,.2);
      }
      .na-danger { color:#ff4d6d; }
      .na-panel { display:none; }
      .na-panel.active { display:block;animation:naEnter .3s ease; }
      .na-title {
        font-size:22px;
        font-weight:900;
        margin-bottom:14px;
      }
      .na-muted { color:#8292b7;font-size:12px; }
      .na-input {
        width:100%;
        min-width:0;
        padding:12px 14px;
        background:rgba(0,0,0,.4);
        border:1px solid rgba(255,255,255,.13);
        border-radius:11px;
        color:white;
        font-family:inherit;
        outline:none;
      }
      .na-input:focus {
        border-color:#00f2ff;
        box-shadow:0 0 0 3px rgba(0,242,255,.1);
      }
      .na-input::placeholder { color:#63708e; }
      .na-form {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:10px;
        margin:14px 0;
      }
      .na-user {
        display:flex;
        align-items:center;
        justify-content:space-between;
        flex-wrap:wrap;
        gap:10px;
        padding-bottom:12px;
        border-bottom:1px solid rgba(255,255,255,.08);
      }
      .na-user b { color:#00f2ff;font-size:16px; }
      .na-actions {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:8px;
        margin-top:12px;
      }
      .na-table-wrap { overflow-x:auto; }
      .na-table {
        width:100%;
        border-collapse:collapse;
        font-size:13px;
      }
      .na-table th,.na-table td {
        padding:13px 10px;
        text-align:left;
        border-bottom:1px solid rgba(255,255,255,.08);
        white-space:nowrap;
      }
      .na-table th {
        color:#8a97b8;
        font-size:10px;
        letter-spacing:2px;
        text-transform:uppercase;
      }
      .na-table tbody tr:hover { background:rgba(0,242,255,.055); }
      .na-log {
        padding:14px;
        margin:8px 0;
        background:rgba(255,255,255,.035);
        border:1px solid rgba(255,255,255,.07);
        border-left:3px solid #00f2ff;
        border-radius:12px;
      }
      .na-status {
        display:inline-flex;
        align-items:center;
        gap:7px;
        color:#0aff88;
      }
      .na-dot {
        width:7px;
        height:7px;
        border-radius:50%;
        background:#0aff88;
        box-shadow:0 0 12px #0aff88;
      }
      @keyframes naEnter {
        from { opacity:0;transform:translateY(12px); }
        to { opacity:1;transform:translateY(0); }
      }
      @media(max-width:750px) {
        .na-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .na-form { grid-template-columns:1fr 1fr; }
        .na-actions { grid-template-columns:1fr 1fr; }
      }
      @media(max-width:480px) {
        .nebula-admin { padding:13px; }
        .na-logo { font-size:23px; }
        .na-grid { gap:8px; }
        .na-card { padding:14px;border-radius:15px; }
        .na-value { font-size:20px; }
        .na-nav { width:100%;overflow-x:auto;flex-wrap:nowrap; }
        .na-nav button { white-space:nowrap; }
        .na-form,.na-actions { grid-template-columns:1fr; }
      }
      @media(prefers-reduced-motion:reduce) {
        .nebula-admin * { animation:none!important;transition:none!important; }
      }
    </style>

    <div class="na-wrap">
      <header class="na-top">
        <div>
          <div class="na-logo">NEBULA ADMIN</div>
          <div class="na-sub">CONTROL CENTER / LOCAL DEMO</div>
        </div>
        <div>
          <button class="na-btn" id="naBack">← Back</button>
          <button class="na-btn na-danger" id="naLogout">Logout</button>
        </div>
      </header>

      <div class="na-grid">
        <div class="na-card">
          <div class="na-label">Total Users</div>
          <div class="na-value" id="naUsers">0</div>
        </div>
        <div class="na-card">
          <div class="na-label">Total Virtual Cash</div>
          <div class="na-value" id="naCash">$0</div>
        </div>
        <div class="na-card">
          <div class="na-label">Available Stocks</div>
          <div class="na-value" id="naStocks">0</div>
        </div>
        <div class="na-card">
          <div class="na-label">Market Status</div>
          <div class="na-value" id="naMarket">LIVE</div>
        </div>
      </div>

      <nav class="na-nav">
        <button class="na-btn active" data-tab="dashboard">Dashboard</button>
        <button class="na-btn" data-tab="users">Users</button>
        <button class="na-btn" data-tab="market">Market</button>
        <button class="na-btn" data-tab="logs">Activity Logs</button>
      </nav>

      <section class="na-panel active" id="na-dashboard">
        <div class="na-card">
          <div class="na-title">System Overview</div>
          <p class="na-muted">NEBULA local trading administration</p>
          <p style="margin-top:15px">Administrator: <b style="color:#00f2ff">admin</b></p>
          <p style="margin-top:8px" class="na-status">
            <span class="na-dot"></span> Admin session active
          </p>
          <button class="na-btn na-primary" id="naRefresh" style="margin-top:18px">Refresh Dashboard</button>
        </div>
      </section>

      <section class="na-panel" id="na-users">
        <div class="na-card">
          <div class="na-title">User Management</div>
          <input class="na-input" id="naSearch" placeholder="Search username...">
          <div id="naUserList" style="margin-top:15px"></div>
        </div>
      </section>

      <section class="na-panel" id="na-market">
        <div class="na-card">
          <div class="na-title">Market Controls</div>
          <p class="na-muted">Edit virtual stock prices.</p>
          <div class="na-form">
            <select class="na-input" id="naSymbol"></select>
            <input class="na-input" type="number" id="naPrice" placeholder="New price">
            <button class="na-btn na-primary" id="naSetPrice">Set Price</button>
          </div>
          <button class="na-btn" id="naPause">Pause Market</button>
          <div class="na-table-wrap" style="margin-top:18px">
            <table class="na-table">
              <thead><tr><th>Symbol</th><th>Price</th></tr></thead>
              <tbody id="naMarketList"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="na-panel" id="na-logs">
        <div class="na-card">
          <div class="na-title">Admin Activity</div>
          <div id="naLogList"></div>
        </div>
      </section>
    </div>
  `;

  document.body.appendChild(page);

  const logs = [];
  let paused = false;

  function log(text) {
    logs.unshift({text,time:new Date().toLocaleString()});
    logs.length = Math.min(logs.length,100);
    renderLogs();
  }

  function switchTab(tab) {
    page.querySelectorAll('.na-panel').forEach(p=>p.classList.remove('active'));
    page.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    $('na-'+tab).classList.add('active');
  }

  page.querySelectorAll('[data-tab]').forEach(b=>{
    b.onclick=()=>switchTab(b.dataset.tab);
  });

  function refresh() {
    const users=readUsers();
    $('naUsers').textContent=Object.keys(users).length;
    $('naCash').textContent=money(Object.values(users).reduce((sum,u)=>sum+Number(u.cash||0),0));
    $('naStocks').textContent=SYMBOLS.length;
    $('naMarket').textContent=paused?'PAUSED':'LIVE';
    renderUsers();
    renderMarket();
  }

  function renderUsers() {
    const box=$('naUserList');
    const search=$('naSearch').value.toLowerCase();
    const users=readUsers();
    box.innerHTML='';

    Object.keys(users).filter(name=>name.includes(search)).forEach(name=>{
      const user=users[name];
      const card=document.createElement('div');
      card.className='na-card';
      card.style.marginTop='12px';

      const heading=document.createElement('div');
      heading.className='na-user';

      const title=document.createElement('b');
      title.textContent=name;

      const balance=document.createElement('span');
      balance.textContent=money(user.cash);
      balance.style.color='#0aff88';

      heading.append(title,balance);

      const amount=document.createElement('input');
      amount.className='na-input';
      amount.type='number';
      amount.placeholder='Amount';

      const add=document.createElement('button');
      add.className='na-btn na-primary';
      add.textContent='Add Cash';
      add.onclick=()=>changeCash(name,Number(amount.value));

      const remove=document.createElement('button');
      remove.className='na-btn';
      remove.textContent='Remove Cash';
      remove.onclick=()=>changeCash(name,-Number(amount.value));

      const stock=document.createElement('select');
      stock.className='na-input';
      SYMBOLS.forEach(s=>{
        const o=document.createElement('option');
        o.value=s;
        o.textContent=s;
        stock.appendChild(o);
      });

      const qty=document.createElement('input');
      qty.className='na-input';
      qty.type='number';
      qty.placeholder='Shares';

      const shares=document.createElement('button');
      shares.className='na-btn';
      shares.textContent='Add Shares';
      shares.onclick=()=>changeShares(name,stock.value,Number(qty.value));

      const actions=document.createElement('div');
      actions.className='na-actions';
      actions.append(amount,add,remove,stock,qty,shares);

      card.append(heading,actions);
      box.appendChild(card);
    });

    if(!box.children.length)box.textContent='No matching users.';
  }

  function changeCash(name,amount) {
    if(!Number.isFinite(amount)||amount===0)return alert('Enter a valid amount.');
    const users=readUsers();
    if(!users[name])return;
    const next=Number(users[name].cash||0)+amount;
    if(next<0)return alert('Balance cannot be negative.');
    users[name].cash=next;
    writeUsers(users);
    log((amount>0?'Added ':'Removed ')+money(Math.abs(amount))+' for '+name);
    refresh();
  }

  function changeShares(name,symbol,amount) {
    if(!Number.isInteger(amount)||amount<=0)return alert('Enter a positive whole number.');
    const users=readUsers();
    if(!users[name])return;
    const holdings=users[name].holdings||{};
    const old=holdings[symbol]||{shares:0,avgCost:market[symbol]?.price||100};
    const oldShares=Number(old.shares||0);
    const price=market[symbol]?.price||100;
    old.avgCost=(Number(old.avgCost||price)*oldShares+price*amount)/(oldShares+amount);
    old.shares=oldShares+amount;
    holdings[symbol]=old;
    users[name].holdings=holdings;
    writeUsers(users);
    log('Added '+amount+' '+symbol+' shares to '+name);
    refresh();
  }

  function renderMarket() {
    const list=$('naMarketList');
    const select=$('naSymbol');
    list.innerHTML='';
    select.innerHTML='';

    SYMBOLS.forEach(s=>{
      const option=document.createElement('option');
      option.value=s;
      option.textContent=s;
      select.appendChild(option);

      const row=document.createElement('tr');
      const a=document.createElement('td');
      a.textContent=s;
      const b=document.createElement('td');
      b.textContent=money(market[s]?.price||0);
      row.append(a,b);
      list.appendChild(row);
    });

    $('naMarket').textContent=paused?'PAUSED':'LIVE';
    $('naPause').textContent=paused?'Resume Market':'Pause Market';
  }

  function renderLogs() {
    $('naLogList').innerHTML='';
    logs.forEach(item=>{
      const line=document.createElement('div');
      line.className='na-log';

      const msg=document.createElement('div');
      msg.textContent=item.text;

      const time=document.createElement('div');
      time.className='na-muted';
      time.textContent=item.time;

      line.append(msg,time);
      $('naLogList').appendChild(line);
    });

    if(!logs.length)$('naLogList').textContent='No admin activity yet.';
  }

  $('naSearch').oninput=renderUsers;
  $('naRefresh').onclick=()=>{
    refresh();
    log('Dashboard refreshed');
  };

  $('naSetPrice').onclick=()=>{
    const symbol=$('naSymbol').value;
    const price=Number($('naPrice').value);
    if(!Number.isFinite(price)||price<=0)return alert('Enter a valid price.');
    if(!market[symbol])return alert('Unknown stock.');

    market[symbol].price=price;
    market[symbol].prevClose=price;
    market[symbol].history.push(price);
    $('naPrice').value='';
    renderMarket();
    log('Changed '+symbol+' price to '+money(price));
  };

  $('naPause').onclick=()=>{
    paused=!paused;
    $('naMarket').textContent=paused?'PAUSED':'LIVE';
    $('naPause').textContent=paused?'Resume Market':'Pause Market';
    log(paused?'Market paused':'Market resumed');
  };

  $('naBack').onclick=()=>{
    page.hidden=true;
    showAuth();
  };

  $('naLogout').onclick=()=>{
    adminMode=false;
    page.hidden=true;
    showAuth();
  };

  refresh();
  renderLogs();
}

function renderAdminUsers() {
  if($('nebulaAdmin')&&!$('nebulaAdmin').hidden) {
    const button=$('naRefresh');
    if(button)button.click();
  }
}
