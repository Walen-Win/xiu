(() => {
  'use strict';

  const { skills, groups, domains } = window.XIU_DATA;
  const engine = window.XiuEngine;
  const computer = window.XiuAI;
  const userData = window.XiuUserData;
  const audio = window.XiuAudio;
  const modes = engine.modes;
  const skillsById = new Map(skills.map(skill => [skill.id, skill]));
  const groupsById = new Map(groups.map(group => [group.id, group]));
  const storageKey = 'xiu-duel-saves-v1';
  const typeNames = { gather: '集气', attack: '攻击', defense: '防御', other: '其它', passive: '被动' };
  const modeNotes = { normal: '双方初始各 3 条命。', classic: '双方初始各 1 条命。', challenge: '你有 1 条命，对手有 3 条命。' };
  const formatWinRate = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 });
  const root = document.querySelector('#game');
  const dialog = document.querySelector('#modal');
  const notice = document.querySelector('#notice');

  let state = readSaves();
  let screen = 'title';
  let match = null;
  let selection = null;
  let reveal = null;
  let turnTimer = null;
  let noticeTimer = null;
  let manageTab = 'active';
  let dragged = null;
  let lastResult = null;
  let lastDrawReason = null;
  let lastReward = null;
  let treeReturn = 'menu';
  let roundReport = '';
  let dragTarget = null;
  let storageAvailable = true;
  let storageReady = !userData.canLink;
  let selectingUserData = false;
  let pendingUserData = null;

  function readSaves() {
    try {
      const parsed = normalizeSaves(JSON.parse(localStorage.getItem(storageKey)));
      if (parsed) return parsed;
    } catch {
      // A browser that rejects localStorage can still run the game in memory.
    }
    const first = makeSave('初始存档', 'normal');
    return { selected: first.id, saves: [first], soundEnabled: true };
  }

  function normalizeProfile(save) {
    if (!save || typeof save.id !== 'string' || !save.id || typeof save.name !== 'string'
      || !Array.isArray(save.learned) || !save.learned.every(id => typeof id === 'string')
      || ![save.points, save.wins, save.losses].every(value => Number.isSafeInteger(value) && value >= 0)
    ) return false;
    save.mode = Object.hasOwn(modes, save.mode) ? save.mode : 'normal';
    if (!Array.isArray(save.order)) save.order = [];
    if (!Array.isArray(save.disabled)) save.disabled = [];
    if (save.ratings && typeof save.ratings !== 'object') save.ratings = null;
    engine.getRatings(save);
    engine.getEarnedPoints(save);
    return true;
  }

  function normalizeSaves(data) {
    if (!Array.isArray(data?.saves) || !data.saves.length) return null;
    const ids = new Set();
    for (const save of data.saves) {
      if (!normalizeProfile(save) || ids.has(save.id)) return null;
      if (save.opponent && (!normalizeProfile(save.opponent) || save.opponent.id === save.id)) return null;
      ids.add(save.id);
      save.difficulty = computer.difficulty(save.difficulty).id;
    }
    return {
      selected: ids.has(data.selected) ? data.selected : data.saves[0].id,
      saves: data.saves,
      soundEnabled: data.soundEnabled !== false,
    };
  }

  function makeSave(name, mode, difficulty) {
    const save = engine.createSave(name, mode);
    save.difficulty = computer.difficulty(difficulty).id;
    return save;
  }

  function persistLocally() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
      message('浏览器无法写入存档，本次进度仅保留到关闭页面。');
    }
  }

  function persist() {
    persistLocally();
    return userData.save(state).catch(() => {
      message('User 文件夹写入失败，可在「用户数据」中重新连接或导出备份。');
    });
  }

  function currentSave() {
    return state.saves.find(save => save.id === state.selected);
  }

  function esc(value = '') {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function message(text) {
    window.clearTimeout(noticeTimer);
    notice.textContent = text;
    noticeTimer = window.setTimeout(() => { notice.textContent = ''; }, 3600);
  }

  function go(next) {
    closeModal();
    screen = next;
    window.scrollTo(0, 0);
    render();
    audio.setScene(screen, state.soundEnabled);
  }

  function button(label, action, style = '', extra = '') {
    return `<button type="button" class="button ${style}" data-do="${action}" ${extra}>${label}</button>`;
  }

  function soundButton(style = 'ghost') {
    return button(state.soundEnabled ? '声音开' : '声音关', 'toggle-sound', style,
      `aria-label="游戏声音" aria-pressed="${state.soundEnabled}"`);
  }

  function bar(title, extra = '', back = 'menu') {
    return `<header class="topbar">
      <span class="brand" aria-hidden="true">秀</span>
      ${button(back === 'prepare' ? '返回对局准备' : '返回首页', back, 'ghost')}
      <h1>${title}</h1>
      <div class="top-extra">${extra}</div>
    </header>`;
  }

  function render() {
    const pages = {
      title: titleScreen, menu: homeScreen, saves: saveScreen, tree: treeScreen,
      rules: rulesScreen, manage: manageScreen, prepare: prepareScreen, battle: battleScreen, result: resultScreen
    };
    root.innerHTML = pages[screen]();
  }

  function titleScreen() {
    return `<main class="screen title-screen">
      <div class="title-lockup">
        <h1 class="title-logo">秀</h1>
        <div class="title-ornament" aria-hidden="true">◆</div>
      </div>
      ${button('进入游戏', 'enter', 'enter-button', storageReady ? '' : 'disabled')}
    </main>`;
  }

  function modeLabel(key) {
    return modes[key]?.label || modes[key]?.name || '普通模式';
  }

  function difficultyBadge(id) {
    const level = computer.difficulty(id);
    return `<span class="difficulty-badge difficulty-${level.id}" aria-label="${esc(`难度 ${level.label}`)}">${esc(level.label)}</span>`;
  }

  function homeScreen() {
    const save = currentSave();
    return `<main class="screen menu-screen">
      <div class="menu-audio">${soundButton()}</div>
      <div class="menu-panel">
        <h1 class="title-logo">秀</h1>
        <nav class="menu-actions" aria-label="首页">
          ${button('开始游戏', 'start', 'primary')}
          ${button('更换存档', 'saves')}
          ${button('技能树', 'tree')}
          ${button('游戏规则', 'rules')}
          ${button('管理技能', 'manage')}
        </nav>
        <p class="save-badge">${esc(save.name)}　·　${esc(modeLabel(save.mode))} ${difficultyBadge(save.difficulty)}${storageAvailable ? '' : '　·　临时存档'}</p>
      </div>
    </main>`;
  }

  function profileCard(profile, label, side) {
    const initial = groupsById.get('initial').skills;
    const learned = profile.learned.filter(id => !initial.includes(id)).length;
    return `<section class="profile-card profile-${side}">
      <h2>${label}</h2>
      <dl class="profile-totals">
        <div><dt>可用技能点</dt><dd>${profile.points}</dd></div>
        <div><dt>累计获得</dt><dd>${engine.getEarnedPoints(profile)}</dd></div>
        <div><dt>进阶技能</dt><dd>${learned}</dd></div>
      </dl>
      ${side === 'player'
        ? `<div class="profile-actions">${button('技能树', 'tree')}${button('重置我的技能点', 'prepare-refund', 'ghost')}</div>`
        : '<p class="muted">电脑将在开战前自行分配技能。</p>'}
    </section>`;
  }

  function prepareScreen() {
    const save = currentSave();
    const opponent = engine.getOpponentSave(save);
    return `<main class="screen">${bar('对局准备')}
      <div class="container prepare-container">
        <p class="prepare-mode">${esc(save.name)}　·　${esc(modeLabel(save.mode))} ${difficultyBadge(save.difficulty)}</p>
        <div class="profile-grid" aria-label="双方的技能进度">
          ${profileCard(save, '你', 'player')}
          ${profileCard(opponent, '电脑', 'enemy')}
        </div>
        <div class="bottom-actions">${button('开始对局', 'fight', 'primary')}</div>
      </div>
    </main>`;
  }

  function newestFirst(saves) {
    return [...saves].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function ratingCell(label, rating, pending) {
    const detail = rating ? `${rating.wins} 胜 / ${rating.games} 场` : pending;
    const grade = rating?.grade;
    const rank = grade ? `评分 ${grade}` : '待评定';
    return `<div class="save-rating" aria-label="${esc(`${label}，${rank}，${detail}`)}">
      <span class="rating-label">${esc(label)}</span>
      <strong class="rating-grade ${grade ? `grade-${esc(grade)}` : 'pending'}">${esc(grade || '—')}</strong>
      <small>${esc(detail)}</small>
    </div>`;
  }

  function saveScreen() {
    const formatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
    const rows = newestFirst(state.saves).map(save => {
      const isActive = save.id === state.selected;
      const date = new Date(save.createdAt);
      const ratings = engine.getRatings(save);
      const decided = (save.wins || 0) + (save.losses || 0);
      return `<article class="save-entry ${isActive ? 'is-current' : ''}">
        <button type="button" class="save-row" data-do="switch-save" data-id="${esc(save.id)}" aria-pressed="${isActive}">
          <div class="save-identity">
            <strong>${esc(save.name)}</strong>
            <small class="save-details">
              <span class="save-mode-tags"><span>${esc(modeLabel(save.mode))}</span>${difficultyBadge(save.difficulty)}</span>
              <span class="save-date">${Number.isNaN(+date) ? '本地存档' : formatter.format(date)}</span>
            </small>
          </div>
          <span class="status">${isActive ? '当前存档' : '切换'}</span>
        </button>
        ${ratingCell('百场评分', ratings.hundred, `${decided} / 100 场`)}
        ${ratingCell('满级评分', ratings.full, '待评定')}
        <div class="save-actions">
          ${button('更改难度', 'edit-difficulty', 'ghost', `data-id="${esc(save.id)}" aria-label="更改难度 ${esc(save.name)}"`)}
          ${button('删除存档', 'delete-save', 'danger', `data-id="${esc(save.id)}" aria-label="删除存档 ${esc(save.name)}"`)}
        </div>
      </article>`;
    }).join('');
    return `<main class="screen">${bar('更换存档', soundButton())}
      <div class="container"><div class="save-list">${rows}</div>
        <div class="bottom-actions">
          ${button('用户数据', 'user-data', 'ghost')}${button('新建存档', 'new-save', 'primary')}
        </div>
      </div>
    </main>`;
  }

  function treeScreen() {
    const save = currentSave();
    const titles = ['初始技能', '一阶', '二阶', '三阶'];
    const tiers = [3, 2, 1, 0].map(tier => {
      const nodes = groups.filter(group => group.tier === tier).map(group => {
        const status = engine.treeStatus(save, group.id);
        const progress = group.skills.filter(id => save.learned.includes(id)).length;
        const stateClass = status.complete ? 'complete' : progress ? 'current' : status.available ? '' : 'locked';
        const kind = tier === 3 ? (group.kind === 'attack' ? '攻击' : '防御') : '';
        const text = group.name.replace(/[（(](防御|攻击)[）)]$/, '');
        return `<button class="tree-node ${stateClass}" type="button" data-do="group" data-id="${esc(group.id)}">
          <span class="orb" aria-hidden="true">${esc(text[0])}</span><span>${esc(text)}</span>
          <small>${kind ? kind + '　' : ''}${progress}/${group.skills.length}</small>
        </button>`;
      }).join('');
      return `<section class="tier"><h2>${titles[tier]}</h2><div class="tier-nodes">${nodes}</div></section>`;
    }).join('');
    const acquired = engine.acquiredDomains(save);
    return `<main class="screen">${bar('技能树', acquired.length ? button('已获得领域', 'owned-domains', 'ghost') : '', treeReturn)}
      <div class="container tree-container">${tiers}
        <footer class="tree-footer"><p class="points">技能点 <strong>${save.points}</strong></p>${button('更多', 'tree-more', 'ghost')}</footer>
      </div>
    </main>`;
  }

  const ruleSections = [
    ['回合与出牌', [
      '每回合先选择技能，再同时揭牌。选牌期间，可以查看对手拥有的技能和被动技能的启用状态。对手的出牌、气和剩余生命保密。',
      '结算依次处理能扣命的特殊效果、其他特殊效果与普通攻击。普通攻击按攻击力从高到低处理，攻击力严格大于对方防御力且没有特殊防御时，造成 1 点伤害。',
      '十字斩无视非攻击类技能的数值防御。遇到攻击类技能时照常比较攻防，振刀、超飞、双吸等特殊防御也照常结算。十字斩的使用者受伤后仍保留此效果。',
      '除「震」以外，特殊效果扣除对手生命时，发动者本回合无敌，受击一方本回合的技能无效。每人每回合至多失去 1 条命。',
      `揭牌停留两秒后，游戏进入下一回合或显示结果。存活一方获胜。中途退出、双方同归于尽或打满 ${engine.roundLimit} 回合均判为平局。平局不计入对战场次，双方均不获得技能点。`
    ]],
    ['气与技能卡', [
      '双方从 0 气开始。「秀」获得 1 气。画面显示 1 位小数，后台保留 10 位小数精度。气不足的技能不可选，气最低为 0。',
      '技能卡上的防、攻、气对应防御力、攻击力和使用消耗。卡片左上角显示免费次数，有免费次数时优先使用免费次数。',
      '点亮主动技能后可以出牌。点亮的被动技能会持续生效，可在「管理技能」里切换。主动技能的排序决定战斗栏默认显示的前五张卡。',
      '大爆飞最多连续使用两回合。猛虎阵生效时，震也最多连续使用两回合。',
      '单「吸」遇到「肘」判定吸收成功，肘的无敌照常生效。遇到「振刀」判定吸收失败。',
      '标记升级复制对手通过集气技能实际得到的气，再乘以使用标记一方的集气倍率。'
    ]],
    ['存档与模式', [
      '普通模式双方各 3 条命，经典模式双方各 1 条命，挑战模式玩家 1 条命、对手 3 条命。',
      '首次进入自动创建普通模式存档。创建其他存档时可选择模式。每个存档分别记录你的进度和电脑的进度。删除存档需要两次确认。'
    ]],
    ['评分', [
      '百场评分按前 100 场胜负评定。满级评分在首次点满所选的三阶攻击和防御分支时，按当时的累计胜率评定。两项评分评定后固定。',
      '胜率 100% 为 S，90% 及以上为 A，70% 及以上为 B，50% 及以上为 C，低于 50% 为 D。达到多个档位时取最高档。'
    ]],
    ['技能树', [
      '双方分别积累技能点、点亮技能和获得领域。每局开始前可以返还自己已投入的技能点并重新点亮技能。电脑参考上局已公开的技能和被动状态，自行选择本局的技能。',
      '有胜负时，胜者先获得 1 技能点。若此时双方累计获得的技能点相差超过 4 点，累计较少的一方再获得 1 点追赶奖励。',
      '初始技能整组免费点亮。同组技能按从上到下的顺序解锁。',
      '一阶只能投入一个分类，点满后开放二阶。二阶只能投入两个分类，全部点满后开放三阶。',
      '三阶的攻击和防御各选一个分类，点满后按条件自动获得领域。部分分类还有单独的前置技能要求。',
      '重置技能点会返还已经投入的点数，重新来过会清除已点亮的技能并作废已投入的点数。两项操作均保留累计获得的技能点和已评定的评分。'
    ]],
    ['领域与对抗', [
      '获得领域后，对局左下角显示领域卡。达到任一开启条件即可选择，开启回合无敌。己方已有领域期间无法重复开启。',
      '已获得领域后，你也可以累计三次用振刀挡住已开启领域的对手所用的三阶攻击。通过此条件开启时耗气为 0。',
      '双方同回合开启领域时进入领域对抗。双方的领域效果暂时停用。下一次扣命改为打破受击一方的领域，本次伤害免除，另一方恢复领域。'
    ]]
  ];

  function rulesScreen() {
    const content = ruleSections.map(([title, lines], index) => `<details class="rule-section" ${index < 2 ? 'open' : ''}>
      <summary>${title}</summary><ul>${lines.map(line => `<li>${line}</li>`).join('')}</ul></details>`).join('');
    return `<main class="screen">${bar('游戏规则')}<div class="container rules-list">${content}</div></main>`;
  }

  function orderedActive(save) {
    const active = skills.filter(skill => skill.kind !== 'passive');
    const order = new Set([...(save.order || []), ...active.map(skill => skill.id)]);
    return [...order].map(id => skillsById.get(id)).filter(skill => skill && skill.kind !== 'passive');
  }

  function manageScreen() {
    const save = currentSave();
    const passives = manageTab === 'passive';
    const view = passives ? skills.filter(skill => skill.kind === 'passive') : orderedActive(save);
    const items = view.map((skill, index) => {
      const learned = save.learned.includes(skill.id);
      const disabled = save.disabled.includes(skill.id);
      const stateText = learned ? (disabled ? '已禁用' : '已点亮') : '未点亮';
      const up = index ? '' : 'disabled';
      const down = index < view.length - 1 ? '' : 'disabled';
      const label = esc(skill.name);
      return `<article class="manage-item ${learned && !disabled ? '' : 'dim'}" data-card-id="${skill.id}" ${passives ? '' : 'draggable="true"'}>
        ${passives ? `<button type="button" class="icon-button passive-switch ${disabled ? 'is-off' : ''}" data-do="toggle-passive" data-id="${skill.id}" ${learned ? '' : 'disabled'} aria-label="${disabled ? '启用' : '禁用'}${label}" title="${disabled ? '恢复生效' : '禁用被动'}" aria-pressed="${disabled}">⊘</button>` : ''}
        ${cardMarkup(skill, { full: true })}
        <div class="manage-controls">
          <small class="muted" style="margin-right:auto;align-self:center">${stateText}</small>
          ${passives ? '' : `<button class="icon-button" type="button" data-do="order-up" data-id="${skill.id}" aria-label="上移${label}" ${up}>↑</button>
          <button class="icon-button" type="button" data-do="order-down" data-id="${skill.id}" aria-label="下移${label}" ${down}>↓</button>`}
        </div>
      </article>`;
    }).join('');
    return `<main class="screen">${bar('管理技能')}<div class="container">
      <div class="filters" role="tablist" aria-label="技能类型">
        <button class="filter" role="tab" type="button" data-do="active-tab" aria-selected="${!passives}">主动技能</button>
        <button class="filter" role="tab" type="button" data-do="passive-tab" aria-selected="${passives}">被动技能</button>
      </div>
      <p class="muted">${passives ? '点击禁止符号切换已点亮的被动技能。' : '拖动技能卡排序，也可使用卡片下方的上下按钮。'}</p>
      <div class="manage-grid" role="tabpanel" aria-label="${passives ? '被动技能' : '主动技能'}">${items}</div>
    </div></main>`;
  }

  function cardMarkup(card, options = {}) {
    const { action, full = false, domain = false, conceal = false, passiveDisabled } = options;
    const element = action ? 'button' : 'div';
    const free = conceal ? 0 : Number(card.free || 0);
    const stat = (className, name, n) => `<li class="${className}" title="${name}"><span>${name[0]}</span>${esc(n ?? 0)}</li>`;
    const stats = domain ? '' : `<ul class="stats" aria-label="技能数值">
      ${stat('def', '防御力', card.defense)}${stat('atk', '攻击力', card.attack)}${stat('cost', '气消耗', card.cost)}
    </ul>`;
    const effect = card.effect || '无特殊效果';
    const reason = action && card.available === false ? card.reason : '';
    return `<${element} class="card ${free ? 'has-free' : ''} ${card.available === false ? 'unavailable' : ''}"
      ${action ? `type="button" data-do="${action}" data-id="${esc(card.id)}"` : ''}
      title="${esc(card.name + ' — ' + (card.available === false && card.reason ? card.reason + '。' : '') + effect)}">
      ${free ? `<span class="free-badge" title="剩余免费次数">免 ${esc(free)}</span>` : ''}
      <div class="card-face ${domain ? 'domain-face' : ''}">${stats}<strong class="card-name">${esc(card.name)}</strong></div>
      <div class="card-effect ${full ? '' : 'short'}">
        ${reason ? `<strong class="card-restriction">${esc(reason)}</strong>` : ''}
        ${typeof passiveDisabled === 'boolean' ? `<strong class="passive-state ${passiveDisabled ? 'is-disabled' : ''}">${passiveDisabled ? '已停用' : '已启用'}</strong>` : ''}
        <span>${esc(effect)}</span>
      </div>
    </${element}>`;
  }

  function battleScreen() {
    const save = currentSave();
    const player = match.player;
    const mode = modes[save.mode];
    const initialHp = mode.playerHP ?? mode.playerLife;
    const hp = Math.max(0, player.hp);
    const heartCount = Math.max(initialHp, hp);
    const hearts = Array.from({ length: heartCount }, (_, i) =>
      i < hp ? '<span>♥</span>' : '<span class="lost">♡</span>').join('');
    const hand = engine.listSkills(match);
    const handCards = hand.slice(0, 5).map(card => cardMarkup(card, { action: 'inspect-skill' })).join('');
    const owned = engine.listDomains(match);
    const domainCards = owned.map(domain => {
      const caption = domain.inClash ? '对抗中' : domain.active ? '领域生效' : '领域';
      return `<button type="button" class="button ghost domain-button ${domain.available ? 'ready' : ''}" data-do="inspect-domain" data-id="${esc(domain.id)}" ${reveal ? 'disabled' : ''}>${caption}　${esc(domain.name)}</button>`;
    }).join('');
    const handInert = reveal ? 'inert' : '';
    return `<main class="screen battle">
      <header class="battle-hud">
        <div class="hud-left">
          <div class="hud-line">生命 <span class="hearts" aria-label="剩余 ${hp} 条命">${hearts}</span></div>
          <div class="hud-line">气 <span class="qi-value">${Number(player.qi).toFixed(1)}</span></div>
        </div>
        <div class="hud-right">
          <div class="round-pill" title="回合上限 ${engine.roundLimit}">第 ${match.round} 回合</div>
          ${soundButton('ghost battle-audio')}
          <button type="button" class="icon-button" data-do="battle-more">更多</button>
        </div>
      </header>
      <section class="stage" aria-label="对局舞台">
        ${reveal ? revealMarkup() : `<p class="phase">${match.clash ? '领域对抗中 · 请选择技能' : '选择阶段 · 请选择技能'}</p>`}
      </section>
      <section class="hand-zone" aria-label="可用技能" ${handInert}>
        <div class="hand-head">
          <h2>你的技能</h2>
          <div>
            ${roundReport ? '<button type="button" class="icon-button" data-do="round-log">上回合</button>' : ''}
            <button type="button" class="icon-button" data-do="enemy-skills">对手技能</button>
            <button type="button" class="icon-button" data-do="hand-more" ${hand.length > 5 ? '' : 'disabled'}>更多技能</button>
          </div>
        </div>
        <div class="hand">${handCards}</div>
        ${owned.length ? `<aside class="domain-slot" aria-label="领域栏">${domainCards}</aside>` : ''}
      </section>
    </main>`;
  }

  function revealMarkup() {
    const pair = [
      ['你', reveal.playerCard, 'player-reveal', selection?.kind === 'domain'],
      ['对手', reveal.enemyCard, 'enemy-reveal', reveal.enemyCard?.kind === 'domain']
    ].map(([label, card, tone, domain]) => `<div class="${tone}"><strong class="reveal-label">${label}</strong>
      ${card ? cardMarkup(card, { domain, conceal: true }) : '<div class="card">未出牌</div>'}</div>`).join('');
    return `<div class="reveal-stage" aria-live="polite"><div class="reveal-pair">${pair}</div><p class="reveal-result">${esc(roundReport || '结算阶段')}</p></div>`;
  }

  function resultScreen() {
    const win = lastResult === 'win';
    const draw = lastResult === 'draw';
    const drawText = lastDrawReason === 'round-limit' ? `已达 ${engine.roundLimit} 回合` : '双方同时耗尽生命';
    const details = win ? '你赢得本局胜利' : draw ? `${drawText}　·　本局不计入场次` : '电脑赢得本局胜利';
    const reward = lastReward || { playerPoints: 0, opponentPoints: 0, catchupSide: null };
    const awards = [['你', reward.playerPoints, 'player'], ['电脑', reward.opponentPoints, 'enemy']]
      .map(([label, amount, side]) => `<div class="result-award ${amount > 0 ? 'has-award' : ''}">
        <dt>${label}</dt><dd><strong>+${amount}</strong> 技能点
        ${reward.catchupSide === side ? '<span>含 1 点追赶奖励</span>' : ''}</dd>
      </div>`).join('');
    return `<main class="screen result-screen"><div class="result-panel ${draw ? 'draw' : win ? '' : 'loss'}">
      <h1 class="result-word">${draw ? 'Draw' : win ? 'Win' : 'Lose'}</h1>
      <p class="muted">${details}</p>
      <dl class="result-awards" aria-label="本局技能点">${awards}</dl>
      <nav class="menu-actions" aria-label="对局结果">
        ${button('继续游戏', 'start', 'primary')}
        ${button('技能树', 'tree')}
        ${button('回到首页', 'menu')}
      </nav>
    </div></main>`;
  }

  function modal(title, body) {
    dialog.innerHTML = `<header class="modal-head"><h2 id="modal-title">${esc(title)}</h2>
      <button type="button" class="icon-button modal-close" data-do="close" aria-label="关闭">×</button>
    </header>${body}`;
    dialog.setAttribute('aria-labelledby', 'modal-title');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[autofocus]')?.focus();
  }

  function closeModal() {
    if (dialog.open) dialog.close();
  }

  function difficultyPicker(selected) {
    const options = computer.difficulties.map(level => {
      const rate = formatWinRate.format(level.wins / (level.wins + level.losses));
      return `<label class="difficulty-option">
        <input type="radio" name="difficulty" value="${level.id}" ${level.id === selected ? 'checked' : ''}>
        <strong class="difficulty-${level.id}">${esc(level.label)}</strong>
        <span class="difficulty-rate">${esc(rate)}</span>
      </label>`;
    }).join('');
    return `<fieldset class="difficulty-picker" aria-describedby="difficulty-note">
      <legend>难度</legend>
      <div class="difficulty-options">${options}</div>
      <p id="difficulty-note" class="mode-note">以上为各策略在已有 GPT 实战记录中的胜率，平局另计。</p>
    </fieldset>`;
  }

  function newSaveDialog() {
    const options = Object.entries(modes).map(([key]) => `<option value="${esc(key)}">${esc(modeLabel(key))}</option>`).join('');
    modal('新建存档', `<form id="new-save-form">
      <div class="form-row"><label for="save-name">存档名</label><input id="save-name" name="name" placeholder="输入存档名" maxlength="24" required autofocus></div>
      <div class="form-row"><label for="save-mode">模式</label><select id="save-mode" name="mode" aria-describedby="mode-note">${options}</select></div>
      <p class="mode-note" id="mode-note">${modeNotes.normal}</p>
      ${difficultyPicker(computer.difficulty().id)}
      <div class="bottom-actions"><button type="submit" class="button primary">创建</button></div>
    </form>`);
  }

  function editDifficultyDialog(id) {
    const save = state.saves.find(item => item.id === id);
    if (!save) return;
    modal('更改难度', `<form id="difficulty-form" data-id="${esc(save.id)}">
      <p class="mode-note">${esc(save.name)} · ${esc(modeLabel(save.mode))}</p>
      ${difficultyPicker(save.difficulty)}
      <div class="bottom-actions">${button('取消', 'close', 'ghost')}
        <button type="submit" class="button primary">保存难度</button></div>
    </form>`);
    dialog.querySelector('input:checked')?.focus();
  }

  function userDataDialog() {
    pendingUserData = null;
    const connected = userData.isConnected();
    const status = connected ? `已连接 User，存档会自动写入 ${userData.fileName}。`
      : userData.canLink ? '选择《秀》项目内的 User 文件夹，即可自动写入或载入存档。'
      : '请用导出和导入在设备间迁移存档。';
    modal('用户数据', `<p class="help">${esc(status)}</p>
      <div class="bottom-actions user-data-actions">
        ${userData.canLink ? button('选择 User 文件夹', 'choose-user-directory', 'primary') : ''}
        ${button('导出备份', 'export-user-data', 'ghost')}
        ${button('导入备份', 'import-user-data', 'ghost')}
      </div>
      <input type="file" id="user-data-file" accept=".json,application/json" hidden>`);
  }

  function confirmUserData(incoming, handle = null) {
    const imported = normalizeSaves(incoming);
    if (!imported) throw new Error('存档内容无效。');
    pendingUserData = { imported, handle };
    modal('载入用户数据', `<p class="help">载入这份数据后，当前存档列表将替换为文件中的 ${imported.saves.length} 个存档。</p>
      <div class="bottom-actions">
        ${button('取消', 'user-data', 'ghost', 'autofocus')}
        ${button('载入存档', 'load-user-data', 'primary')}
      </div>`);
  }

  async function chooseUserDirectory() {
    if (selectingUserData) return;
    selectingUserData = true;
    try {
      const chosen = await userData.chooseDirectory();
      if (chosen.state) {
        confirmUserData(chosen.state, chosen.handle);
        return;
      }
      userData.connect(chosen.handle);
      await persist();
      userDataDialog();
      if (userData.isConnected()) message('已将存档保存到 User 文件夹。');
    } catch (error) {
      if (error.name === 'AbortError') return;
      message(error instanceof SyntaxError ? 'User 内的存档文件无法解析。' : error.message || '无法访问 User 文件夹。');
    } finally {
      selectingUserData = false;
    }
  }

  function loadUserData() {
    if (!pendingUserData) return;
    const { imported, handle } = pendingUserData;
    pendingUserData = null;
    if (handle) userData.connect(handle);
    state = imported;
    persist();
    go('saves');
    message('已载入用户数据。');
  }

  async function restoreUserDirectory() {
    try {
      const previous = await userData.reconnect();
      if (!previous?.state) return;
      const restored = normalizeSaves(previous.state);
      if (!restored) throw new Error('存档内容无效。');
      state = restored;
      userData.connect(previous.handle);
      persistLocally();
    } catch {
      message('暂时无法读取 User 文件夹，可在「用户数据」中重新连接。');
    }
  }

  function deleteSaveDialog(id, finalStep) {
    const save = state.saves.find(item => item.id === id);
    if (!save) return;
    const label = finalStep ? '确认删除' : '继续删除';
    const text = finalStep
      ? `再次确认删除「${save.name}」。删除后无法恢复。`
      : `删除「${save.name}」会清除该存档中你和电脑的技能进度、评分与对局记录。`;
    modal(finalStep ? '确认删除存档' : '删除存档', `<p class="help">${esc(text)}</p>
      <div class="bottom-actions">${button('取消', 'close', 'ghost', 'autofocus')}
      ${button(label, finalStep ? 'commit-delete' : 'ask-delete', 'danger', `data-id="${esc(id)}"`)}</div>`);
  }

  function deleteSave(id) {
    if (!state.saves.some(save => save.id === id)) return;
    state.saves = state.saves.filter(save => save.id !== id);
    const needsDefault = !state.saves.length;
    if (needsDefault) state.saves.push(makeSave('初始存档', 'normal'));
    if (state.selected === id) state.selected = newestFirst(state.saves)[0].id;
    persist();
    closeModal();
    render();
    message(needsDefault ? '已删除存档并创建新的普通模式存档。' : '存档已删除。');
  }

  function groupDialog(id) {
    const save = currentSave();
    const group = groupsById.get(id);
    if (!group) return;
    const status = engine.treeStatus(save, id);
    const next = typeof status.next === 'string' ? skillsById.get(status.next) : status.next;
    const entries = group.skills.map(skillId => {
      const skill = skillsById.get(skillId);
      const learned = save.learned.includes(skillId);
      const notes = [typeNames[skill.kind]];
      if (skill.kind !== 'passive') notes.push(`防 ${skill.defense}　攻 ${skill.attack}　气 ${skill.cost}`);
      if (skill.prerequisite?.length) notes.push('前置 ' + skill.prerequisite.map(prereq => skillsById.get(prereq)?.name || prereq).join('、'));
      return `<div class="detail-row"><h3>${esc(skill.name)}<span>${learned ? '已点亮' : skill.points + ' 技能点'}</span></h3>
        <p>${esc(notes.join(' · '))}</p>${skill.effect ? `<p>${esc(skill.effect)}</p>` : ''}</div>`;
    }).join('');
    const label = id === 'initial' ? '点亮全部初始技能（0 点）' : `投入技能点${next ? '（' + next.points + ' 点）' : ''}`;
    const hint = status.complete ? '已点亮此分类的全部技能。' : status.reason || (next ? '下一个技能：' + next.name : '');
    modal(group.name, `<p class="help">${esc(hint)}</p><div class="detail-list">${entries}</div>
      <div class="bottom-actions">${button(esc(label), 'unlock', 'primary', `data-id="${id}" ${status.available && !status.complete ? '' : 'disabled'}`)}</div>`);
    if (dialog.scrollHeight > dialog.clientHeight && id === 'initial' && !status.complete) {
      dialog.querySelector('[data-do="unlock"]')?.focus();
      dialog.scrollTop = 0;
    }
  }

  function domainInfo(domain) {
    const progress = domain.routes
      ? `<ul class="domain-routes" aria-label="开启进度">${domain.routes.map(route =>
        `<li class="${route.progress >= route.required ? 'route-ready' : ''}"><span>${esc(route.label)}</span>
          <strong>${Math.min(route.progress, route.required)} / ${route.required}</strong></li>`).join('')}</ul>
        ${domain.available ? `<p class="domain-progress">本次开启消耗 ${domain.cost} 气。</p>` : ''}`
      : '';
    return `<div class="detail-row"><h3>${esc(domain.name)}</h3>
      <p>获得条件　${esc(domain.requirement)}</p><p>开启条件　${esc(domain.conditions)}</p>
      <p>通用开启条件　累计三次用振刀成功防御领域生效中的对手所用的三阶攻击。通过此条件开启时耗气为 0。</p>
      ${progress}
      <p>领域效果　${esc(domain.effect)}</p></div>`;
  }

  function startMatch() {
    const save = currentSave();
    if (!engine.treeStatus(save, 'initial').complete) {
      modal('点亮初始技能', `<p class="help">开始对局前需免费点亮初始技能。</p>
        <div class="bottom-actions">${button('点亮并开始对局', 'unlock-start', 'primary')}</div>`);
      return;
    }
    const opponent = engine.getOpponentSave(save);
    const priorSkills = Array.isArray(save.previousMatchBuild) ? save.previousMatchBuild : groupsById.get('initial').skills;
    const priorDisabled = Array.isArray(save.previousMatchDisabled) ? save.previousMatchDisabled : [];
    computer.allocate(opponent, { mode: save.mode, learned: [...priorSkills], disabled: [...priorDisabled] },
      Math.random, save.difficulty);
    const nextMatch = engine.createMatch(save, Math.random, opponent);
    save.previousMatchBuild = [...nextMatch.player.learned];
    save.previousMatchDisabled = [...nextMatch.player.disabled];
    persist();
    window.clearTimeout(turnTimer);
    match = nextMatch;
    roundReport = '';
    reveal = null;
    selection = null;
    go('battle');
  }

  function inspectCard(kind, id) {
    if (!match || reveal) return;
    const list = kind === 'domain' ? engine.listDomains(match) : engine.listSkills(match);
    const card = list.find(item => item.id === id);
    if (!card) return;
    selection = { kind, id };
    const description = kind === 'domain'
      ? domainInfo({ ...domains.find(domain => domain.id === id), ...card })
      : `<div class="modal-card">${cardMarkup(card, { full: true })}</div>`;
    modal(kind === 'domain' ? '领域详情' : '出牌确认', `${description}
      ${card.reason && !card.available ? `<p class="help">${esc(card.reason)}</p>` : ''}
      <div class="bottom-actions">${button('返回', 'close', 'ghost')}
      ${button(kind === 'domain' ? '开启领域' : '确认出牌', 'play', 'primary', card.available ? '' : 'disabled')}</div>`);
  }

  function playTurn() {
    if (!match || reveal || !selection) return;
    const playedMatch = match;
    const result = engine.resolveTurn(match, selection);
    if (!result.ok) {
      message(result.reason || '这个技能暂时无法使用。');
      return;
    }

    const loss = result.damage || [];
    const recap = [];
    if (loss[0]) recap.push('你失去 1 条命');
    if (loss[1]) recap.push('对手失去 1 条命');
    if (match.clash) recap.push('领域对抗中');
    if (!recap.length) recap.push('本回合无人扣命');
    roundReport = [...recap, ...(result.events || [])].join('　·　');
    reveal = result;
    closeModal();
    render();
    turnTimer = window.setTimeout(() => {
      if (match !== playedMatch) return;
      engine.continueTurn(match);
      if (match.result) {
        completeMatch();
        return;
      }
      reveal = null;
      selection = null;
      render();
    }, 2000);
  }

  function completeMatch(destination = 'result') {
    const save = currentSave();
    const finished = engine.finishMatch(save, match, engine.getOpponentSave(save));
    if (!finished.ok) {
      message(finished.reason);
      return;
    }
    lastResult = finished.result;
    lastReward = finished;
    lastDrawReason = match.drawReason;
    persist();
    match = null;
    reveal = null;
    go(destination);
    audio.outcome(lastResult);
  }

  function reorder(from, to) {
    const save = currentSave();
    const order = orderedActive(save).map(skill => skill.id);
    if (!order.includes(from) || !order.includes(to) || from === to) return;
    const index = order.indexOf(to);
    order.splice(order.indexOf(from), 1);
    order.splice(index, 0, from);
    engine.setSkillOrder(save, order);
    persist();
    render();
  }

  function handle(action, id) {
    const save = currentSave();
    switch (action) {
      case 'enter': audio.unlock(); persist(); go('menu'); break;
      case 'toggle-sound':
        audio.unlock();
        state.soundEnabled = !state.soundEnabled;
        audio.setScene(screen, state.soundEnabled);
        persist();
        render();
        root.querySelector('[data-do="toggle-sound"]')?.focus();
        break;
      case 'menu': case 'saves': case 'rules': case 'manage': go(action); break;
      case 'tree':
        treeReturn = screen === 'prepare' ? 'prepare' : 'menu';
        go('tree');
        break;
      case 'close': closeModal(); break;
      case 'start': case 'prepare':
        engine.getOpponentSave(save);
        persist();
        go('prepare');
        break;
      case 'fight': startMatch(); break;
      case 'prepare-refund':
        modal('重置我的技能点', '<p class="help">返还你已投入的技能点，随后进入技能树重新选择。电脑会自行分配它的技能点。</p>' +
          '<div class="bottom-actions">' + button('取消', 'close', 'ghost') + button('确认并进入技能树', 'prepare-reset', 'primary') + '</div>');
        break;
      case 'prepare-reset':
        engine.resetTree(save, true);
        persist();
        treeReturn = 'prepare';
        go('tree');
        message('技能点已返还。');
        break;
      case 'new-save': newSaveDialog(); break;
      case 'edit-difficulty': editDifficultyDialog(id); break;
      case 'user-data': userDataDialog(); break;
      case 'choose-user-directory': void chooseUserDirectory(); break;
      case 'export-user-data': userData.download(state); break;
      case 'import-user-data': dialog.querySelector('#user-data-file')?.click(); break;
      case 'load-user-data': loadUserData(); break;
      case 'delete-save': deleteSaveDialog(id, false); break;
      case 'ask-delete': deleteSaveDialog(id, true); break;
      case 'commit-delete': deleteSave(id); break;
      case 'switch-save':
        if (!state.saves.some(item => item.id === id)) break;
        state.selected = id;
        persist();
        render();
        message('已切换到「' + currentSave().name + '」。');
        break;
      case 'group': groupDialog(id); break;
      case 'unlock':
      case 'unlock-start': {
        const result = engine.unlock(save, id || 'initial');
        if (!result.ok) { message(result.reason); break; }
        persist();
        if (action === 'unlock-start') { startMatch(); break; }
        render();
        groupDialog(id);
        message('已点亮技能。');
        break;
      }
      case 'owned-domains':
        modal('已获得领域', '<div class="detail-list">' + engine.acquiredDomains(save).map(domainInfo).join('') + '</div>');
        break;
      case 'tree-more':
        modal('技能树设置', `<div class="detail-list">
          ${button('重置技能点', 'ask-refund')}
          ${button('重新来过', 'ask-restart', 'danger')}
        </div>`);
        break;
      case 'ask-refund': case 'ask-restart': {
        const restart = action === 'ask-restart';
        modal(restart ? '重新来过' : '重置技能点', `<p class="help">${restart ? '清除所有已点亮的技能。已投入的技能点作废。' : '清除所有已点亮的技能，并将已投入的点数返还到本存档。'}</p>
          <div class="bottom-actions">${button('取消', 'close', 'ghost')}${button('确认', restart ? 'reset-no-refund' : 'reset-refund', restart ? 'danger' : 'primary')}</div>`);
        break;
      }
      case 'reset-no-refund': case 'reset-refund':
        engine.resetTree(save, action === 'reset-refund');
        persist();
        closeModal();
        render();
        message('技能树已重置。');
        break;
      case 'active-tab': case 'passive-tab':
        manageTab = action === 'active-tab' ? 'active' : 'passive';
        render();
        root.querySelector('[data-do="' + action + '"]')?.focus();
        break;
      case 'toggle-passive':
        if (!save.learned.includes(id) || skillsById.get(id)?.kind !== 'passive') break;
        engine.setPassive(save, id);
        persist();
        render();
        root.querySelector('[data-do="toggle-passive"][data-id="' + id + '"]')?.focus();
        break;
      case 'order-up': case 'order-down': {
        const order = orderedActive(save);
        const index = order.findIndex(skill => skill.id === id);
        const target = order[index + (action === 'order-up' ? -1 : 1)];
        if (index >= 0 && target) reorder(id, target.id);
        root.querySelector('[data-do="' + action + '"][data-id="' + id + '"]')?.focus();
        break;
      }
      case 'hand-more': {
        const hand = engine.listSkills(match).slice(5);
        modal('更多技能', '<div class="card-grid">' + hand.map(card => cardMarkup(card, { action: 'inspect-skill', full: true })).join('') + '</div>');
        break;
      }
      case 'enemy-skills': {
        const cards = match.enemy.learned || [];
        const disabled = new Set(match.enemy.disabled || []);
        const names = new Set(engine.listSkills(match, 'enemy').map(card => card.id));
        cards.forEach(id => names.add(id));
        modal('对手拥有的技能', '<div class="card-grid">' + [...names].map(id => skillsById.get(id)).filter(Boolean)
          .map(card => cardMarkup(card, {
            full: true, conceal: true, passiveDisabled: card.kind === 'passive' ? disabled.has(card.id) : undefined
          })).join('') + '</div>');
        break;
      }
      case 'inspect-skill': inspectCard('skill', id); break;
      case 'inspect-domain': inspectCard('domain', id); break;
      case 'play': playTurn(); break;
      case 'round-log': modal('上回合结算', `<p>${esc(roundReport)}</p>`); break;
      case 'battle-more':
        modal('对局菜单', `<p class="help">中途退出按平局处理，平局不计入对战场次。</p><div class="bottom-actions">
          ${button('继续对局', 'close', 'ghost')}${button('退出游戏', 'abandon', 'danger')}
        </div>`);
        break;
      case 'abandon':
        if (!match) break;
        window.clearTimeout(turnTimer);
        engine.abandonMatch(match);
        if (match.drawReason === 'exit') {
          completeMatch('menu');
          message('本局判为平局，未计入对战场次。');
        } else {
          completeMatch();
        }
        break;
    }
  }

  document.addEventListener('click', event => {
    const control = event.target.closest('[data-do]');
    if (control && !control.disabled) handle(control.dataset.do, control.dataset.id);
  });

  dialog.addEventListener('submit', event => {
    const target = event.target;
    if (target.id !== 'new-save-form' && target.id !== 'difficulty-form') return;
    event.preventDefault();
    const form = new FormData(target);
    if (target.id === 'difficulty-form') {
      const save = state.saves.find(item => item.id === target.dataset.id);
      if (!save) return;
      const level = computer.difficulty(form.get('difficulty'));
      save.difficulty = level.id;
      persist();
      closeModal();
      render();
      root.querySelector(`[data-do="edit-difficulty"][data-id="${CSS.escape(save.id)}"]`)?.focus();
      message(`已设为${level.label}难度，下局生效。`);
      return;
    }
    const name = String(form.get('name') || '').trim();
    if (!name) { message('请输入存档名。'); return; }
    const save = makeSave(name, form.get('mode'), form.get('difficulty'));
    state.saves.unshift(save);
    state.selected = save.id;
    persist();
    closeModal();
    render();
    message('存档已创建。');
  });

  dialog.addEventListener('change', async event => {
    const target = event.target;
    if (target.name === 'mode') dialog.querySelector('#mode-note').textContent = modeNotes[target.value];
    if (target.id !== 'user-data-file' || !target.files?.length) return;
    const file = target.files[0];
    target.value = '';
    try {
      confirmUserData(await userData.read(file));
    } catch {
      message('存档文件无法读取，请选择有效的 JSON 备份。');
    }
  });

  root.addEventListener('dragstart', event => {
    const row = event.target.closest('[draggable="true"]');
    if (!row || !event.dataTransfer) return;
    dragged = row.dataset.cardId;
    event.dataTransfer.setData('text/plain', dragged);
    event.dataTransfer.effectAllowed = 'move';
  });

  root.addEventListener('dragover', event => {
    const row = event.target.closest('[draggable="true"]');
    if (!row || !dragged) return;
    event.preventDefault();
    if (dragTarget !== row) {
      dragTarget?.classList.remove('drag-over');
      row.classList.add('drag-over');
      dragTarget = row;
    }
  });

  root.addEventListener('drop', event => {
    if (!dragged) return;
    event.preventDefault();
    const row = event.target.closest('[draggable="true"]');
    if (row) reorder(dragged, row.dataset.cardId);
    dragTarget?.classList.remove('drag-over');
    dragged = null;
    dragTarget = null;
  });

  root.addEventListener('dragend', () => {
    dragTarget?.classList.remove('drag-over');
    dragged = null;
    dragTarget = null;
  });

  render();
  if (userData.canLink) {
    void restoreUserDirectory().finally(() => {
      storageReady = true;
      render();
    });
  }
})();

