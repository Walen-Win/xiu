(() => {
  "use strict";

  const precision = 10_000_000_000;
  const roundLimit = 300;
  const domainParriesRequired = 3;
  const elbowProgressRequired = 3;
  const opponentMemoryGames = 3;
  const opponentMemoryTurns = 16;
  const normal = { label: "普通模式", playerHP: 3, enemyHP: 3 };
  const classic = { label: "经典模式", playerHP: 1, enemyHP: 1 };
  const challenge = { label: "挑战模式", playerHP: 1, enemyHP: 3 };
  const modes = { normal, classic, challenge };
  const absorbMultipliers = { absorb: 1, doubleAbsorb: 2, tripleAbsorb: 3 };
  const chainTargets = new Set(["absorb", "doubleAbsorb", "tripleAbsorb", "iron", "sun", "moon", "sunMoon", "bigFly"]);

  const catalog = () => globalThis.XIU_DATA;
  const skill = (id) => catalog().skills.find((entry) => entry.id === id);
  const group = (id) => catalog().groups.find((entry) => entry.id === id);
  const domain = (id) => catalog().domains.find((entry) => entry.id === id);
  const fail = (reason) => ({ ok: false, reason });
  const counter = (record, id) => record[id] || 0;
  const addCounter = (record, id, quantity = 1) => { record[id] = counter(record, id) + quantity; };
  const roundQi = (amount) => Math.max(0, Math.round(amount * precision) / precision);
  const changeQi = (actor, amount) => { actor.qi = roundQi(actor.qi + amount); };
  const completeGroup = (save, entry) => entry.skills.every((id) => save.learned.includes(id));

  function createSave(name, mode = "normal") {
    if (!Object.hasOwn(modes, mode)) mode = "normal";
    return {
      id: globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)),
      name: String(name).trim().slice(0, 40) || "新存档",
      mode,
      createdAt: Date.now(),
      points: 0,
      earnedPoints: 0,
      learned: [],
      order: [],
      disabled: [],
      wins: 0,
      losses: 0,
      ratings: { hundred: null, full: null, fullReached: false },
    };
  }

  function getOpponentSave(save) {
    if (!save.opponent) {
      save.opponent = createSave("电脑对手", save.mode);
      unlock(save.opponent, "initial");
    }
    save.opponent.mode = save.mode;
    return save.opponent;
  }

  function spentPoints(save) {
    return save.learned.reduce((total, id) => total + (skill(id)?.points || 0), 0);
  }

  function getEarnedPoints(save) {
    const knownMinimum = Math.max(save.wins, save.points + spentPoints(save));
    if (!Number.isSafeInteger(save.earnedPoints) || save.earnedPoints < knownMinimum) {
      save.earnedPoints = knownMinimum;
    }
    return save.earnedPoints;
  }

  function treeStatus(save, groupId) {
    const entry = group(groupId);
    if (!entry) return { available: false, next: null, reason: "找不到技能分类", complete: false };
    const next = entry.skills.map(skill).find((node) => !save.learned.includes(node.id)) || null;
    if (!next) return { available: false, next, reason: "已全部点亮", complete: true };
    const chosen = (tier, kind) => catalog().groups.filter((node) =>
      node.tier === tier && (!kind || node.kind === kind) && node.skills.some((id) => save.learned.includes(id))
    );
    const limit = entry.tier === 2 ? 2 : 1;
    const current = chosen(entry.tier, entry.kind);
    let reason = "";
    if (entry.tier > 0 && !completeGroup(save, group("initial"))) {
      reason = "请先点亮初始技能";
    } else if (entry.tier === 2 && !chosen(1).some((node) => completeGroup(save, node))) {
      reason = "请先点满一个一阶分类";
    } else if (entry.tier === 3 && chosen(2).filter((node) => completeGroup(save, node)).length < 2) {
      reason = "请先点满两个二阶分类";
    } else if (current.length >= limit && !current.includes(entry)) {
      reason = entry.tier === 3 ? "同类型的三阶分类已选定" : "本阶可投入的技能分类已选满";
    } else {
      const missing = (next.prerequisite || []).filter((id) => !save.learned.includes(id));
      if (missing.length) reason = "需要先点亮" + missing.map((id) => skill(id).name).join("、");
      else if (save.points < next.points) reason = "还需要 " + (next.points - save.points) + " 技能点";
    }
    return { available: !reason, next, reason, complete: false };
  }

  function unlock(save, groupId) {
    const status = treeStatus(save, groupId);
    if (!status.available) return fail(status.reason);
    const before = acquiredDomains(save);
    const learned = group(groupId).tier === 0 ? group(groupId).skills.filter((id) => !save.learned.includes(id)) : [status.next.id];
    save.points -= status.next.points;
    save.learned.push(...learned);
    getRatings(save);
    return { ok: true, learned, domains: acquiredDomains(save).filter((entry) => !before.includes(entry)) };
  }

  function resetTree(save, refund = true) {
    getRatings(save);
    getEarnedPoints(save);
    const spent = spentPoints(save);
    if (refund) save.points += spent;
    save.learned = [];
    save.disabled = [];
    return { ok: true, refunded: refund ? spent : 0 };
  }

  function refundForMatch(save, opponentSave = getOpponentSave(save)) {
    if (save.id === opponentSave.id) return fail("对战双方需要各自独立的档案");
    const player = resetTree(save, true);
    const enemy = resetTree(opponentSave, true);
    unlock(save, "initial");
    unlock(opponentSave, "initial");
    return { ok: true, playerRefunded: player.refunded, opponentRefunded: enemy.refunded };
  }

  function setPassive(save, id, enabled = save.disabled.includes(id)) {
    if (skill(id)?.kind !== "passive" || !save.learned.includes(id)) return fail("请先点亮该被动技能");
    save.disabled = save.disabled.filter((entry) => entry !== id);
    if (!enabled) save.disabled.push(id);
    return { ok: true, enabled };
  }

  function setSkillOrder(save, order) {
    save.order = [...new Set(order.filter((id) => skill(id) && skill(id).kind !== "passive"))];
    return { ok: true };
  }

  function availableSkills(save) {
    return orderedSkills(save.order).filter((entry) => save.learned.includes(entry.id));
  }

  function orderedSkills(order) {
    const active = catalog().skills.filter((entry) => entry.kind !== "passive");
    const preferred = order.map((id) => active.find((entry) => entry.id === id)).filter(Boolean);
    return [...preferred, ...active.filter((entry) => !preferred.includes(entry))];
  }

  function fullTreeLearned(save) {
    const advanced = catalog().groups.filter((entry) => entry.tier === 3 && completeGroup(save, entry));
    return advanced.some((entry) => entry.kind === "attack") && advanced.some((entry) => entry.kind === "defense");
  }

  function acquiredDomains(save) {
    if (!fullTreeLearned(save)) return [];
    return catalog().domains.filter((entry) => entry.needs.every((id) => save.learned.includes(id)));
  }

  function ratingSnapshot(wins, games) {
    const percentage = 100 * wins;
    let grade = "D";
    if (wins === games) grade = "S";
    else if (percentage >= 90 * games) grade = "A";
    else if (percentage >= 70 * games) grade = "B";
    else if (percentage >= 50 * games) grade = "C";
    return { grade, wins, games };
  }

  function getRatings(save) {
    const ratings = save.ratings ||= { hundred: null, full: null, fullReached: false };
    const games = save.wins + save.losses;
    ratings.fullReached = Boolean(ratings.fullReached || ratings.full || fullTreeLearned(save));
    if (!ratings.hundred && games >= 100) ratings.hundred = ratingSnapshot(save.wins, games);
    if (!ratings.full && ratings.fullReached && games > 0) ratings.full = ratingSnapshot(save.wins, games);
    return { hundred: ratings.hundred || null, full: ratings.full || null };
  }

  function copyOpponentGame(game) {
    if (!game || !Object.hasOwn(modes, game.mode) || !["win", "lose"].includes(game.result)
      || !Number.isSafeInteger(game.totalTurns) || !Array.isArray(game.turnPairsOwnThenRival)) return null;
    const pairs = game.turnPairsOwnThenRival.slice(0, opponentMemoryTurns);
    if (!pairs.length || game.totalTurns < pairs.length || pairs.some((pair) =>
      !Array.isArray(pair) || pair.length !== 2 || pair.some((move) => typeof move !== "string"))) return null;
    const ids = (list) => Array.isArray(list) ? list.filter((id) => typeof id === "string") : [];
    return {
      mode: game.mode,
      result: game.result,
      ownBuild: ids(game.ownBuild),
      ownDisabled: ids(game.ownDisabled),
      rivalBuild: ids(game.rivalBuild),
      rivalDisabled: ids(game.rivalDisabled),
      totalTurns: game.totalTurns,
      turnPairsOwnThenRival: pairs.map((pair) => [...pair]),
    };
  }

  function readOpponentHistory(save, opponentSaveId) {
    if (!Array.isArray(save.opponentHistory)) return [];
    return save.opponentHistory.slice(-opponentMemoryGames)
      .filter((game) => game?.opponentSaveId === opponentSaveId)
      .map(copyOpponentGame).filter(Boolean);
  }

  function createActor(save, hp, opponentSaveId) {
    return {
      hp,
      qi: 0,
      learned: [...save.learned],
      order: [...save.order],
      disabled: [...save.disabled],
      opponentHistory: readOpponentHistory(save, opponentSaveId),
      domains: acquiredDomains(save).map((entry) => entry.id),
      domain: null,
      used: {},
      sealed: [],
      free: {},
      truePalmCharges: 0,
      attackStunRound: 0,
      elbowCooldownRound: 0,
      elbowStreak: 0,
      elbowLastCross: false,
      marks: {},
      absorbHits: 0,
      chainHeals: 0,
      domainParries: 0,
      lastSkill: null,
      skillStreak: 0,
    };
  }

  function createMatch(save, rng = Math.random, opponentSave = getOpponentSave(save)) {
    if (opponentSave.id === save.id) throw new Error("对战双方需要各自独立的档案");
    const mode = modes[save.mode] || normal;
    return {
      saveId: save.id,
      opponentSaveId: opponentSave.id,
      mode: save.mode,
      difficulty: save.difficulty,
      round: 1,
      phase: "select",
      player: createActor(save, mode.playerHP, opponentSave.id),
      enemy: createActor(opponentSave, mode.enemyHP, save.id),
      clash: null,
      result: null,
      drawReason: null,
      last: null,
      log: [],
      rng,
      rewarded: false,
    };
  }

  const actorAt = (match, side) => side === "enemy" ? match.enemy : match.player;
  const otherSide = (side) => side === "enemy" ? "player" : "enemy";
  const passive = (actor, id) => actor.learned.includes(id) && !actor.disabled.includes(id);
  const tierThreeAttack = (card) => card.kind === "attack" && (card.tier === 3 || card.attackTier === 3);
  const standardAttack = (card) => card.kind === "attack" && !tierThreeAttack(card) && card.id !== "cross";

  function stats(match, actor, entry) {
    const { id, kind } = entry;
    let { attack, defense, cost } = entry;
    if (id === "xiu") defense += Number(passive(actor, "burst")) + Number(passive(actor, "burstUpgrade1"));
    if (passive(actor, kind === "attack" ? "armorUpgrade" : "armor")) defense += 1;
    if (id === "zhen" && passive(actor, "tigerFormation")) defense += 3;
    if (id === "tiger" && passive(actor, "tigerUpgrade")) cost = 1;
    if (id === "iceFire" && passive(actor, "iceFireUpgrade")) cost -= 5;
    if (id === "thunder" && passive(actor, "thunderUpgrade")) {
      defense += 2;
      attack += 2;
      cost += 2;
    }
    if (actor.domain === "iceRain" && id === "iceRain") {
      defense += 2;
      attack += 2;
    }
    if (actor.domain === "thunder") {
      if (id === "iron") defense += 20;
      if (id === "thunder") cost -= 2;
    }
    if (id === "elbow" && actor.elbowCooldownRound === match.round && actor.domain === "elbow" && !actor.elbowLastCross) cost = 10;
    const baseCost = Math.max(0, cost);
    const absorbed = counter(actor.free, id);
    const free = absorbed + (id === "truePalm" ? actor.truePalmCharges : 0);
    if (absorbed && passive(actor, "python")) attack += 0.5;
    return { attack, defense, cost: free ? 0 : baseCost, baseCost, free };
  }

  function describeSkill(match, actor, entry) {
    const { id, kind } = entry;
    const current = stats(match, actor, entry);
    let reason = "";
    if (match.phase !== "select") reason = "本回合正在结算";
    else if (actor.sealed.includes(id)) reason = "本局被锁链封锁";
    else if (id === "tiger" && actor.lastSkill === id && passive(actor, "tigerUpgrade")) {
      reason = "一气虎熊生效时，虎熊不能连续两回合使用";
    }
    else if (actor.lastSkill === id && actor.skillStreak >= 2 && (id === "bigFly" || (id === "zhen" && passive(actor, "tigerFormation")))) {
      reason = "「" + entry.name + "」已连续使用两个回合，本回合不可再次使用";
    }
    else if (id === "palm" && actor.learned.includes("truePalm")) reason = "已由真如来神掌取代";
    else if (actor.attackStunRound === match.round && (kind === "attack" || id === "elbow")) reason = "本回合受振刀限制";
    else if (id === "elbow" && actor.elbowCooldownRound === match.round && (actor.domain !== "elbow" || actor.elbowLastCross)) reason = "本回合无法连续使用肘";
    else if (id === "truePalm" && !current.free) reason = "真如来神掌使用次数为 0";
    else if (actor.qi < current.cost) reason = "气不足";
    return { ...entry, ...current, available: !reason, reason };
  }

  function listSkills(match, side = "player") {
    const actor = actorAt(match, side);
    return orderedSkills(actor.order)
      .filter((entry) => actor.learned.includes(entry.id) || counter(actor.free, entry.id) > 0)
      .map((entry) => describeSkill(match, actor, entry));
  }

  function domainRoutes(entry, actor, rival) {
    const routes = [];
    if (entry.energy) {
      routes.push({ label: "气", progress: actor.qi, required: entry.energy, cost: entry.energy });
    }
    switch (entry.id) {
      case "iceRain":
        routes.push({ label: "同一技能的标记数", progress: Math.max(0, ...Object.values(actor.marks)), required: 5, cost: 0 });
        break;
      case "thunder":
        routes.push(
          { label: "锁链封锁的技能数", progress: rival.sealed.length, required: 3, cost: 0 },
          { label: "金铁使用次数", progress: counter(actor.used, "iron"), required: 5, cost: 0 },
        );
        break;
      case "elbow":
        routes.push({ label: "肘击进度", progress: actor.elbowStreak, required: elbowProgressRequired, cost: 0 });
        break;
      case "iceFire":
        routes.push({ label: "有效吸收次数", progress: actor.absorbHits, required: 5, cost: 0 });
        break;
    }
    routes.push({ label: "领域振刀次数", progress: actor.domainParries, required: domainParriesRequired, cost: 0 });
    return routes;
  }

  function listDomains(match, side = "player") {
    const actor = actorAt(match, side);
    const rival = actorAt(match, otherSide(side));
    return actor.domains.map((id) => {
      const entry = domain(id);
      const active = actor.domain === id;
      const inClash = Boolean(match.clash);
      const routes = domainRoutes(entry, actor, rival);
      const readyRoutes = routes.filter(route => route.progress >= route.required);
      let reason = "";
      if (match.phase !== "select") reason = "本回合正在结算";
      else if (actor.domain) reason = "领域已经开启";
      else if (inClash) reason = "领域对抗进行中";
      else if (!readyRoutes.length) reason = "达到其中一项条件后即可开启";
      return {
        ...entry, kind: "domain", attack: 0, defense: 0,
        cost: readyRoutes.length ? Math.min(...readyRoutes.map(route => route.cost)) : entry.energy,
        active, inClash, routes, available: !reason, reason,
        alternateReady: actor.domainParries >= domainParriesRequired, parryCount: actor.domainParries,
      };
    });
  }

  function aiWeight(card, lastPlayer, actor) {
    if (card.kind === "domain") return 35;
    if (card.kind === "gather") {
      const gatherWeight = actor.qi < 1 ? 20 : actor.qi < 5 ? 7 : 3;
      const safeGather = (card.id === "iron" || card.id === "sun" || card.id === "sunMoon") ? 6 : 0;
      return gatherWeight + safeGather + (card.gather || 0) * 0.3;
    }
    if (card.kind === "attack") {
      return 2 + Math.min(10, card.attack) * 2 + (lastPlayer?.kind === "gather" ? 8 : 0) + (card.free ? 8 : 0);
    }
    if (card.kind === "defense") {
      const recentCounter = (card.id === "zhen" && lastPlayer?.id === "fly")
        || (card.id === "fly" && lastPlayer?.id === "mark")
        || (card.id === "parry" && lastPlayer && (tierThreeAttack(lastPlayer) || lastPlayer.id === "cross"))
        || (card.id === "block" && lastPlayer?.id === "thunder");
      return 1.8 + (recentCounter ? 10 : 0) + (lastPlayer?.kind === "attack" ? 3 : 0);
    }
    if (absorbMultipliers[card.id]) return lastPlayer?.kind === "gather" ? 9 : 1;
    if (card.id === "elbow") return actor.elbowStreak > 0 ? 15 : 6;
    if (card.id === "na" && ["iron", "chain"].includes(lastPlayer?.id)) return 11;
    return 2;
  }

  function getDecisionView(match, side = "enemy") {
    const mode = modes[match.mode] || normal;
    const enemy = side === "enemy";
    const rival = actorAt(match, otherSide(side));
    const { qi, hp, domain, domains, learned, disabled, domainParries, lastSkill, skillStreak, opponentHistory } = actorAt(match, side);
    const revealed = (fromEnemy) => match.log.map((turn) => {
      const { id, kind, attack, defense, cost, baseCost, gather, tier, attackTier } = fromEnemy ? turn.enemyCard : turn.playerCard;
      return {
        id, kind, attack, defense, cost, baseCost, gather, tier, attackTier,
        free: baseCost > cost, damage: turn.damage[fromEnemy ? 1 : 0],
      };
    });
    return {
      side: enemy ? "enemy" : "player",
      round: match.round,
      mode: match.mode,
      clash: Boolean(match.clash),
      own: {
        qi, hp, initialHp: enemy ? mode.enemyHP : mode.playerHP, domain, domains: [...domains],
        learned: [...learned], disabled: [...disabled], domainParries, lastSkill, skillStreak,
        opponentHistory: (opponentHistory || []).map(copyOpponentGame).filter(Boolean),
      },
      rival: {
        initialHp: enemy ? mode.playerHP : mode.enemyHP,
        knownSkills: rival.learned.map(skill).filter(Boolean).map((entry) => ({ ...entry, prerequisite: [...entry.prerequisite] })),
        disabled: [...rival.disabled],
        revealed: revealed(!enemy),
      },
      ownRevealed: revealed(enemy),
    };
  }

  function chooseEnemy(match) {
    const cards = [
      ...listSkills(match, "enemy").filter((entry) => entry.available),
      ...listDomains(match, "enemy").filter((entry) => entry.available),
    ];
    if (globalThis.XiuAI && cards.length) {
      const choice = globalThis.XiuAI.choose(getDecisionView(match, "enemy"), cards, match.rng, match.difficulty);
      if (cards.includes(choice)) return choice;
    }
    const weights = cards.map((entry) => aiWeight(entry, match.last?.playerCard, match.enemy));
    let roll = Math.min(0.999999999, Math.max(0, match.rng())) * weights.reduce((total, amount) => total + amount, 0);
    return cards.find((entry, index) => (roll -= weights[index]) < 0) || cards[0];
  }

  const selectionKind = (card) => card.kind === "domain" ? "domain" : "skill";
  const who = (index) => index === 0 ? "你" : "对手";
  const gatherMultiplier = (actor) => (passive(actor, "burst") ? 2 : 1) * (passive(actor, "burstUpgrade2") ? 2 : 1);
  const gatherValue = (actor, card) => (card.gather || 0) * gatherMultiplier(actor);

  function canAbsorb(actor, selected, opposite) {
    if (!absorbMultipliers[selected.id] || selectionKind(opposite) === "domain") return false;
    if (actor.domain === "iceFire") return opposite.id !== "block";
    return standardAttack(opposite) || opposite.kind === "gather" || opposite.id === "zhen"
      || (selected.id === "absorb" && opposite.id === "elbow")
      || (selected.id === "doubleAbsorb" && opposite.id === "cross");
  }

  function lethalSpecial(attacker, card, target, opposite) {
    if (selectionKind(card) === "domain" || selectionKind(opposite) === "domain") return false;
    if (card.id === "zhen") return opposite.id === "fly";
    if (card.id === "bo") return opposite.id === "iceFire";
    if (card.id === "na") return opposite.id === "chain" || (opposite.id === "iron" && target.domain !== "thunder");
    if (card.id === "fly") return opposite.id === "mark";
    return false;
  }

  function canParry(card) {
    return tierThreeAttack(card) || card.id === "cross";
  }

  function defenseSpecial(attacker, attack, defender, defense) {
    if (attack.id === "iceRain") {
      if (defense.id === "zhen" && !counter(attacker.marks, "zhen") && attacker.domain !== "iceRain") return true;
    }
    if (attack.id === "thunder" && defense.id === "block") return true;
    if (defense.id === "parry") return canParry(attack);
    if (defense.id === "fly") return attack.kind === "attack" && !tierThreeAttack(attack);
    if (defense.id === "mark" && defender.domain === "iceRain") return attack.kind === "attack";
    if (!standardAttack(attack)) return false;
    if (["iron", "chain", "mark"].includes(defense.id)) return true;
    return (defense.id === "sun" && attack.id !== "dragon") || (defense.id === "sunMoon" && attack.id !== "double");
  }

  function chargeCost(actor, card) {
    const id = selectionKind(card) === "skill" ? card.id : null;
    actor.skillStreak = id === null ? 0 : id === actor.lastSkill ? actor.skillStreak + 1 : 1;
    actor.lastSkill = id;
    if (id !== null) {
      addCounter(actor.used, id);
      if (counter(actor.free, card.id)) {
        addCounter(actor.free, card.id, -1);
        return;
      }
      if (card.id === "truePalm") {
        actor.truePalmCharges -= 1;
        return;
      }
    }
    changeQi(actor, -card.cost);
  }

  function applyDomains(context) {
    const { match, actors, cards, events } = context;
    const chosen = cards.map((card) => selectionKind(card) === "domain");
    if (chosen[0] && chosen[1]) {
      match.clash = cards.map((entry) => entry.id);
      actors.forEach((actor) => { actor.domain = null; });
      events.push("双方同时展开领域，进入领域对抗。");
      return;
    }
    chosen.forEach((isDomain, index) => {
      if (!isDomain) return;
      actors[index].domain = cards[index].id;
      context.wipeQi = cards[index].id === "iceRain";
      events.push(who(index) + "展开领域「" + cards[index].name + "」，本回合免疫伤害。");
    });
  }

  function hit(context, from, to, message) {
    if (context.immune[to] || context.damage[to]) return false;
    context.damage[to] = 1;
    if (message) context.events.push(who(from) + message + (from === to ? "" : "命中" + who(to)) + "。");
    return true;
  }

  function resolveLethalSpecials(context) {
    const { actors, cards, canceled, immune } = context;
    for (const index of [0, 1]) {
      const other = 1 - index;
      const card = cards[index];
      if (canceled[index] || !lethalSpecial(actors[index], card, actors[other], cards[other])) continue;
      if (hit(context, index, other, "以「" + card.name + "」的特殊效果")) {
        if (card.id !== "zhen") {
          immune[index] = true;
          canceled[other] = true;
          context.events.push(who(other) + "的「" + cards[other].name + "」失效。");
        }
      }
    }
    for (const index of [0, 1]) {
      const card = cards[index];
      if (!canceled[index] && absorbMultipliers[card.id] && !canAbsorb(actors[index], card, cards[1 - index])) {
        hit(context, index, index, "没有吸收到可用技能，损失一条生命");
      }
    }
  }

  function resolveAbsorb(context, index) {
    const { actors, cards, events, canceled, blocked } = context;
    const other = 1 - index;
    const actor = actors[index];
    const card = cards[index];
    const opposite = cards[other];
    if (!canAbsorb(actor, card, opposite)) return;
    const multiplier = absorbMultipliers[card.id];
    if (opposite.kind === "gather") {
      changeQi(actor, gatherValue(actors[other], opposite) * multiplier);
      actor.absorbHits += 1;
    } else if (opposite.kind === "attack") {
      if (actor.domain === "iceFire" || opposite.id !== "cross") {
        addCounter(actor.free, opposite.id, actor.domain === "iceFire" ? 1 : multiplier);
        canceled[other] = true;
        if (opposite.id !== "cross") actor.absorbHits += 1;
      } else {
        blocked[index] = true;
      }
    }
    events.push(who(index) + "以「" + card.name + "」吸收了「" + opposite.name + "」。");
  }

  const qualifiesForElbow = (card) => card.kind === "gather" || (card.kind === "attack" && card.id !== "cross");

  function resolveElbow(context, index) {
    const { match, actors, cards, canceled, immune, events } = context;
    const other = 1 - index;
    const actor = actors[index];
    const opposite = cards[other];
    const isGather = opposite.kind === "gather";
    const isAttack = opposite.kind === "attack";
    immune[index] = true;
    actor.elbowLastCross = opposite.id === "cross";
    if (!qualifiesForElbow(opposite)) actor.elbowCooldownRound = match.round + 1;
    if (isGather) {
      canceled[other] = true;
      if (passive(actor, "elbowUpgrade1")) changeQi(actor, gatherValue(actors[other], opposite));
      if (actor.domain === "elbow") actor.truePalmCharges += 1;
      events.push(who(index) + "以「肘」中断了「" + opposite.name + "」集气。");
    }
    if (isAttack) {
      if (passive(actor, "elbowUpgrade2") && opposite.id !== "cross") changeQi(actor, opposite.attack);
      if (actor.learned.includes("truePalm")) actor.truePalmCharges += 1;
    }
  }

  function resolveNonlethalEffects(context) {
    const { match, actors, cards, canceled, events } = context;
    for (const index of [0, 1]) {
      const card = cards[index];
      if (!canceled[index] && absorbMultipliers[card.id]) resolveAbsorb(context, index);
      if (selectionKind(card) === "skill" && card.id === "elbow") {
        const actor = actors[index];
        const before = actor.elbowStreak;
        actor.elbowStreak = qualifiesForElbow(cards[1 - index]) ? Math.min(before + 1, elbowProgressRequired) : 0;
        if (actor.domains.includes("elbow") && actor.elbowStreak !== before) {
          events.push(who(index) + "的肘击开启进度为 " + actor.elbowStreak + " / " + elbowProgressRequired + "。");
        }
        if (!canceled[index]) resolveElbow(context, index);
      }
    }
    const gathered = cards.map((card, index) =>
      !canceled[index] && card.kind === "gather" ? gatherValue(actors[index], card) : 0);
    for (const index of [0, 1]) {
      if (canceled[index] || selectionKind(cards[index]) === "domain") continue;
      const other = 1 - index;
      const actor = actors[index];
      const card = cards[index];
      const target = actors[other];
      const opposite = cards[other];

      if (gathered[index]) changeQi(actor, gathered[index]);

      if (card.id === "parry" && !canceled[other] && canParry(opposite)) {
        if (tierThreeAttack(opposite)) {
          changeQi(actor, 15);
          if (target.domain) {
            actor.domainParries += 1;
            events.push(who(index) + "以振刀抵挡了领域中的三阶攻击。");
          }
        }
        target.attackStunRound = match.round + 1;
      }

      if (card.id === "chain") {
        if (selectionKind(opposite) === "skill" && chainTargets.has(opposite.id) && !target.sealed.includes(opposite.id)) {
          target.sealed.push(opposite.id);
          events.push(who(index) + "以「锁链」封锁了「" + opposite.name + "」。");
        }
        if (passive(actor, "chainUpgrade") && actor.chainHeals < (actor.domain === "thunder" ? 2 : 1)) {
          actor.chainHeals += 1;
          actor.hp += 1;
          events.push(who(index) + "的「锁链升级」恢复了一条生命。");
        }
      }

      if (card.id === "mark" && selectionKind(opposite) === "skill") {
        addCounter(actor.marks, opposite.id);
        if (passive(actor, "markUpgrade") && gathered[other]) {
          changeQi(actor, gathered[other] * gatherMultiplier(actor));
        }
        events.push(who(index) + "标记了「" + opposite.name + "」。");
      }
    }
  }

  function attackOutcome(context, index) {
    const { actors, cards, canceled, immune, blocked } = context;
    const other = 1 - index;
    const attack = cards[index];
    if (canceled[index] || attack.kind !== "attack" || !attack.attack || immune[other]) return "skip";
    const defense = cards[other];
    const bypassCross = attack.id === "cross" && defense.kind !== "attack";
    const bypassIce = attack.id === "iceRain" && actors[index].domain === "iceRain" && ["zhen", "bigFly"].includes(defense.id);
    const defended = !canceled[other] && (blocked[other]
      || defenseSpecial(actors[index], attack, actors[other], defense)
      || (!bypassCross && !bypassIce && attack.attack <= defense.defense));
    return defended ? "blocked" : "hit";
  }

  function settleAttack(context, index, outcome) {
    const { cards, events } = context;
    const other = 1 - index;
    if (outcome === "blocked") {
      events.push(who(other) + "以「" + cards[other].name + "」挡下了「" + cards[index].name + "」。");
    } else if (outcome === "hit") {
      hit(context, index, other, "以「" + cards[index].name + "」");
    }
  }

  function resolveAttacks(context) {
    const [player, enemy] = context.cards;
    const first = player.attack >= enemy.attack ? 0 : 1;
    settleAttack(context, first, attackOutcome(context, first));
    settleAttack(context, 1 - first, attackOutcome(context, 1 - first));
  }

  function settleDamage(context) {
    const { match, actors, damage, events } = context;
    if (match.clash && damage.some(Boolean)) {
      actors.forEach((actor, index) => { actor.domain = damage[index] ? null : match.clash[index]; });
      if (damage[0] && damage[1]) events.push("双方领域同时溃散，生命不受影响。");
      else {
        const loser = damage[0] ? 0 : 1;
        events.push(who(loser) + "的领域溃散，对抗结束，本回合无实际生命损失。");
      }
      match.clash = null;
      return [0, 0];
    }
    actors.forEach((actor, index) => { actor.hp = Math.max(0, actor.hp - damage[index]); });
    return [...damage];
  }

  function validateSelection(match, side, selection) {
    if (!selection || !["skill", "domain"].includes(selection.kind)) return fail("请选择一项技能或领域");
    const offered = selection.kind === "domain" ? listDomains(match, side) : listSkills(match, side);
    const card = offered.find((entry) => entry.id === selection.id);
    return card?.available ? { ok: true, card } : fail(card?.reason || "该技能尚未获得");
  }

  function resolveTurn(match, playerSelection, enemySelection) {
    if (match.phase !== "select") return fail("当前不在选择环节");
    const playerMove = validateSelection(match, "player", playerSelection);
    if (!playerMove.ok) return playerMove;
    const enemyMove = enemySelection === undefined
      ? { ok: true, card: chooseEnemy(match) }
      : validateSelection(match, "enemy", enemySelection);
    if (!enemyMove.ok) return fail("对手选择无效：" + enemyMove.reason);
    const playerCard = playerMove.card;
    const enemyCard = enemyMove.card;
    if (!enemyCard) return fail("对手没有可用行动");

    const actors = [match.player, match.enemy];
    const cards = [playerCard, enemyCard];
    const events = [];
    const context = {
      match, actors, cards, events,
      immune: cards.map((card) => selectionKind(card) === "domain"),
      canceled: [false, false],
      blocked: [false, false],
      damage: [0, 0],
      wipeQi: false,
    };

    match.phase = "resolve";
    cards.forEach((card, index) => chargeCost(actors[index], card));
    applyDomains(context);
    resolveLethalSpecials(context);
    resolveNonlethalEffects(context);
    resolveAttacks(context);
    const damage = settleDamage(context);
    if (context.wipeQi) {
      actors.forEach((actor) => { actor.qi = 0; });
      events.push("「无雨泪冰」使双方的气归零。");
    }
    if (match.round >= roundLimit) {
      match.result = "draw";
      match.drawReason = "round-limit";
      events.push("达到 " + roundLimit + " 回合上限，本局平局。");
    } else if (match.player.hp <= 0 && match.enemy.hp <= 0) {
      match.result = "draw";
      match.drawReason = "simultaneous-ko";
      events.push("双方同回合耗尽生命，本局平局。");
    } else if (match.player.hp <= 0) match.result = "lose";
    else if (match.enemy.hp <= 0) match.result = "win";
    if (!events.length) events.push("双方整备，本回合没有生命损失。");

    const summary = { ok: true, round: match.round, playerCard, enemyCard, events, damage, result: match.result, drawReason: match.drawReason };
    match.last = summary;
    match.log.push(summary);
    return summary;
  }

  function continueTurn(match) {
    if (match.phase === "resolve") {
      if (match.result) match.phase = "ended";
      else {
        match.round += 1;
        match.phase = "select";
      }
    }
    return match;
  }

  function abandonMatch(match) {
    if (match.phase === "ended") return match;
    if (!match.result) {
      match.result = "draw";
      match.drawReason = "exit";
    }
    match.phase = "ended";
    return match;
  }

  function awardPoint(save) {
    const earned = getEarnedPoints(save);
    save.points += 1;
    save.earnedPoints = earned + 1;
  }

  function rememberOpponent(save, opponentSave, match, side, result) {
    if (!match.log?.length) return;
    const actor = actorAt(match, side);
    const rival = actorAt(match, otherSide(side));
    const publicKey = (card) => selectionKind(card) === "domain" ? "domain/" + card.id : card.id;
    const game = {
      opponentSaveId: opponentSave.id,
      mode: match.mode,
      result,
      ownBuild: [...actor.learned],
      ownDisabled: [...actor.disabled],
      rivalBuild: [...rival.learned],
      rivalDisabled: [...rival.disabled],
      totalTurns: match.log.length,
      turnPairsOwnThenRival: match.log.slice(0, opponentMemoryTurns).map(({ playerCard, enemyCard }) => {
        const both = [publicKey(playerCard), publicKey(enemyCard)];
        return side === "enemy" ? both.reverse() : both;
      }),
    };
    const prior = Array.isArray(save.opponentHistory) ? save.opponentHistory : [];
    save.opponentHistory = [...prior.slice(1 - opponentMemoryGames), game];
  }

  function finishMatch(save, match, opponentSave = save.opponent) {
    if (match.saveId !== save.id || !opponentSave || match.opponentSaveId !== opponentSave.id || match.phase !== "ended" || !match.result) {
      return fail("对局尚未结算或存档不匹配");
    }
    const summary = { ok: true, rewarded: false, result: match.result, playerPoints: 0, opponentPoints: 0, catchupSide: null };
    if (match.rewarded) return summary;
    match.rewarded = true;
    if (match.result === "draw") return summary;
    getRatings(save);
    getRatings(opponentSave);
    const playerWon = match.result === "win";
    const winner = playerWon ? save : opponentSave;
    const loser = playerWon ? opponentSave : save;
    awardPoint(winner);
    winner.wins += 1;
    loser.losses += 1;
    winner.lastDecisiveResult = "win";
    loser.lastDecisiveResult = "lose";
    rememberOpponent(save, opponentSave, match, "player", match.result);
    rememberOpponent(opponentSave, save, match, "enemy", playerWon ? "lose" : "win");
    summary[playerWon ? "playerPoints" : "opponentPoints"] += 1;

    const gap = getEarnedPoints(save) - getEarnedPoints(opponentSave);
    if (Math.abs(gap) > 4) {
      const playerBehind = gap < 0;
      summary.catchupSide = playerBehind ? "player" : "enemy";
      awardPoint(playerBehind ? save : opponentSave);
      summary[playerBehind ? "playerPoints" : "opponentPoints"] += 1;
    }
    summary.rewarded = summary.playerPoints > 0;
    getRatings(save);
    getRatings(opponentSave);
    return summary;
  }

  globalThis.XiuEngine = {
    combatRulesRevision: 6, modes, roundLimit, domainParriesRequired, createSave, getOpponentSave, getEarnedPoints, getRatings, treeStatus, unlock,
    resetTree, refundForMatch, setPassive, setSkillOrder, acquiredDomains, availableSkills, createMatch, getDecisionView,
    listSkills, listDomains, resolveTurn, continueTurn, abandonMatch, finishMatch,
  };
})();

