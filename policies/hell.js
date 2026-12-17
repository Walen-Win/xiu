// Frozen strategy source SHA-256 8803da695afd1d9d01916254d40ce4fb3f19de4ab515cc14f3764d4c6d3a4541
globalThis.XiuAI.installPolicy("hell", (globalThis) => {
(() => {
  'use strict';

  // Parameters fitted against simulated opponents in the complete duel engine.
  const trained = [1.6976, 2.5202, 0.14, 0.1069, 0.5007, 0.95, 0.0301, 0.5128, 0.045, 0.1202, 0.3269, 0.0769];
  const absorption = { absorb: 1, doubleAbsorb: 2, tripleAbsorb: 3 };
  const sealable = new Set(['absorb', 'doubleAbsorb', 'tripleAbsorb', 'iron', 'sun', 'moon', 'sunMoon', 'bigFly']);
  const thirdTierAttacks = new Set(['palm', 'iceRain', 'thunder', 'truePalm', 'iceFire']);
  const attack = (card) => card.kind === 'attack';
  const gather = (card) => card.kind === 'gather';
  const domain = (card) => card.kind === 'domain';
  const levelThree = (card) => attack(card) && (card.tier === 3 || card.attackTier === 3 || thirdTierAttacks.has(card.id));
  const standard = (card) => attack(card) && !levelThree(card) && card.id !== 'cross';
  const chip = (card) => card.id === 'cross' || levelThree(card);
  const cost = (card) => card.cost || 0;
  const resource = (card) => card.gather || 0;

  function activeBonus(view, id) {
    return view.own.learned?.includes(id) && !view.own.disabled?.includes(id);
  }

  function wasAbsorbed(absorber, target, activeDomain) {
    if (!absorption[absorber.id] || domain(target)) return false;
    if (activeDomain === 'iceFire') return target.id !== 'block';
    return gather(target) || standard(target) || target.id === 'zhen'
      || (absorber.id === 'absorb' && target.id === 'elbow')
      || (absorber.id === 'doubleAbsorb' && target.id === 'cross');
  }

  function lethal(card, opposing, opposingDomain) {
    if (domain(card) || domain(opposing)) return false;
    switch (card.id) {
      case 'zhen': return opposing.id === 'fly';
      case 'bo': return opposing.id === 'iceFire';
      case 'na': return opposing.id === 'chain' || (opposing.id === 'iron' && opposingDomain !== 'thunder');
      case 'fly': return opposing.id === 'mark';
      default: return false;
    }
  }

  function triesToHit(card, opposing, cardDomain, opposingDomain, markCount) {
    if (!attack(card) || !card.attack || domain(opposing) || opposing.id === 'elbow') return false;
    if (opposing.id === 'parry' && chip(card)) return false;
    if (opposing.id === 'fly' && !levelThree(card)) return false;
    if (opposing.id === 'block' && card.id === 'thunder') return false;
    if (opposing.id === 'mark' && opposingDomain === 'iceRain') return false;
    if (opposing.id === 'zhen' && card.id === 'iceRain' && cardDomain !== 'iceRain' && !markCount) return false;
    if (standard(card) && (['iron', 'chain', 'mark'].includes(opposing.id)
      || (opposing.id === 'sun' && card.id !== 'dragon')
      || (opposing.id === 'sunMoon' && card.id !== 'double'))) return false;
    return (card.id === 'cross' && !attack(opposing))
      || (card.id === 'iceRain' && cardDomain === 'iceRain' && ['zhen', 'bigFly'].includes(opposing.id))
      || card.attack > opposing.defense;
  }

  function matchup(card, opposing, local) {
    const ownLethal = lethal(card, opposing, local.rivalDomain);
    const rivalLethal = lethal(opposing, card, local.ownDomain);
    const ownFrozen = rivalLethal && opposing.id !== 'zhen';
    const rivalFrozen = ownLethal && card.id !== 'zhen';
    const ownAbsorb = !ownFrozen && wasAbsorbed(card, opposing, local.ownDomain);
    const rivalAbsorb = !rivalFrozen && wasAbsorbed(opposing, card, local.rivalDomain);
    const ownCanceled = ownFrozen || (rivalAbsorb && attack(card) && card.id !== 'cross');
    const rivalCanceled = rivalFrozen || (ownAbsorb && attack(opposing) && opposing.id !== 'cross');
    const damage = !ownFrozen && (ownLethal || (!ownCanceled && !rivalLethal
      && !(rivalAbsorb && card.id === 'cross')
      && triesToHit(card, opposing, local.ownDomain, local.rivalDomain, local.ownMarks))
      || (!rivalFrozen && absorption[opposing.id] && !rivalAbsorb));
    const danger = !rivalFrozen && (rivalLethal || (!rivalCanceled && !ownLethal
      && !(ownAbsorb && opposing.id === 'cross')
      && triesToHit(opposing, card, local.rivalDomain, local.ownDomain, local.rivalMarks))
      || (!ownFrozen && absorption[card.id] && !ownAbsorb));
    let ownEnergy = -cost(card);
    let rivalEnergy = -cost(opposing);
    let setup = 0;
    if (!ownCanceled && opposing.id !== 'elbow') ownEnergy += resource(card) * local.ownGatherFactor;
    if (!rivalCanceled && card.id !== 'elbow') rivalEnergy += resource(opposing) * local.rivalGatherFactor;
    if (ownAbsorb) {
      ownEnergy += resource(opposing) * local.rivalGatherFactor * absorption[card.id];
      if (attack(opposing) && opposing.id !== 'cross') setup += 1 + Math.min(6, cost(opposing)) * .25;
    }
    if (rivalAbsorb) {
      rivalEnergy += resource(card) * local.ownGatherFactor * absorption[opposing.id];
      if (attack(card) && card.id !== 'cross') setup -= .9;
    }
    if (!ownFrozen) {
      if (card.id === 'parry' && chip(opposing)) {
        if (levelThree(opposing)) ownEnergy += 15;
        setup += 1.2;
      }
      if (card.id === 'elbow') {
        if (local.elbowGather) ownEnergy += resource(opposing) * local.rivalGatherFactor;
        if (local.elbowAttack && attack(opposing) && opposing.id !== 'cross') ownEnergy += opposing.attack;
        if (gather(opposing) || (attack(opposing) && opposing.id !== 'cross')) setup += local.elbowGoal ? 1.05 : .37;
      }
      if (card.id === 'mark' && opposing.kind !== 'domain' && opposing.id !== 'fly') {
        if (local.markGather) ownEnergy += resource(opposing) * local.rivalGatherFactor * local.ownGatherFactor;
        setup += local.markGoal ? .7 : .17;
      }
      if (card.id === 'chain' && sealable.has(opposing.id)) setup += .65;
      if (card.id === 'chain' && local.chainHeals) setup += 1.5;
      if (card.id === 'iron' && local.thunderGoal && !(opposing.id === 'na')) setup += .15;
      if (domain(card)) setup += domain(opposing) ? 1.3 : 3.4;
    }
    if (opposing.id === 'parry' && levelThree(card)) rivalEnergy += 15;
    if (domain(opposing) && !domain(card)) setup -= 2.3;
    return [Number(Boolean(damage)), Number(Boolean(danger)), ownEnergy, rivalEnergy, setup];
  }

  function learnRival(view) {
    const history = view.rival.revealed || [];
    const ours = view.ownRevealed || [];
    const learned = new Map();
    const pairs = [];
    let qi = 0;
    let hp = view.rival.initialHp;
    let multiplier = 1;
    let domainId = null;
    let lastDamage = 0;
    let maxGather = 0;
    let marks = 0;
    let ownMarks = 0;
    let stuns = 0;
    let freeAttack = null;
    let enemyChainHeal = false;
    for (let index = 0; index < history.length; index += 1) {
      const card = history[index];
      const own = ours[index] || {};
      const before = Math.max(qi, cost(card));
      if (index >= history.length - 18) {
        pairs.push({ card, before, reactedTo: ours[index - 1]?.kind, index });
      }
      const former = learned.get(card.id);
      if (!former || !card.free) learned.set(card.id, card);
      const observedBoost = card.id === 'xiu' && card.defense >= 2 ? 4
        : card.id === 'xiu' && card.defense >= 1 ? 2 : 1;
      multiplier = Math.max(multiplier, observedBoost);
      qi = before - cost(card);
      if (!lethal(own, card, domainId) || own.id === 'zhen') {
        if (own.id !== 'elbow') qi += resource(card) * multiplier;
        if (wasAbsorbed(card, own, domainId)) {
          qi += resource(own) * absorption[card.id];
          if (attack(own)) freeAttack = own;
        }
        if (card.id === 'parry' && levelThree(own)) qi += 15;
        if (card.id === 'elbow' && attack(own) && own.id !== 'cross') qi += (own.attack || 0) * .4;
        if (card.id === 'mark') marks += 1;
        if (card.id === 'chain' && !enemyChainHeal && view.rival.knownSkills.some(c => c.id === 'chainUpgrade')) {
          hp += 1;
          enemyChainHeal = true;
        }
      }
      if (freeAttack && freeAttack.id === card.id && card.free) freeAttack = null;
      if (own.id === 'mark') ownMarks += 1;
      if (domain(card)) domainId = domain(own) ? null : card.id;
      if ((domain(card) && card.id === 'iceRain') || (domain(own) && own.id === 'iceRain')) qi = 0;
      if (card.damage || own.damage) lastDamage = index + 1;
      hp -= card.damage || 0;
      if (gather(card)) maxGather = Math.max(maxGather, resource(card));
      if (own.id === 'parry' && chip(card)) stuns = index + 2;
    }
    return { qi, hp: Math.max(1, hp), multiplier, learned, pairs, domainId, lastDamage,
      maxGather, marks, ownMarks, stunned: stuns === view.round, freeAttack };
  }

  function rivalOptions(view, rival, params) {
    const known = new Map(view.rival.knownSkills.filter((card) => card.kind !== 'passive').map((card) => [card.id, card]));
    for (const [id, revealed] of rival.learned) {
      const original = known.get(id);
      const restoredCost = revealed.baseCost ?? (revealed.free ? original?.cost ?? cost(revealed) : cost(revealed));
      if (revealed.kind !== 'domain' && restoredCost >= 0) known.set(id, { ...original, ...revealed, cost: restoredCost });
    }
    if (rival.freeAttack && !known.has(rival.freeAttack.id)) {
      known.set(rival.freeAttack.id, { ...rival.freeAttack, cost: 0 });
    }
    if (!known.size) known.set('xiu', { id: 'xiu', kind: 'gather', attack: 0, defense: 0, cost: 0, gather: 1 });
    const options = [];
    let weightSum = 0;
    const recentOwnKind = view.ownRevealed?.at(-1)?.kind;
    const maxGather = Math.max(rival.maxGather, ...Array.from(known.values(), resource));
    const priorGuards = view.rival.revealed.slice(-2);
    const previousGuard = priorGuards.at(-1)?.id;
    const poweredZhen = (previousGuard === 'zhen' && view.rival.knownSkills.some(card => card.id === 'tigerFormation')
      && !view.rival.disabled?.includes('tigerFormation'));
    const guardOnCooldown = (poweredZhen || previousGuard === 'bigFly') && priorGuards.length === 2
      && priorGuards.every(card => card.id === previousGuard);
    for (const card of known.values()) {
      if (guardOnCooldown && card.id === previousGuard) continue;
      if (card.kind === 'domain' || (card.id === 'truePalm' && !rival.learned.has(card.id))) continue;
      let prior = .26;
      if (gather(card)) prior = (.6 + resource(card) / Math.max(1, maxGather)) * (rival.qi < 1 ? 1.6 : .9);
      if (attack(card)) prior = .65 + Math.min(8, card.attack) * .10;
      if (card.id === 'zhen' || card.id === 'block' || card.id === 'fly') prior = .62;
      if (card.id === 'elbow' || absorption[card.id]) prior = .85;
      let evidence = 0;
      for (const sample of rival.pairs) {
        if (sample.card.id !== card.id) continue;
        const recency = params[5] ** (view.round - 1 - sample.index - 1);
        const context = Math.abs(sample.before - rival.qi) < 1.01 ? 1.65 : .68;
        const reaction = sample.reactedTo === recentOwnKind ? 1.26 : 1;
        evidence += recency * (context * reaction);
      }
      const effectiveCost = rival.freeAttack?.id === card.id ? 0 : cost(card);
      const ifShort = 1 / (1 + (Math.max(0, effectiveCost - rival.qi) * 4) ** 2);
      const confidence = view.round === 1 && effectiveCost > 0 ? 0 : ifShort;
      const stunPenalty = rival.stunned && (card.kind === 'attack' || card.id === 'elbow') ? .025 : 1;
      const weight = (prior * params[4] + 2.5 * evidence) * confidence * stunPenalty;
      if (weight > 0) {
        weightSum += weight;
        options.push({ card, weight });
      }
    }
    return options.map(({ card, weight }) => ({ card, probability: weight / weightSum }));
  }

  function createPolicy(params) {
    return function choose(view, candidates, rng = Math.random) {
      if (candidates.length < 2) return candidates[0];
      const rival = learnRival(view);
      const local = {
        ownDomain: view.clash ? null : view.own.domain,
        rivalDomain: view.clash ? null : rival.domainId,
        ownMarks: rival.ownMarks,
        rivalMarks: rival.marks,
        ownGatherFactor: (activeBonus(view, 'burst') ? 2 : 1) * (activeBonus(view, 'burstUpgrade2') ? 2 : 1),
        rivalGatherFactor: rival.multiplier,
        elbowGather: activeBonus(view, 'elbowUpgrade1'),
        elbowAttack: activeBonus(view, 'elbowUpgrade2'),
        markGather: activeBonus(view, 'markUpgrade'),
        elbowGoal: view.own.domains?.includes('elbow') && !view.own.domain,
        markGoal: view.own.domains?.includes('iceRain') && !view.own.domain,
        thunderGoal: view.own.domains?.includes('thunder') && !view.own.domain,
        chainHeals: activeBonus(view, 'chainUpgrade') && !(view.ownRevealed || []).some(card => card.id === 'chain'),
      };
      const options = rivalOptions(view, rival, params);
      const qi = view.own.qi;
      const [harmWeight, dangerWeight, resourceWeight, denyWeight, , , reserveWeight, setupWeight,
        temperature, repeatWeight, floorWeight, endWeight] = params;
      const stall = Math.min(1, Math.max(0, (view.round - rival.lastDamage - 8) / 14));
      const seen = (view.ownRevealed || []).slice(-4);
      const maxUsefulCost = Math.max(5, ...(view.own.skills || candidates).map(cost));
      const scale = Math.max(1, maxUsefulCost * .36);
      const resourceCurve = (value) => Math.log1p(Math.max(0, value) / scale);
      const currentValue = resourceCurve(qi);
      const rivalValue = resourceCurve(rival.qi);
      const ownFragile = view.own.hp <= 1;
      const rivalFragile = rival.hp <= 1;
      const scores = [];
      for (const card of candidates) {
        let harm = 0;
        let danger = 0;
        let gain = 0;
        let deny = 0;
        let setup = 0;
        let mutual = 0;
        for (const { card: option, probability } of options) {
          const [hit, hitBack, actualEnergyChange, projectedRivalChange, position] = matchup(card, option, local);
          harm += probability * hit;
          danger += probability * hitBack;
          mutual += probability * hit * hitBack;
          gain += probability * (resourceCurve(qi + actualEnergyChange) - currentValue);
          deny += probability * (rivalValue - resourceCurve(rival.qi + projectedRivalChange));
          setup += probability * position;
        }
        const repeats = seen.filter((previous) => previous.id === card.id).length;
        const highCost = Math.min(qi, cost(card)) / Math.max(1, qi);
        const lowPayoff = harm < .06 && gain < .05 && setup < .05;
        const endBonus = (rivalFragile ? harm : 0) - (ownFragile ? danger : 0);
        const points = harm * (harmWeight + stall * 1.25) - danger * dangerWeight * (1 - stall * .22)
          + endBonus * endWeight + resourceWeight * gain + denyWeight * deny + setup * setupWeight
          - reserveWeight * highCost * (1 - harm)
          - repeatWeight * Math.max(0, repeats - 1) / 3
          - floorWeight * Number(lowPayoff) * (1 + stall)
          + (rivalFragile && ownFragile ? mutual * .1 : 0);
        scores.push(points);
      }
      const best = Math.max(...scores);
      const weights = scores.map((points) => points < best - 1.35 ? 0 : Math.exp((points - best) / (temperature + stall * .09)));
      let dice = rng() * weights.reduce((total, weight) => total + weight, 0);
      for (let index = 0; index < candidates.length; index += 1) {
        dice -= weights[index];
        if (dice < 0) return candidates[index];
      }
      return candidates[scores.indexOf(best)];
    };
  }

  globalThis.XiuAI = { choose: createPolicy(trained) };
  if (typeof module !== 'undefined' && module.exports) module.exports = { createPolicy, trained };
})();


(() => {
  "use strict";

  const previous = globalThis.XiuAI.choose;
  const cards = ["xiu", "zhen", "bo", "dragon", "double", "space", "tiger", "fly", "block", "parry", "na"];
  const known = new Set(cards);
  const indexOf = (id) => cards.indexOf(id);
  const costs = [0, 0, 1, 2, 4, 6, 10, 0, 0, 0, 0];
  const defenses = [0, 4, 1, 2, 4, 6, 10, 0, 4, 0, 0];
  const attacks = [0, 0, 1, 2, 4, 6, 10, 0, 0, 0, 0];
  const category = (index) => index === 0 ? 1 : attacks[index] > 0 ? 2 : index >= 0 ? 3 : 0;
  const tokenWidth = cards.length + 1;
  const coarse = (token) => token ? category(token - 1) : 0;
  const maxQi = 16;
  const width = maxQi + 1;
  const cap = (qi) => Math.min(maxQi, Math.max(0, qi));
  const allowed = Array.from({ length: width }, (_, energy) => cards.map((_, index) => index)
    .filter((index) => costs[index] <= energy));
  const ownAllowed = allowed.map(moves => moves.filter(move => move < 8));
  const harms = cards.map((_, attacker) => cards.map((__, target) =>
    Number((attacker === 1 && target === 7) || (target !== 7 && attacks[attacker] > defenses[target]))));
  const energyAfter = (qi, index) => cap(qi - costs[index] + (index === 0 ? 2 : 0));
  const fixed = (x) => Math.round(2 * x);
  const energyBucket = (qi) => qi === 0 ? 0 : qi < 2 ? 1 : qi < 4 ? 2 : qi < 6 ? 3 : qi < 10 ? 4 : 5;

  function signatures(ownQi, rivalQi, ownHp, rivalHp, lastOwn, lastRival) {
    const available = energyBucket(rivalQi);
    const pair = 6 * energyBucket(ownQi) + available;
    const mine = coarse(lastOwn);
    const theirs = coarse(lastRival);
    const reaction = (pair * 4 + mine) * 4 + theirs;
    return [
      available,
      pair,
      reaction,
      (((Number(ownHp === 1) * 2 + Number(rivalHp === 1)) * 36 + pair) * 4 + mine) * 4 + theirs,
      pair * tokenWidth + lastOwn,
      (pair * tokenWidth + lastOwn) * tokenWidth + lastRival,
    ];
  }

  function accumulate(tables, state, move, weight = 1) {
    const keys = signatures(...state);
    for (let i = 0; i < keys.length; i += 1) {
      const counts = tables[i].get(keys[i]) || new Float64Array(cards.length);
      counts[move] += weight;
      tables[i].set(keys[i], counts);
    }
  }

  function starting() {
    return [0, 0, 3, 3, 0, 0];
  }

  function update(state, a, b, ownDamage, rivalDamage) {
    const [ownQi, rivalQi, ownHp, rivalHp] = state;
    return [energyAfter(ownQi, a), energyAfter(rivalQi, b), ownHp - ownDamage, rivalHp - rivalDamage, a + 1, b + 1];
  }

  const samples = [{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","bo",0,1],["xiu","bo",1,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","bo",0,1],["xiu","bo",1,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","bo",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","fly",0,0],["zhen","block",0,0],["space","zhen",0,1],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["space","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","block",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","fly",0,0],["zhen","fly",0,1],["space","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["space","block",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","block",0,0],["xiu","block",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["space","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","na",0,0],["dragon","block",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","block",0,0],["xiu","xiu",0,0],["space","dragon",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["double","dragon",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["zhen","zhen",0,0],["space","xiu",0,1],["zhen","xiu",0,0],["zhen","block",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","parry",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","block",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["space","block",0,1],["zhen","na",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["double","bo",0,1],["xiu","xiu",0,0],["xiu","bo",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","block",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["space","block",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["space","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","parry",0,0],["zhen","dragon",0,0],["dragon","block",0,0],["xiu","xiu",0,0],["zhen","block",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","dragon",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","na",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["xiu","block",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","zhen",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["zhen","fly",0,1],["space","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["xiu","fly",0,0],["zhen","fly",0,1],["xiu","zhen",0,0],["tiger","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["xiu","fly",0,0],["zhen","fly",0,1],["xiu","zhen",0,0],["tiger","fly",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["space","xiu",0,1],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["double","fly",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","bo",0,0],["xiu","space",1,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","zhen",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["xiu","fly",0,0],["zhen","zhen",0,0],["space","zhen",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["dragon","zhen",0,0],["zhen","space",1,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","fly",0,0],["zhen","space",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["space","zhen",0,1],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","xiu",0,1],["zhen","xiu",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["dragon","bo",0,1],["xiu","bo",1,0],["xiu","zhen",0,0],["xiu","bo",1,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","xiu",0,0],["space","fly",0,0],["fly","xiu",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["fly","zhen",1,0],["xiu","zhen",0,0],["double","block",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["xiu","bo",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["fly","block",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","block",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","bo",0,0],["xiu","bo",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","dragon",1,0],["zhen","dragon",0,0],["dragon","bo",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["fly","block",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["fly","dragon",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["space","block",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["fly","block",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","bo",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","block",0,0],["space","block",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","block",0,0],["space","block",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","space",1,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["space","xiu",0,1],["fly","dragon",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["double","xiu",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["xiu","dragon",1,0],["double","zhen",0,0],["fly","xiu",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["fly","dragon",0,0],["xiu","dragon",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["space","xiu",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","double",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["space","zhen",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["zhen","xiu",0,0],["space","zhen",0,1],["fly","bo",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["xiu","dragon",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":1},{"history":[["xiu","fly",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["space","bo",0,1],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["space","xiu",0,1],["fly","xiu",0,0],["xiu","dragon",1,0],["zhen","bo",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["xiu","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["space","zhen",0,1],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["space","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","space",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["zhen","fly",0,1],["space","fly",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","bo",0,1],["xiu","bo",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["fly","zhen",1,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","zhen",0,0],["space","zhen",0,1],["xiu","dragon",1,0],["zhen","double",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["zhen","fly",0,1],["space","fly",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["block","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["space","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["fly","bo",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["fly","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["space","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["zhen","zhen",0,0],["space","xiu",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","dragon",0,1],["xiu","xiu",0,0],["fly","bo",0,0],["dragon","bo",0,1],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1]],"weight":1},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","dragon",0,1],["xiu","xiu",0,0],["fly","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":1},{"history":[["xiu","xiu",0,0],["dragon","block",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","block",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","block",0,0],["space","fly",0,0],["xiu","bo",1,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","na",0,0],["xiu","block",0,0],["xiu","block",0,0],["space","zhen",0,1],["xiu","xiu",0,0],["xiu","fly",0,0],["xiu","fly",0,0],["space","fly",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","block",0,0],["xiu","bo",1,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["space","bo",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","block",0,0],["xiu","xiu",0,0],["dragon","block",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["space","zhen",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","bo",0,1],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","na",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","block",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","double",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","block",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","block",0,0],["xiu","zhen",0,0],["space","block",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","block",0,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["space","bo",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","block",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","bo",0,0],["bo","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["bo","xiu",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","dragon",1,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","bo",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","dragon",0,0],["bo","xiu",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","bo",0,0],["bo","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["bo","xiu",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","space",1,0],["zhen","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","bo",1,0],["dragon","double",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","fly",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","fly",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","fly",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["tiger","fly",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","zhen",0,0],["space","zhen",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","bo",1,0],["dragon","double",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","bo",1,0],["dragon","double",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","bo",1,0],["dragon","double",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["bo","zhen",0,0],["bo","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["bo","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["space","fly",0,0],["bo","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["zhen","fly",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["bo","zhen",0,0],["bo","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["bo","zhen",0,0],["bo","zhen",0,0],["xiu","fly",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1],["zhen","zhen",0,0],["zhen","fly",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["bo","zhen",0,0],["bo","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["zhen","fly",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["block","xiu",0,0],["block","dragon",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["space","fly",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","dragon",1,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["space","zhen",0,1],["zhen","dragon",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["xiu","fly",0,0],["zhen","xiu",0,0],["double","xiu",0,1],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["block","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["block","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["block","bo",0,0],["block","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["space","zhen",0,1],["block","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["space","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","fly",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","dragon",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["zhen","bo",0,0],["space","xiu",0,1],["fly","zhen",1,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","double",1,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["fly","dragon",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","double",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["double","xiu",0,1],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","bo",0,0],["xiu","dragon",1,0],["double","dragon",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","fly",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["space","xiu",0,1],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","xiu",0,1],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["bo","bo",0,0],["bo","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["space","zhen",0,1],["xiu","bo",1,0],["zhen","bo",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","dragon",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["parry","xiu",0,0],["parry","space",1,0]],"weight":2.4},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["zhen","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","space",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["double","bo",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","zhen",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["xiu","double",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["fly","dragon",0,0],["xiu","double",1,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["fly","bo",0,0],["zhen","zhen",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","dragon",1,0],["dragon","fly",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["space","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["fly","double",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","tiger",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","xiu",0,1],["xiu","zhen",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["fly","space",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","xiu",0,0],["fly","bo",0,0],["xiu","bo",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["bo","dragon",1,0],["bo","dragon",1,0],["xiu","xiu",0,0],["zhen","fly",0,1],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","fly",0,1],["fly","bo",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","dragon",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["double","bo",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","double",1,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["bo","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["zhen","dragon",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["bo","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","zhen",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","zhen",0,1],["xiu","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["double","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["fly","bo",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["zhen","dragon",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","tiger",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["xiu","xiu",0,0],["xiu","bo",1,0],["space","double",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","double",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","fly",0,1],["zhen","dragon",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["bo","xiu",0,1],["bo","dragon",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["fly","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["fly","bo",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["fly","bo",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["zhen","double",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","fly",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","zhen",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","dragon",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["xiu","xiu",0,0],["zhen","space",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","space",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["fly","space",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","zhen",0,1],["xiu","xiu",0,0],["xiu","xiu",0,0],["fly","bo",0,0],["double","xiu",0,1],["zhen","xiu",0,0],["fly","zhen",1,0],["fly","dragon",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","double",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","fly",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["fly","xiu",0,0],["zhen","zhen",0,0],["fly","bo",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["fly","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","dragon",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","double",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","bo",0,1],["zhen","dragon",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","dragon",1,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["bo","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["fly","bo",0,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["zhen","dragon",0,0],["bo","fly",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["bo","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","fly",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["bo","bo",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","xiu",0,1],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["zhen","dragon",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["bo","bo",0,0],["dragon","bo",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["dragon","xiu",0,1],["bo","bo",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["fly","space",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["fly","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["fly","fly",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","fly",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","dragon",1,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["bo","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["xiu","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","dragon",1,0],["bo","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","bo",0,1],["xiu","xiu",0,0],["xiu","double",1,0],["double","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["space","xiu",0,1],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","zhen",0,1],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["fly","zhen",1,0],["xiu","dragon",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","space",1,0],["zhen","dragon",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","xiu",0,1],["fly","xiu",0,0],["fly","xiu",0,0],["xiu","dragon",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","bo",0,1],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["zhen","xiu",0,0],["space","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","zhen",0,0],["xiu","fly",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","double",1,0],["bo","xiu",0,1],["dragon","xiu",0,1],["bo","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["fly","zhen",1,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","double",1,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["fly","space",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","xiu",0,1],["zhen","fly",0,1],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["double","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","zhen",0,1],["xiu","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["space","xiu",0,1],["xiu","zhen",0,0],["xiu","dragon",1,0],["double","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["fly","space",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["bo","xiu",0,1],["dragon","xiu",0,1],["bo","dragon",1,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["double","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","xiu",0,0],["xiu","zhen",0,0],["zhen","fly",0,1],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["double","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["bo","xiu",0,1],["dragon","xiu",0,1],["bo","dragon",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","dragon",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["xiu","bo",1,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["bo","double",1,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","fly",0,1],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["zhen","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["bo","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["fly","zhen",1,0],["dragon","dragon",0,0],["zhen","dragon",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["zhen","zhen",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["double","dragon",0,1],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["bo","zhen",0,0],["bo","xiu",0,1],["zhen","zhen",0,0],["xiu","dragon",1,0],["bo","fly",0,0],["bo","fly",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","xiu",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","double",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","xiu",0,0],["double","xiu",0,1],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["dragon","bo",0,1],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["parry","bo",1,0],["zhen","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["space","fly",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","zhen",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["xiu","xiu",0,0],["double","xiu",0,1],["parry","xiu",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["fly","double",0,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["double","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","double",1,0],["bo","xiu",0,1],["bo","xiu",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["fly","zhen",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["xiu","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","bo",0,1],["xiu","fly",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["xiu","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["double","bo",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","space",1,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","dragon",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["fly","double",0,0],["dragon","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","xiu",0,0],["dragon","bo",0,1],["xiu","bo",1,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","fly",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","fly",0,0],["zhen","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","fly",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","space",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","double",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","double",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["zhen","bo",0,0],["double","bo",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["zhen","zhen",0,0],["double","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","bo",1,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","bo",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","fly",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","double",1,0],["double","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["parry","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["parry","zhen",0,0],["dragon","zhen",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["double","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","fly",0,0],["xiu","dragon",1,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["zhen","xiu",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["zhen","zhen",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["zhen","dragon",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["dragon","double",1,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["zhen","double",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["dragon","bo",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","double",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["space","fly",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["fly","bo",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["space","xiu",0,1],["fly","zhen",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","zhen",0,1],["zhen","dragon",0,0],["zhen","double",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["space","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["double","double",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["double","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","zhen",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["space","fly",0,0],["zhen","xiu",0,0],["fly","zhen",1,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","double",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["space","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","zhen",1,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","space",1,0],["parry","space",1,0]],"weight":4.8},{"history":[["xiu","fly",0,0],["zhen","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","dragon",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["bo","xiu",0,1],["zhen","dragon",0,0],["bo","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["bo","zhen",0,0],["bo","fly",0,0],["xiu","zhen",0,0],["bo","xiu",0,1],["dragon","zhen",0,0],["xiu","dragon",1,0],["dragon","fly",0,0],["bo","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["double","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["zhen","fly",0,1],["zhen","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["parry","xiu",0,0],["parry","double",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","double",1,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["xiu","xiu",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["fly","xiu",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","dragon",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["double","dragon",0,1],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","dragon",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","space",1,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","bo",1,0],["double","zhen",0,0],["xiu","bo",1,0],["xiu","fly",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["zhen","bo",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","double",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["fly","bo",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["xiu","dragon",1,0],["space","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["fly","space",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","dragon",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["double","dragon",0,1],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","bo",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["xiu","zhen",0,0],["double","xiu",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["fly","xiu",0,0],["fly","dragon",0,0],["xiu","bo",1,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["parry","zhen",0,0],["zhen","space",1,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["fly","double",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","space",1,0],["zhen","xiu",0,0],["zhen","double",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["parry","xiu",0,0],["parry","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["dragon","double",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","double",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","bo",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["parry","xiu",0,0],["parry","bo",1,0],["zhen","double",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","zhen",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["fly","dragon",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["parry","zhen",0,0],["fly","dragon",0,0],["xiu","xiu",0,0],["zhen","space",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["parry","zhen",0,0],["parry","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["xiu","xiu",0,0],["double","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["parry","xiu",0,0],["parry","dragon",1,0],["parry","fly",0,0],["zhen","dragon",0,0],["fly","xiu",0,0],["fly","bo",0,0],["fly","xiu",0,0],["xiu","xiu",0,0],["fly","double",0,0],["fly","dragon",0,0],["dragon","double",1,0],["xiu","zhen",0,0],["dragon","bo",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","dragon",0,0],["xiu","xiu",0,0],["zhen","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["zhen","dragon",0,0],["dragon","dragon",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","fly",0,0],["zhen","fly",0,1],["zhen","zhen",0,0],["xiu","bo",1,0],["zhen","bo",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","xiu",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["xiu","double",1,0],["dragon","zhen",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","fly",0,1],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","fly",0,1],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["xiu","zhen",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","fly",0,1],["xiu","double",1,0],["dragon","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","double",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["xiu","dragon",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","space",1,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["dragon","zhen",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","fly",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","bo",0,1],["parry","xiu",0,0],["parry","bo",1,0],["zhen","bo",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","bo",0,1],["fly","space",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["xiu","xiu",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["double","dragon",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","fly",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["double","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","bo",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["parry","bo",1,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["double","bo",0,1],["fly","zhen",1,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["parry","xiu",0,0],["zhen","dragon",0,0],["zhen","fly",0,1],["fly","bo",0,0],["zhen","tiger",1,0]],"weight":4.8},{"history":[["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["space","zhen",0,1],["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["xiu","double",1,0],["bo","xiu",0,1],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["bo","bo",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["parry","dragon",1,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["parry","zhen",0,0],["xiu","double",1,0],["zhen","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["xiu","zhen",0,0],["xiu","zhen",0,0],["xiu","bo",1,0],["space","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["parry","bo",1,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","fly",0,0],["zhen","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","fly",0,0],["zhen","bo",0,0],["double","zhen",0,0],["xiu","bo",1,0],["zhen","zhen",0,0],["zhen","double",0,0],["bo","xiu",0,1],["bo","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","dragon",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["parry","xiu",0,0],["xiu","space",1,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","bo",1,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["zhen","zhen",0,0],["xiu","dragon",1,0],["dragon","xiu",0,1],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["parry","xiu",0,0],["xiu","zhen",0,0],["xiu","fly",0,0],["xiu","dragon",1,0],["space","xiu",0,1],["fly","zhen",1,0],["zhen","bo",0,0],["zhen","double",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","fly",0,1],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","dragon",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["xiu","xiu",0,0],["xiu","dragon",1,0],["space","xiu",0,1],["xiu","xiu",0,0],["fly","double",0,0],["dragon","xiu",0,1],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","zhen",0,0],["xiu","bo",1,0],["dragon","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["parry","bo",1,0],["dragon","fly",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["fly","bo",0,0],["zhen","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1],["fly","bo",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["fly","fly",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["fly","xiu",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["fly","space",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","dragon",0,0],["xiu","bo",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","dragon",1,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","bo",0,1]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","bo",0,1],["xiu","xiu",0,0],["dragon","xiu",0,1],["xiu","zhen",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","bo",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["zhen","space",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","fly",0,0],["xiu","xiu",0,0],["zhen","double",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["zhen","zhen",0,0],["dragon","zhen",0,0],["xiu","bo",1,0],["dragon","zhen",0,0],["zhen","dragon",0,0],["zhen","dragon",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0]],"weight":4.8},{"history":[["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["fly","fly",0,0],["dragon","xiu",0,1],["zhen","bo",0,0],["xiu","xiu",0,0],["dragon","double",1,0],["xiu","xiu",0,0],["dragon","xiu",0,1],["zhen","xiu",0,0],["xiu","zhen",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","space",0,0],["zhen","xiu",0,0],["fly","xiu",0,0],["fly","zhen",1,0],["fly","bo",0,0],["fly","space",0,0],["zhen","xiu",0,0],["zhen","xiu",0,0],["fly","bo",0,0],["fly","bo",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["fly","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","dragon",0,0],["xiu","xiu",0,0],["zhen","dragon",0,0],["dragon","zhen",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","dragon",0,0],["xiu","xiu",0,0],["dragon","zhen",0,0],["zhen","xiu",0,0],["zhen","bo",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["zhen","xiu",0,0],["zhen","zhen",0,0],["fly","zhen",1,0]],"weight":4.8}];
  const aggregate = Array.from({ length: 6 }, () => new Map());
  for (const { history, weight } of samples) {
    const repetitions = new Map();
    let state = starting();
    for (const [rivalName, ownName, rivalDamage, ownDamage] of history) {
      const a = indexOf(ownName);
      const b = indexOf(rivalName);
      if (a < 0 || b < 0) break;
      const context = [...state, b].join(",");
      const count = repetitions.get(context) || 0;
      repetitions.set(context, count + 1);
      accumulate(aggregate, state, b, weight / Math.sqrt(1 + count));
      state = update(state, a, b, ownDamage, rivalDamage);
    }
  }

  function rivalState(view) {
    let qi = 0;
    let hp = view.rival.initialHp;
    let ownQi = 0;
    let ownHp = view.own.initialHp;
    let lastOwn = 0;
    let lastRival = 0;
    const habits = Array.from({ length: 6 }, () => new Map());
    const count = view.rival.revealed.length;
    for (const [i, card] of view.rival.revealed.entries()) {
      const ownCard = view.ownRevealed[i];
      const move = indexOf(card.id);
      const ownMove = indexOf(ownCard.id);
      if (move < 0 || ownMove < 0) return null;
      if (i >= count - 16) accumulate(habits, [cap(ownQi), cap(qi), ownHp, hp, lastOwn, lastRival], move, 0.92 ** (count - i - 1));
      qi += (move === 0 ? 2 : 0) - fixed(card.cost);
      ownQi += (ownMove === 0 ? 2 : 0) - fixed(ownCard.cost);
      hp -= card.damage;
      ownHp -= ownCard.damage;
      lastOwn = ownMove + 1;
      lastRival = move + 1;
    }
    return { qi: cap(qi), hp, lastOwn, lastRival, habits };
  }

  function distribution(state, habits) {
    const [q, r, hp, rivalHp, lastOwn, lastRival] = state;
    const options = allowed[r];
    const probs = options.map((move) => {
      if (move === 0) return r < 4 ? 3 : 1.25;
      if (move === 1) return q < 6 ? 1.4 : .8;
      if (move === 7) return q >= 6 ? 1.55 : q >= 1 ? .5 : .25;
      if (move >= 8) return move === 8 ? .12 : .025;
      return q === 0 ? 1.6 : .85;
    });
    const total = probs.reduce((sum, weight) => sum + weight);
    for (let j = 0; j < probs.length; j += 1) probs[j] /= total;
    const keys = signatures(q, r, hp, rivalHp, lastOwn, lastRival);
    for (let i = 0; i < keys.length; i += 1) {
      const population = aggregate[i].get(keys[i]);
      const recent = habits[i].get(keys[i]);
      if (!population && !recent) continue;
      const counts = options.map((move) => (population?.[move] || 0) + 2.4 * (recent?.[move] || 0));
      const evidence = counts.reduce((sum, count) => sum + count, 0);
      if (evidence === 0) continue;
      const ratio = [0.26, 0.52, 0.59, 0.44, 0.63, 0.54][i] * evidence / (evidence + [10, 6, 4, 4, 4, 3][i]);
      for (let j = 0; j < probs.length; j += 1) probs[j] += ratio * (counts[j] / evidence - probs[j]);
    }
    return [options, probs];
  }

  function staticValue(q, r, hp, rivalHp) {
    if (hp <= 0 || rivalHp <= 0) return hp > 0 ? 1 : rivalHp > 0 ? -1 : 0;
    const money = (qi) => Math.log1p(qi * .35) * .085 + Number(qi >= 6) * .029;
    return (hp - rivalHp) * .24 + money(q) - money(r)
      + (hp < 2 ? -.06 : 0) + (rivalHp < 2 ? .06 : 0);
  }

  function evaluate(start, habits, rootActions, depth) {
    const memo = new Map();
    const terminalMemo = new Map();
    const keyOf = (q, r, hp, rivalHp, lastOwn, lastRival) =>
      ((((q * width + r) * 3 + hp - 1) * 3 + rivalHp - 1) * tokenWidth + lastOwn) * tokenWidth + lastRival;
    const discount = .96;
    function nextValue(q, r, hp, rivalHp, a, b, remaining) {
      const oq = energyAfter(q, a);
      const rq = energyAfter(r, b);
      const oh = hp - harms[b][a];
      const rh = rivalHp - harms[a][b];
      if (oh <= 0 || rh <= 0) return staticValue(oq, rq, oh, rh);
      if (remaining === 1) {
        const key = (((oq * width + rq) * 3 + oh - 1) * 3 + rh - 1);
        let value = terminalMemo.get(key);
        if (value === undefined) {
          value = staticValue(oq, rq, oh, rh);
          terminalMemo.set(key, value);
        }
        return value;
      }
      return discount * calculate(oq, rq, oh, rh, a + 1, b + 1, remaining - 1);
    }
    function row(q, r, hp, rivalHp, a, options, probabilities, remaining) {
      let average = 0;
      let risk = 0;
      for (let j = 0; j < options.length; j += 1) {
        const result = nextValue(q, r, hp, rivalHp, a, options[j], remaining);
        average += probabilities[j] * result;
        if (harms[options[j]][a] && !harms[a][options[j]]) risk += probabilities[j];
      }
      return average - (hp === 1 ? .10 : .045) * risk;
    }
    function calculate(q, r, hp, rivalHp, lastOwn, lastRival, remaining) {
      const key = keyOf(q, r, hp, rivalHp, lastOwn, lastRival) * 8 + remaining;
      if (memo.has(key)) return memo.get(key);
      const [options, probabilities] = distribution([q, r, hp, rivalHp, lastOwn, lastRival], habits);
      let best = -Infinity;
      for (const a of ownAllowed[q]) best = Math.max(best, row(q, r, hp, rivalHp, a, options, probabilities, remaining));
      memo.set(key, best);
      return best;
    }
    const [q, r, hp, rivalHp] = start;
    const [options, probabilities] = distribution(start, habits);
    return rootActions.map((a) => row(q, r, hp, rivalHp, a, options, probabilities, depth));
  }

  globalThis.XiuAI.choose = (view, candidates, rng) => {
    if (view.mode !== "normal" || view.own.learned.some((id) => !known.has(id))
      || view.rival.knownSkills.some((card) => !known.has(card.id))) return previous(view, candidates, rng);
    const legalActions = candidates.map((card) => cards.indexOf(card.id)).filter((action) => action >= 0 && action < 8);
    const rival = rivalState(view);
    if (legalActions.length === 0 || !rival) return previous(view, candidates, rng);
    const lowThreatLastLife = view.own.hp === 1 && rival.qi < 6;
    const safeActions = lowThreatLastLife
      ? legalActions.filter((action) => allowed[rival.qi].every((move) => harms[move][action] === 0))
      : [];
    const actions = safeActions.length ? safeActions : legalActions;
    const start = [cap(fixed(view.own.qi)), rival.qi, view.own.hp, rival.hp, rival.lastOwn, rival.lastRival];
    const horizon = Math.min(5, 300 - view.round + 1);
    if (horizon < 2) return previous(view, candidates, rng);
    const ownLast = view.ownRevealed.at(-1);
    const recentFlyHits = view.ownRevealed.slice(-4).reduce((count, card, index, trail) => {
      const opponent = view.rival.revealed[view.rival.revealed.length - trail.length + index];
      return count + Number(card.id === "fly" && opponent?.id === "zhen" && card.damage > 0) * (.7 ** (trail.length - index - 1));
    }, 0);
    const flyCounters = view.ownRevealed.reduce((total, card, index) => {
      const counter = card.id === "fly" && view.rival.revealed[index]?.id === "zhen" && card.damage > 0;
      return total + Number(counter) * .94 ** (view.ownRevealed.length - index - 1);
    }, 0);
    const flyRisk = (.21 * recentFlyHits + .20 * Math.min(1.5, flyCounters) + (ownLast?.id === "fly" ? .05 : 0)) * (rival.qi >= 6 ? .85 : 1);
    const chargeBonus = start[0] <= 2 && rival.qi < 1 ? .14 : 0;
    const values = evaluate(start, rival.habits, actions, horizon).map((value, index) => {
      if (actions[index] === 7) return value - flyRisk;
      if (actions[index] === 0) return value + chargeBonus;
      return value;
    });
    const top = Math.max(...values);
    const weights = values.map((value) => Math.exp((value - top) / (view.own.hp === 1 ? .065 : .075)));
    let chance = rng() * weights.reduce((sum, weight) => sum + weight);
    const index = weights.findIndex((weight) => (chance -= weight) < 0);
    const picked = cards[actions[index < 0 ? values.indexOf(top) : index]];
    return candidates.find((candidate) => candidate.id === picked);
  };
})();


(() => {
  "use strict";

  const earlierPolicy = globalThis.XiuAI.choose;
  const initialBuild = ["initial"];
  const fourPointElbowCounter = ["initial", "armor", "elbow", "tiger", "bigFly", "palm"];
  const midPointElbowCounter = ["initial", "armor", "tiger", "elbow", "bigFly", "palm"];
  const defaultBuild = ["initial", "burst", "tiger", "cross", "bigFly", "iceFire"];
  const burstMirrorBuild = ["initial", "burst", "tiger", "iceRainPrep", "bigFly", "iceFire"];
  const antiAbsorbBuild = ["initial", "armor", "elbow", "tiger", "bigFly", "palm"];
  const solarCrossBuild = ["initial", "burst", "cross", "iceRainPrep", "sunMoon", "iceRain"];
  const absorptionBuild = ["initial", "absorb", "python", "cross", "iceFire", "sunMoon"];
  const ironBuild = ["initial", "iron", "tiger", "cross", "sunMoon", "thunder"];
  const elbowBuild = ["initial", "armor", "elbow", "cross", "sunMoon", "palm"];
  const guardElbowBuild = ["initial", "armor", "elbow", "cross", "bigFly", "palm"];
  const vulnerableGather = new Set(["sunMoon", "sun", "moon"]);
  const gatherCards = new Set(["xiu", "iron", "sunMoon", "sun", "moon"]);
  const highAttack = new Set(["iceFire", "iceRain", "thunder", "truePalm"]);
  const counterableStances = new Set(["bigFly", "zhen", "fly", "block", "parry", "iron", "chain"]);
  const specialCounters = { iceFire: "bo", fly: "zhen", iron: "na", chain: "na", mark: "fly" };
  const sealedValue = { sunMoon: 0.24, bigFly: 0.22, tripleAbsorb: 0.17, iron: 0.15, sun: 0.12, moon: 0.09 };
  const learnedReplies = {"resource":-0.02079,"deny":0.09687,"gather":-0.83538,"setup":0.28494,"defense":0.49577,"id/xiu":-0.30839,"own/solar/xiu":-0.0469,"rival/other/xiu":-0.0487,"qi/low/xiu":0.03019,"rivalQi/low/xiu":0.04263,"hit":1.31418,"id/zhen":-0.43237,"own/solar/zhen":-0.08114,"rival/other/zhen":-0.00585,"qi/low/zhen":-0.37803,"rivalQi/low/zhen":-0.28414,"id/na":-0.58216,"own/solar/na":-0.08237,"rival/other/na":-0.09062,"qi/low/na":0.05577,"rivalQi/low/na":0.05396,"id/parry":0.6014,"own/solar/parry":0.07723,"rival/other/parry":-0.22134,"qi/low/parry":-0.09961,"rivalQi/low/parry":-0.68517,"risk":-0.68908,"riskMax":-0.5811,"id/fly":-0.25873,"own/solar/fly":-0.04848,"rival/other/fly":-0.062,"qi/low/fly":-0.19267,"rivalQi/low/fly":-0.01956,"id/block":-0.43798,"own/solar/block":-0.06824,"rival/other/block":-0.08528,"qi/low/block":-0.2379,"rivalQi/low/block":-0.11989,"id/moon":-0.65157,"own/solar/moon":-0.0631,"rival/other/moon":-0.05772,"qi/low/moon":-0.24104,"rivalQi/low/moon":-0.18963,"id/sun":-0.29143,"own/solar/sun":-0.0705,"rival/other/sun":-0.07265,"qi/low/sun":-0.18391,"rivalQi/low/sun":-0.22951,"learned":0.68235,"id/sunMoon":0.10309,"own/solar/sunMoon":0.2415,"rival/other/sunMoon":0.30341,"qi/low/sunMoon":0.47153,"rivalQi/low/sunMoon":0.294,"qi/rich/xiu":-0.19126,"rivalQi/small/xiu":-0.04985,"after/xiu/xiu":-0.01207,"afterKind/gather/xiu":-0.03754,"prev/sunMoon/xiu":-0.01248,"rivalQi/small/zhen":-0.02737,"after/xiu/zhen":-0.02766,"afterKind/gather/zhen":-0.0809,"prev/sunMoon/zhen":-0.03086,"attack":-0.14219,"qigate":0.57998,"strength":0.53086,"id/bo":-0.05502,"own/solar/bo":0.36709,"rival/other/bo":-0.0815,"qi/rich/bo":0.15191,"rivalQi/small/bo":-0.10483,"after/xiu/bo":-0.02203,"afterKind/gather/bo":0.22266,"prev/sunMoon/bo":0.03197,"id/dragon":-0.64402,"own/solar/dragon":-0.04698,"rival/other/dragon":-0.0618,"qi/rich/dragon":-0.32918,"rivalQi/small/dragon":-0.08116,"after/xiu/dragon":-0.01688,"afterKind/gather/dragon":-0.06927,"prev/sunMoon/dragon":-0.03924,"id/double":-0.34112,"own/solar/double":-0.06902,"rival/other/double":-0.102,"qi/rich/double":-0.02632,"rivalQi/small/double":-0.08903,"after/xiu/double":-0.03183,"afterKind/gather/double":-0.11219,"prev/sunMoon/double":-0.06499,"id/space":-0.7384,"own/solar/space":-0.0706,"rival/other/space":-0.12844,"qi/rich/space":-0.41246,"rivalQi/small/space":-0.09878,"after/xiu/space":-0.03313,"afterKind/gather/space":-0.07573,"prev/sunMoon/space":-0.05256,"id/tiger":0.49676,"own/solar/tiger":-0.06957,"rival/other/tiger":0.16415,"qi/rich/tiger":0.30273,"rivalQi/small/tiger":0.24133,"after/xiu/tiger":0.06236,"afterKind/gather/tiger":-0.15406,"prev/sunMoon/tiger":0.05926,"qi/rich/na":-0.34755,"rivalQi/small/na":-0.08729,"after/xiu/na":-0.02217,"afterKind/gather/na":-0.07918,"prev/sunMoon/na":-0.02641,"qi/rich/parry":0.43908,"rivalQi/small/parry":-0.06695,"after/xiu/parry":-0.06908,"afterKind/gather/parry":0.66382,"prev/sunMoon/parry":0.19842,"qi/rich/fly":0.067,"rivalQi/small/fly":-0.01963,"after/xiu/fly":-0.01679,"afterKind/gather/fly":-0.08656,"prev/sunMoon/fly":-0.03415,"qi/rich/block":-0.05956,"rivalQi/small/block":0.09924,"after/xiu/block":-0.02124,"afterKind/gather/block":-0.0702,"prev/sunMoon/block":-0.02707,"id/cross":0.07176,"own/solar/cross":-0.14838,"rival/other/cross":0.01239,"qi/rich/cross":0.0993,"rivalQi/small/cross":0.02256,"after/xiu/cross":-0.25308,"afterKind/gather/cross":-0.12246,"prev/sunMoon/cross":-0.05649,"qi/rich/moon":-0.17742,"rivalQi/small/moon":-0.04583,"after/xiu/moon":-0.01396,"afterKind/gather/moon":-0.04021,"prev/sunMoon/moon":-0.0137,"qi/rich/sun":-0.06028,"rivalQi/small/sun":0.01304,"after/xiu/sun":-0.023,"afterKind/gather/sun":-0.05868,"prev/sunMoon/sun":-0.02116,"qi/rich/sunMoon":-0.56284,"rivalQi/small/sunMoon":0.1046,"after/xiu/sunMoon":0.15222,"afterKind/gather/sunMoon":-0.10717,"prev/sunMoon/sunMoon":-0.10565,"id/iceFire":-0.10625,"own/solar/iceFire":0.17947,"qi/rich/iceFire":0.00793,"rivalQi/small/iceFire":0.05101,"after/xiu/iceFire":-0.11363,"afterKind/gather/iceFire":-0.10493,"prev/sunMoon/iceFire":0.02291,"after/tiger/xiu":-0.03659,"afterKind/attack/xiu":-0.08978,"prev/tiger/xiu":0.06855,"after/tiger/zhen":-0.08081,"afterKind/attack/zhen":-0.13938,"prev/tiger/zhen":0.21275,"afterKind/attack/bo":-0.08367,"prev/tiger/bo":-0.0645,"after/tiger/dragon":-0.07593,"afterKind/attack/dragon":-0.19013,"prev/tiger/dragon":-0.04265,"after/tiger/double":-0.04462,"afterKind/attack/double":0.09665,"prev/tiger/double":-0.07858,"after/tiger/space":-0.09596,"afterKind/attack/space":-0.22064,"prev/tiger/space":-0.05711,"change":-0.23141,"after/tiger/tiger":-0.22304,"afterKind/attack/tiger":0.10199,"prev/tiger/tiger":-0.16283,"after/tiger/na":-0.08343,"afterKind/attack/na":-0.17686,"prev/tiger/na":-0.03779,"after/tiger/parry":-0.13008,"afterKind/attack/parry":0.17261,"prev/tiger/parry":0.25295,"after/tiger/fly":-0.10763,"afterKind/attack/fly":-0.2013,"prev/tiger/fly":-0.06224,"after/tiger/block":-0.06659,"afterKind/attack/block":-0.17002,"prev/tiger/block":-0.03969,"after/tiger/cross":-0.10049,"afterKind/attack/cross":-0.05523,"prev/tiger/cross":0.12781,"after/tiger/moon":-0.03689,"afterKind/attack/moon":-0.08954,"prev/tiger/moon":-0.01929,"after/tiger/sun":-0.07594,"afterKind/attack/sun":-0.03142,"prev/tiger/sun":-0.03692,"after/tiger/sunMoon":0.1729,"afterKind/attack/sunMoon":-0.01202,"prev/tiger/sunMoon":0.25745,"after/tiger/iceFire":0.00634,"afterKind/attack/iceFire":0.054,"prev/tiger/iceFire":-0.01591,"prev/iceFire/xiu":-0.01104,"prev/iceFire/zhen":-0.02135,"rivalQi/low/bo":-0.14941,"prev/iceFire/bo":0.25115,"rivalQi/low/dragon":-0.10677,"prev/iceFire/dragon":-0.01692,"rivalQi/low/double":-0.05007,"prev/iceFire/double":-0.0379,"rivalQi/low/space":-0.13384,"prev/iceFire/space":-0.02421,"rivalQi/low/tiger":-0.30843,"prev/iceFire/tiger":-0.08712,"prev/iceFire/na":-0.02926,"prev/iceFire/parry":0.27593,"prev/iceFire/fly":-0.01718,"prev/iceFire/block":-0.01946,"rivalQi/low/cross":0.17852,"prev/iceFire/cross":0.04299,"prev/iceFire/moon":-0.01376,"prev/iceFire/sun":-0.01676,"prev/iceFire/sunMoon":-0.07165,"rivalQi/low/iceFire":0.07292,"prev/iceFire/iceFire":-0.26538,"after/bigFly/xiu":-0.01028,"afterKind/defense/xiu":-0.03783,"prev/cross/xiu":-0.04882,"finish":0.7331,"after/bigFly/zhen":-0.02694,"afterKind/defense/zhen":0.21329,"prev/cross/zhen":-0.06689,"after/bigFly/bo":-0.03021,"afterKind/defense/bo":-0.09802,"after/bigFly/dragon":-0.02207,"afterKind/defense/dragon":-0.06592,"prev/cross/dragon":-0.06437,"after/bigFly/double":-0.03296,"afterKind/defense/double":-0.10998,"prev/cross/double":-0.09968,"after/bigFly/space":-0.04301,"afterKind/defense/space":-0.09425,"prev/cross/space":-0.07138,"after/bigFly/tiger":-0.02532,"afterKind/defense/tiger":0.22436,"prev/cross/tiger":0.41656,"after/bigFly/na":-0.01949,"afterKind/defense/na":-0.19205,"prev/cross/na":-0.1004,"after/bigFly/parry":-0.07123,"afterKind/defense/parry":-0.46858,"prev/cross/parry":0.17914,"after/bigFly/fly":-0.01152,"afterKind/defense/fly":0.23469,"prev/cross/fly":-0.01344,"after/bigFly/block":-0.01892,"afterKind/defense/block":0.07145,"prev/cross/block":0.10732,"after/bigFly/cross":0.17142,"afterKind/defense/cross":0.12415,"prev/cross/cross":-0.30587,"after/bigFly/moon":-0.01231,"afterKind/defense/moon":-0.09608,"prev/cross/moon":-0.04756,"after/bigFly/sun":-0.01299,"afterKind/defense/sun":0.11532,"prev/cross/sun":-0.0838,"after/bigFly/sunMoon":0.17289,"afterKind/defense/sunMoon":-0.0577,"prev/cross/sunMoon":0.04762,"after/bigFly/iceFire":0.09969,"afterKind/defense/iceFire":-0.01069,"prev/cross/iceFire":0.01151,"qi/ready/xiu":-0.02652,"qi/ready/zhen":0.05041,"qi/ready/bo":-0.09992,"qi/ready/dragon":-0.08038,"qi/ready/double":-0.14167,"qi/ready/space":-0.11002,"qi/ready/tiger":-0.05536,"qi/ready/na":-0.07096,"qi/ready/parry":0.237,"qi/ready/fly":-0.07118,"qi/ready/block":-0.05763,"qi/ready/cross":-0.04548,"qi/ready/moon":-0.02852,"qi/ready/sun":-0.044,"qi/ready/sunMoon":0.02619,"qi/ready/iceFire":-0.08761,"own/elbow/xiu":-0.01365,"own/elbow/zhen":0.06798,"own/elbow/na":-0.31724,"own/elbow/fly":0.17082,"id/elbow":0.6684,"own/elbow/elbow":0.6684,"rival/other/elbow":0.2309,"qi/low/elbow":0.35313,"rivalQi/low/elbow":-0.049,"enemyPriorGatherMaybe":0.25067,"own/elbow/moon":-0.32251,"own/elbow/sun":-0.03754,"own/elbow/sunMoon":-0.33643,"own/elbow/bo":-0.20915,"own/elbow/dragon":-0.35392,"own/elbow/double":0.05747,"own/elbow/space":-0.41157,"own/elbow/tiger":0.12344,"qi/rich/elbow":0.01803,"rivalQi/small/elbow":-0.06522,"after/xiu/elbow":0.19961,"afterKind/gather/elbow":0.13846,"prev/sunMoon/elbow":0.06535,"own/elbow/cross":0.08455,"prev/elbow/xiu":0.07291,"prev/elbow/zhen":-0.16328,"prev/elbow/bo":-0.14067,"prev/elbow/dragon":-0.08066,"prev/elbow/double":-0.0982,"prev/elbow/space":-0.09117,"prev/elbow/tiger":0.3397,"prev/elbow/fly":-0.05038,"prev/elbow/block":-0.04868,"after/tiger/elbow":0.24579,"afterKind/attack/elbow":0.31275,"prev/elbow/elbow":0.63436,"prev/elbow/cross":-0.0314,"prev/elbow/moon":-0.06,"prev/elbow/sun":-0.08788,"prev/elbow/sunMoon":0.18493,"id/truePalm":-0.10259,"own/elbow/truePalm":-0.10259,"rival/other/truePalm":-0.05113,"after/tiger/truePalm":-0.20643,"afterKind/attack/truePalm":-0.21554,"prev/elbow/truePalm":-0.33109,"rivalQi/rich/xiu":-0.14696,"after/parry/xiu":-0.12826,"prev/truePalm/xiu":-0.05789,"rivalQi/rich/zhen":-0.11544,"after/parry/zhen":-0.14807,"rivalQi/rich/na":-0.24348,"after/parry/na":-0.21291,"prev/truePalm/na":-0.10149,"stun":0.45584,"rivalQi/rich/parry":0.95354,"after/parry/parry":-0.42807,"prev/truePalm/parry":0.10794,"rivalQi/rich/fly":0.02594,"after/parry/fly":0.31381,"prev/truePalm/fly":0.22675,"rivalQi/rich/block":-0.16713,"after/parry/block":0.19852,"prev/truePalm/block":0.05533,"rivalQi/rich/moon":-0.13942,"after/parry/moon":-0.10907,"prev/truePalm/moon":-0.04918,"rivalQi/rich/sun":0.09824,"after/parry/sun":0.22863,"prev/truePalm/sun":0.10716,"rivalQi/rich/sunMoon":-0.35728,"after/parry/sunMoon":-0.31991,"prev/truePalm/sunMoon":-0.13994,"after/double/xiu":-0.01096,"prev/parry/xiu":-0.04324,"after/double/zhen":-0.02683,"prev/parry/zhen":-0.01506,"rivalQi/rich/bo":0.40438,"after/double/bo":-0.04564,"prev/parry/bo":-0.10671,"rivalQi/rich/dragon":-0.12396,"after/double/dragon":-0.022,"prev/parry/dragon":-0.07319,"rivalQi/rich/double":0.00594,"after/double/double":-0.0566,"prev/parry/double":0.23176,"rivalQi/rich/space":-0.13889,"after/double/space":-0.02921,"prev/parry/space":-0.08495,"rivalQi/rich/tiger":-0.10993,"after/double/tiger":0.13265,"prev/parry/tiger":0.10107,"after/double/na":-0.02776,"prev/parry/na":-0.07548,"after/double/parry":-0.03246,"prev/parry/parry":-0.29858,"after/double/fly":-0.03393,"prev/parry/fly":-0.06155,"after/double/block":-0.02471,"prev/parry/block":-0.07376,"rivalQi/rich/elbow":0.51486,"after/double/elbow":0.16839,"prev/parry/elbow":-0.34327,"rivalQi/rich/cross":0.10323,"after/double/cross":-0.20108,"prev/parry/cross":-0.05374,"after/double/moon":-0.01108,"prev/parry/moon":-0.04564,"after/double/sun":0.14601,"prev/parry/sun":-0.05674,"after/double/sunMoon":-0.06585,"prev/parry/sunMoon":0.15065,"after/iceFire/xiu":-0.02635,"after/iceFire/zhen":-0.06033,"after/iceFire/bo":-0.05495,"after/iceFire/dragon":-0.07514,"after/iceFire/double":-0.02777,"after/iceFire/space":-0.08129,"after/iceFire/tiger":-0.33409,"after/iceFire/na":-0.04099,"after/iceFire/parry":0.17317,"after/iceFire/fly":-0.04847,"after/iceFire/block":-0.05477,"after/iceFire/elbow":0.64654,"after/iceFire/cross":-0.43,"after/iceFire/moon":-0.02621,"after/iceFire/sun":-0.03514,"after/iceFire/sunMoon":-0.12889,"rivalQi/rich/truePalm":-0.51304,"after/iceFire/truePalm":0.06706,"rivalQi/ready/xiu":-0.04627,"rivalQi/ready/zhen":0.14592,"rivalQi/ready/bo":-0.1859,"rivalQi/ready/dragon":-0.10673,"rivalQi/ready/double":-0.08856,"rivalQi/ready/space":-0.10846,"rivalQi/ready/tiger":0.49992,"rivalQi/ready/na":-0.1016,"rivalQi/ready/parry":0.1895,"rivalQi/ready/fly":-0.15492,"rivalQi/ready/block":-0.09691,"rivalQi/ready/elbow":0.03382,"rivalQi/ready/cross":-0.25766,"rivalQi/ready/moon":-0.04865,"rivalQi/ready/sun":-0.0712,"rivalQi/ready/sunMoon":0.02568,"rivalQi/ready/truePalm":-0.08097,"after/bigFly/truePalm":-0.06742,"afterKind/defense/truePalm":0.21793,"after/parry/bo":-0.04243,"after/parry/dragon":-0.02694,"after/parry/double":-0.06386,"after/parry/space":-0.03657,"after/parry/tiger":0.3027,"after/parry/elbow":-0.08578,"afterKind/defense/elbow":-0.22427,"prev/tiger/elbow":-0.36228,"after/parry/cross":-0.04466,"after/parry/truePalm":0.299,"prev/tiger/truePalm":0.26448,"prev/cross/elbow":0.08053,"prev/cross/truePalm":-0.02648,"rival/absorb/xiu":-0.06718,"rival/absorb/zhen":-0.22826,"rival/absorb/na":-0.23708,"rival/absorb/parry":0.07683,"rival/absorb/fly":0.02547,"rival/absorb/block":0.02437,"rival/absorb/moon":-0.13901,"rival/absorb/sun":0.02348,"rival/absorb/sunMoon":-0.16368,"after/moon/zhen":-0.01201,"rival/absorb/bo":0.34575,"after/moon/bo":-0.03601,"rival/absorb/dragon":-0.16021,"after/moon/dragon":-0.01839,"rival/absorb/double":-0.09896,"after/moon/double":-0.02513,"rival/absorb/space":-0.16022,"after/moon/space":-0.01946,"rival/absorb/tiger":-0.12589,"after/moon/tiger":-0.11726,"after/moon/na":-0.01133,"after/moon/parry":0.04036,"after/moon/fly":-0.0117,"after/moon/block":-0.01065,"rival/absorb/cross":-0.4632,"after/moon/cross":-0.0861,"after/moon/moon":-0.0058,"after/moon/sun":-0.00751,"after/moon/sunMoon":-0.02877,"rival/absorb/iceFire":0.12069,"rivalQi/ready/iceFire":0.04999,"after/moon/iceFire":0.23414,"after/sunMoon/xiu":-0.02442,"after/sunMoon/zhen":-0.05259,"after/sunMoon/bo":0.43976,"after/sunMoon/dragon":-0.04629,"after/sunMoon/double":-0.08294,"after/sunMoon/space":-0.04673,"after/sunMoon/tiger":-0.17666,"after/sunMoon/na":-0.04808,"after/sunMoon/parry":0.60567,"after/sunMoon/fly":-0.06332,"after/sunMoon/block":-0.04713,"after/sunMoon/cross":0.00711,"after/sunMoon/moon":-0.02619,"after/sunMoon/sun":-0.03543,"after/sunMoon/sunMoon":-0.16657,"rivalQi/rich/iceFire":-0.24298,"after/sunMoon/iceFire":-0.20162,"after/iceFire/iceFire":0.2099,"prev/parry/iceFire":0.14806,"qi/small/xiu":-0.04371,"qi/small/zhen":-0.08498,"qi/small/bo":-0.09326,"qi/small/dragon":-0.07346,"qi/small/double":-0.05799,"qi/small/na":-0.0739,"qi/small/parry":-0.12543,"qi/small/block":0.02658,"qi/small/elbow":0.19059,"qi/small/moon":-0.04171,"qi/small/sun":0.06962,"qi/small/sunMoon":0.14243,"qi/ready/elbow":-0.06045,"id/domain/elbow":0.31002,"own/elbow/domain/elbow":0.31002,"rival/other/domain/elbow":0.1036,"qi/ready/domain/elbow":0.111,"rivalQi/low/domain/elbow":0.22874,"after/xiu/domain/elbow":0.1332,"afterKind/gather/domain/elbow":0.21318,"prev/elbow/domain/elbow":0.19221,"prev/domain/elbow/tiger":-0.02468,"prev/domain/elbow/parry":-0.01641,"prev/domain/elbow/elbow":0.13514,"prev/domain/elbow/cross":-0.06338,"prev/domain/elbow/sunMoon":-0.0054,"prev/truePalm/bo":-0.04498,"prev/truePalm/dragon":-0.01868,"prev/truePalm/double":0.03527,"prev/truePalm/space":-0.02404,"prev/truePalm/tiger":-0.14367,"after/bigFly/elbow":-0.06617,"prev/truePalm/elbow":-0.25341,"prev/truePalm/cross":0.10582,"after/fly/xiu":-0.01919,"after/fly/zhen":0.54255,"after/fly/bo":-0.06243,"after/fly/dragon":-0.04406,"after/fly/double":-0.06667,"qi/small/space":-0.03133,"after/fly/space":-0.06006,"after/fly/na":-0.03802,"after/fly/parry":-0.14487,"after/fly/fly":-0.04535,"after/fly/block":-0.0382,"after/fly/moon":-0.02114,"after/fly/sun":-0.02516,"qi/ready/truePalm":0.058,"rivalQi/low/truePalm":0.53141,"after/xiu/truePalm":0.09142,"afterKind/gather/truePalm":-0.0119,"after/zhen/bo":-0.01703,"after/zhen/tiger":0.2216,"after/zhen/parry":-0.08294,"after/zhen/elbow":-0.10641,"after/zhen/cross":0.02699,"after/zhen/sunMoon":0.06643,"after/fly/tiger":-0.15084,"after/fly/cross":0.03889,"own/iron/xiu":-0.16357,"own/iron/zhen":-0.28183,"own/iron/na":-0.31419,"own/iron/parry":0.56597,"own/iron/fly":-0.26104,"own/iron/block":-0.24086,"id/iron":-0.01261,"own/iron/iron":-0.01261,"rival/other/iron":-0.03562,"qi/low/iron":-0.02578,"rivalQi/low/iron":-0.06503,"id/chain":0.6921,"own/iron/chain":0.6921,"rival/other/chain":0.22229,"qi/low/chain":0.4127,"rivalQi/low/chain":0.57688,"own/iron/moon":-0.17089,"own/iron/sun":-0.24938,"own/iron/sunMoon":0.48384,"prev/chain/xiu":-0.01692,"prev/chain/zhen":-0.02566,"prev/chain/na":-0.03103,"prev/chain/parry":0.04128,"prev/chain/fly":-0.02232,"prev/chain/block":-0.0223,"rivalQi/small/iron":0.07709,"after/xiu/iron":-0.01181,"afterKind/gather/iron":-0.03341,"prev/chain/iron":-0.03787,"rivalQi/small/chain":0.0648,"after/xiu/chain":-0.02563,"afterKind/gather/chain":-0.07408,"prev/chain/chain":-0.08911,"prev/chain/moon":-0.01659,"prev/chain/sun":-0.02559,"prev/chain/sunMoon":0.09795,"after/na/xiu":0.0774,"afterKind/other/xiu":0.06632,"after/na/zhen":-0.06675,"afterKind/other/zhen":-0.13153,"own/iron/bo":-0.25467,"after/na/bo":-0.06157,"afterKind/other/bo":-0.07157,"own/iron/dragon":-0.18723,"after/na/dragon":-0.03975,"afterKind/other/dragon":-0.04778,"own/iron/double":-0.2227,"after/na/double":-0.03518,"afterKind/other/double":-0.07183,"own/iron/space":-0.19145,"after/na/space":-0.02164,"afterKind/other/space":-0.03721,"own/iron/tiger":0.3169,"after/na/tiger":0.27432,"afterKind/other/tiger":0.11772,"after/na/na":-0.08342,"afterKind/other/na":0.05934,"after/na/parry":-0.28055,"afterKind/other/parry":0.26015,"after/na/fly":-0.06937,"afterKind/other/fly":-0.0392,"after/na/block":-0.07042,"afterKind/other/block":0.01277,"qi/rich/iron":-0.03688,"after/na/iron":-0.06514,"afterKind/other/iron":-0.04628,"prev/sunMoon/iron":-0.01533,"qi/rich/chain":-0.00758,"after/na/chain":-0.16117,"afterKind/other/chain":-0.11927,"prev/sunMoon/chain":0.04094,"own/iron/cross":-0.01919,"after/na/cross":0.22089,"afterKind/other/cross":0.0464,"after/na/moon":-0.03898,"afterKind/other/moon":-0.07069,"after/na/sun":-0.06162,"afterKind/other/sun":-0.10057,"after/na/sunMoon":0.47183,"afterKind/other/sunMoon":0.2754,"after/tiger/iron":0.10336,"afterKind/attack/iron":0.12511,"prev/tiger/iron":-0.03933,"after/tiger/chain":0.2213,"afterKind/attack/chain":0.05967,"prev/tiger/chain":-0.1431,"qi/ready/iron":-0.04754,"after/fly/iron":-0.0127,"afterKind/defense/iron":-0.01935,"qi/ready/chain":0.08075,"after/fly/chain":-0.036,"afterKind/defense/chain":0.01587,"prev/cross/iron":0.09869,"prev/cross/chain":-0.09427,"qi/small/tiger":0.12519,"qi/small/iron":0.10075,"after/bigFly/iron":-0.00789,"qi/small/chain":0.03319,"after/bigFly/chain":0.11395,"id/thunder":0.51081,"own/iron/thunder":0.51081,"rival/other/thunder":0.06296,"qi/rich/thunder":0.3831,"after/bigFly/thunder":-0.07922,"afterKind/defense/thunder":0.07863,"rivalQi/small/thunder":0.05779,"after/xiu/thunder":0.07518,"afterKind/gather/thunder":0.04845,"prev/thunder/xiu":-0.00726,"prev/thunder/zhen":-0.01696,"prev/thunder/bo":-0.02522,"prev/thunder/dragon":-0.01637,"prev/thunder/double":-0.01107,"prev/thunder/space":-0.00756,"prev/thunder/tiger":-0.04082,"prev/thunder/na":-0.01154,"prev/thunder/parry":0.13391,"prev/thunder/fly":-0.02115,"prev/thunder/block":-0.01375,"prev/thunder/iron":-0.02608,"prev/thunder/chain":0.14392,"prev/thunder/cross":0.02844,"prev/thunder/moon":-0.00792,"prev/thunder/sun":-0.01514,"prev/thunder/sunMoon":-0.09596,"prev/chain/bo":-0.00793,"prev/chain/dragon":-0.00716,"prev/chain/double":-0.01016,"prev/chain/space":-0.00841,"prev/chain/tiger":0.0054,"prev/chain/cross":0.11788,"after/fly/thunder":0.20123,"prev/chain/thunder":0.05855,"rival/iron/xiu":-0.13878,"rival/iron/zhen":-0.07385,"rival/iron/na":0.13846,"rival/iron/parry":-0.14081,"rival/iron/fly":-0.25144,"rival/iron/elbow":-0.08818,"rival/iron/moon":-0.14682,"rival/iron/sun":-0.07671,"rival/iron/sunMoon":0.05611,"after/chain/xiu":-0.03278,"prev/na/xiu":-0.00997,"after/chain/zhen":-0.05103,"prev/na/zhen":-0.01456,"after/chain/na":0.27238,"prev/na/na":-0.04265,"after/chain/parry":-0.12952,"prev/na/parry":-0.04398,"after/chain/fly":-0.02945,"prev/na/fly":-0.01519,"after/chain/block":-0.05026,"prev/na/block":-0.0142,"after/chain/elbow":0.17587,"afterKind/other/elbow":-0.08394,"prev/na/elbow":0.07384,"after/chain/moon":-0.03637,"prev/na/moon":-0.01127,"after/chain/sun":-0.04115,"prev/na/sun":-0.01451,"after/chain/sunMoon":-0.20104,"prev/na/sunMoon":-0.08015,"rival/iron/bo":-0.15706,"rival/iron/dragon":-0.13791,"rival/iron/double":-0.09828,"rival/iron/space":-0.1008,"after/moon/elbow":0.16223,"rival/iron/cross":0.44785,"after/chain/bo":-0.01965,"after/chain/dragon":-0.01738,"after/sunMoon/elbow":-0.12027,"after/cross/xiu":-0.0387,"after/cross/zhen":-0.06592,"after/cross/bo":-0.05188,"after/cross/dragon":-0.04134,"after/cross/double":0.04749,"after/cross/space":-0.04145,"after/cross/na":-0.07522,"after/cross/parry":0.13371,"after/cross/fly":-0.05999,"after/cross/block":-0.06008,"after/cross/moon":-0.04091,"after/cross/sun":-0.04981,"after/cross/sunMoon":0.10764,"rival/iron/truePalm":0.09915,"qi/small/truePalm":-0.04548,"after/cross/truePalm":-0.12814,"after/cross/elbow":-0.24374,"after/iron/zhen":-0.0051,"after/iron/bo":-0.00671,"after/iron/dragon":-0.00532,"after/iron/double":-0.00691,"after/iron/tiger":-0.02408,"after/iron/na":-0.00725,"after/iron/parry":0.06919,"after/iron/fly":-0.00594,"after/iron/block":-0.00538,"after/iron/elbow":-0.01612,"after/iron/cross":0.03719,"after/iron/sunMoon":-0.01168,"after/thunder/zhen":-0.01339,"after/thunder/bo":-0.01907,"after/thunder/dragon":-0.01831,"after/thunder/double":-0.02289,"after/thunder/space":-0.01707,"after/thunder/na":-0.0142,"after/thunder/parry":-0.03908,"after/thunder/fly":-0.00935,"after/thunder/block":-0.00986,"after/thunder/elbow":-0.18708,"after/thunder/cross":0.25159,"after/thunder/moon":-0.00515,"after/thunder/sun":-0.00637,"after/thunder/sunMoon":-0.01446,"rival/mark/xiu":0.07221,"rival/mark/zhen":-0.05624,"rival/mark/na":-0.17832,"rival/mark/parry":0.34515,"rival/mark/block":-0.21101,"rival/mark/iron":0.03082,"rival/mark/chain":0.07318,"rival/mark/moon":-0.09043,"rival/mark/sun":-0.02748,"rival/mark/sunMoon":-0.1731,"after/sun/xiu":-0.01435,"after/sun/zhen":-0.02818,"after/sun/na":-0.03404,"after/sun/parry":0.38393,"after/sun/fly":-0.03656,"after/sun/block":-0.02452,"rivalQi/rich/iron":0.01488,"after/sun/iron":-0.01381,"rivalQi/rich/chain":-0.21757,"after/sun/chain":-0.03132,"after/sun/moon":-0.01382,"after/sun/sun":-0.02185,"after/sun/sunMoon":-0.11148,"after/cross/iron":0.10739,"prev/parry/iron":0.05753,"after/cross/chain":-0.09038,"prev/parry/chain":0.03318,"prev/iron/na":-0.00608,"prev/iron/parry":0.05292,"prev/iron/fly":-0.00843,"prev/iron/iron":-0.00974,"prev/iron/chain":-0.0175,"prev/iron/sun":-0.00765,"prev/iron/sunMoon":0.05321,"rival/mark/bo":-0.11013,"rival/mark/dragon":-0.07671,"rival/mark/double":-0.02556,"rival/mark/space":-0.08978,"rival/mark/tiger":0.12354,"after/cross/tiger":0.22241,"rivalQi/ready/iron":-0.03513,"rivalQi/ready/chain":0.02576,"rival/mark/cross":0.0311,"after/cross/cross":0.31157,"after/sunMoon/iron":-0.02621,"after/sunMoon/chain":-0.058,"after/iceRain/xiu":-0.01601,"after/iceRain/zhen":-0.0505,"after/iceRain/bo":-0.06976,"after/iceRain/dragon":-0.04871,"after/iceRain/double":0.03791,"after/iceRain/space":-0.05516,"after/iceRain/tiger":-0.0356,"after/iceRain/na":-0.02359,"after/iceRain/parry":0.16761,"after/iceRain/fly":-0.03925,"after/iceRain/block":-0.03212,"after/iceRain/iron":-0.01265,"after/iceRain/chain":-0.02635,"after/iceRain/cross":0.24363,"after/iceRain/moon":-0.01345,"after/iceRain/sun":-0.01915,"after/iceRain/sunMoon":-0.06398,"rival/mark/thunder":0.18672,"rivalQi/rich/thunder":0.14527,"after/iceRain/thunder":0.22379,"afterKind/attack/thunder":0.19412,"prev/parry/thunder":0.14996,"after/mark/xiu":0.09928,"after/mark/zhen":-0.03322,"after/mark/na":-0.03841,"after/mark/parry":-0.09469,"after/mark/fly":0.09798,"after/mark/block":-0.03,"after/mark/cross":0.13292,"after/mark/moon":-0.01038,"after/mark/sun":-0.01331,"after/mark/sunMoon":0.14546,"after/mark/thunder":-0.09995,"afterKind/other/thunder":-0.02493,"prev/thunder/thunder":0.01054,"dangerLast":-0.12856,"qi/low/truePalm":-0.09345,"prev/block/parry":-0.05159,"prev/block/elbow":0.07501,"after/thunder/truePalm":0.07944,"prev/parry/truePalm":0.24553,"after/moon/truePalm":-0.05011,"prev/sunMoon/truePalm":0.03472,"prev/double/tiger":-0.05758,"prev/double/parry":-0.03038,"prev/double/cross":-0.02259,"after/double/chain":-0.00755,"rivalQi/ready/thunder":0.08836,"prev/cross/thunder":0.04289,"after/chain/double":-0.01826,"after/chain/space":-0.01156,"after/chain/tiger":0.1011,"after/chain/cross":0.01232,"after/sun/bo":-0.02951,"after/sun/dragon":-0.0206,"after/sun/double":-0.02728,"after/sun/space":-0.01451,"after/sun/tiger":0.01658,"after/sun/elbow":-0.01061,"after/sun/cross":0.10486,"rival/absorb/iron":-0.03073,"rival/absorb/chain":0.06024,"rival/absorb/thunder":0.11631,"after/iceFire/thunder":0.08827,"after/na/thunder":0.06127,"own/mark/xiu":-0.02985,"own/mark/zhen":-0.04197,"own/mark/na":-0.04308,"own/mark/parry":-0.0608,"own/mark/fly":-0.03669,"own/mark/block":-0.04281,"own/mark/moon":-0.03337,"own/mark/sun":-0.03831,"own/mark/sunMoon":0.10519,"id/mark":-0.05975,"own/mark/mark":-0.05975,"rival/absorb/mark":-0.04183,"qi/low/mark":-0.01846,"rivalQi/low/mark":-0.00529,"own/mark/bo":0.07878,"own/mark/dragon":-0.02136,"own/mark/double":-0.02677,"own/mark/space":-0.02697,"own/mark/tiger":-0.10039,"after/absorb/tiger":-0.04523,"after/absorb/parry":0.04026,"own/mark/cross":0.07183,"after/absorb/cross":-0.01998,"qi/rich/mark":-0.02635,"rivalQi/rich/mark":-0.03077,"id/iceRain":0.30632,"own/mark/iceRain":0.30632,"rival/absorb/iceRain":0.21442,"qi/rich/iceRain":0.22974,"rivalQi/rich/iceRain":0.10332,"after/absorb/iceRain":0.06105,"afterKind/other/iceRain":0.03934,"prev/sunMoon/iceRain":-0.00509,"prev/iceRain/xiu":-0.00702,"prev/iceRain/zhen":-0.01046,"prev/iceRain/bo":-0.02424,"prev/iceRain/dragon":-0.00582,"prev/iceRain/double":-0.00739,"prev/iceRain/space":-0.00742,"prev/iceRain/tiger":-0.02912,"prev/iceRain/na":-0.0095,"prev/iceRain/parry":-0.0195,"prev/iceRain/fly":-0.01195,"prev/iceRain/block":-0.01137,"prev/iceRain/cross":0.12178,"prev/iceRain/moon":-0.00756,"prev/iceRain/sun":-0.00913,"prev/iceRain/sunMoon":-0.03711,"after/iceFire/mark":-0.02054,"afterKind/attack/mark":-0.02092,"prev/iceRain/mark":-0.01834,"after/iceFire/iceRain":0.20778,"afterKind/attack/iceRain":0.21788,"prev/iceRain/iceRain":0.09415,"after/cross/mark":-0.00789,"prev/parry/mark":-0.00792,"after/moon/iceRain":-0.06844,"afterKind/gather/iceRain":-0.04411,"prev/parry/iceRain":0.10118,"afterKind/defense/mark":-0.00608,"after/zhen/iceRain":-0.05501,"afterKind/defense/iceRain":-0.03545,"prev/cross/iceRain":-0.04535,"prev/bo/tiger":-0.02719,"prev/bo/parry":-0.0223,"prev/bo/cross":-0.00922,"rivalQi/ready/iceRain":0.09579,"prev/bo/iceRain":0.04503,"after/dragon/tiger":-0.01117,"after/dragon/parry":-0.01206,"after/dragon/cross":-0.0205,"after/dragon/iceRain":0.06727,"after/parry/mark":-0.00734,"after/double/iceRain":0.06304,"rival/mark/elbow":0.05345,"after/iceRain/elbow":-0.05834,"rival/mark/truePalm":0.1784,"after/iceRain/truePalm":0.09124,"after/double/truePalm":0.05937,"rival/absorb/elbow":0.35973,"rival/absorb/domain/elbow":0.14825,"qi/rich/domain/elbow":0.12151,"after/sunMoon/domain/elbow":0.1976,"rival/absorb/truePalm":-0.08169,"after/fly/truePalm":0.154,"after/sunMoon/truePalm":0.03416,"own/absorb/xiu":-0.05442,"own/absorb/zhen":-0.0954,"own/absorb/na":0.17471,"own/absorb/parry":0.03614,"own/absorb/fly":-0.08333,"own/absorb/block":-0.08622,"id/absorb":-0.10609,"own/absorb/absorb":-0.10609,"rival/iron/absorb":-0.04302,"qi/low/absorb":-0.04578,"rivalQi/low/absorb":-0.02582,"id/doubleAbsorb":0.4521,"own/absorb/doubleAbsorb":0.4521,"rival/iron/doubleAbsorb":0.38319,"qi/low/doubleAbsorb":0.13124,"rivalQi/low/doubleAbsorb":0.1666,"id/tripleAbsorb":0.27686,"own/absorb/tripleAbsorb":0.27686,"rival/iron/tripleAbsorb":0.1093,"qi/low/tripleAbsorb":0.24339,"rivalQi/low/tripleAbsorb":0.21094,"own/absorb/moon":-0.06171,"own/absorb/sun":0.10429,"own/absorb/sunMoon":-0.39101,"after/chain/absorb":-0.01257,"afterKind/other/absorb":-0.0081,"prev/na/absorb":-0.01123,"after/chain/doubleAbsorb":-0.04012,"afterKind/other/doubleAbsorb":-0.02585,"prev/na/doubleAbsorb":0.07551,"after/chain/tripleAbsorb":0.15728,"afterKind/other/tripleAbsorb":0.10136,"prev/na/tripleAbsorb":0.10835,"prev/tripleAbsorb/zhen":-0.00637,"prev/tripleAbsorb/na":0.08988,"prev/tripleAbsorb/parry":-0.02304,"prev/tripleAbsorb/block":-0.00639,"prev/tripleAbsorb/absorb":-0.00583,"prev/tripleAbsorb/doubleAbsorb":-0.01693,"prev/tripleAbsorb/sun":-0.00611,"prev/tripleAbsorb/sunMoon":-0.0357,"rivalQi/ready/absorb":-0.01772,"after/sun/absorb":-0.01196,"afterKind/gather/absorb":-0.00926,"rivalQi/ready/doubleAbsorb":0.18721,"after/sun/doubleAbsorb":0.12353,"afterKind/gather/doubleAbsorb":0.07592,"prev/doubleAbsorb/zhen":-0.00731,"own/absorb/double":-0.08009,"qi/low/double":-0.02985,"prev/doubleAbsorb/double":-0.01592,"prev/doubleAbsorb/na":-0.01399,"prev/doubleAbsorb/parry":-0.01981,"prev/doubleAbsorb/fly":-0.00923,"prev/doubleAbsorb/block":-0.00698,"rivalQi/small/absorb":-0.00925,"after/double/absorb":-0.01281,"afterKind/attack/absorb":-0.02146,"prev/doubleAbsorb/absorb":-0.01007,"rivalQi/small/doubleAbsorb":-0.02997,"after/double/doubleAbsorb":-0.04149,"afterKind/attack/doubleAbsorb":0.26141,"prev/doubleAbsorb/doubleAbsorb":0.08771,"prev/doubleAbsorb/sun":0.10871,"prev/doubleAbsorb/sunMoon":-0.0262,"own/absorb/bo":-0.03707,"own/absorb/dragon":-0.03454,"own/absorb/space":-0.0378,"own/absorb/tiger":0.22637,"prev/sun/tiger":-0.03041,"qi/ready/doubleAbsorb":0.2708,"own/absorb/cross":0.08296,"prev/sun/cross":-0.0277,"own/absorb/iceFire":-0.28571,"rival/iron/iceFire":-0.10579,"after/double/iceFire":0.09109,"prev/sun/iceFire":0.06275,"after/tiger/absorb":-0.01107,"prev/iceFire/absorb":-0.01203,"after/tiger/doubleAbsorb":0.29505,"prev/iceFire/doubleAbsorb":0.08417,"prev/doubleAbsorb/tiger":-0.01872,"qi/rich/absorb":-0.02911,"qi/rich/doubleAbsorb":-0.06296,"prev/doubleAbsorb/cross":0.04078,"after/sun/iceFire":-0.08171,"prev/doubleAbsorb/iceFire":-0.08991,"prev/cross/absorb":-0.00832,"prev/cross/doubleAbsorb":0.09998,"after/cross/doubleAbsorb":0.16633,"after/cross/iceFire":-0.08895,"prev/block/tiger":0.0494,"prev/block/cross":0.05224,"prev/fly/parry":-0.04158,"prev/fly/elbow":0.19663,"prev/fly/cross":0.01917,"after/domain/iceFire/parry":-0.00697,"after/domain/iceFire/elbow":-0.03026,"afterKind/domain/elbow":-0.0195,"after/domain/iceFire/cross":0.07565,"afterKind/domain/cross":0.04875,"after/domain/iceFire/truePalm":-0.02788,"afterKind/domain/truePalm":-0.01797,"prev/truePalm/truePalm":-0.12689,"after/doubleAbsorb/tiger":-0.00945,"after/doubleAbsorb/parry":0.06534,"after/doubleAbsorb/cross":-0.01935,"after/doubleAbsorb/truePalm":-0.01429,"after/tripleAbsorb/bo":-0.0072,"after/tripleAbsorb/dragon":-0.00608,"after/tripleAbsorb/double":-0.0074,"after/tripleAbsorb/space":-0.00553,"after/tripleAbsorb/tiger":-0.03822,"after/tripleAbsorb/parry":0.04523,"after/tripleAbsorb/block":0.07534,"after/tripleAbsorb/elbow":0.0082,"after/tripleAbsorb/cross":-0.05319,"after/tripleAbsorb/sunMoon":-0.00942,"after/tripleAbsorb/truePalm":0.01512,"after/truePalm/tiger":0.16143,"after/truePalm/parry":0.02412,"after/truePalm/elbow":-0.01489,"after/truePalm/cross":-0.11615,"after/truePalm/truePalm":-0.26352,"rival/iron/iron":0.02671,"rival/iron/chain":0.12877,"after/chain/chain":-0.02194,"prev/iron/tiger":-0.03298,"rival/mark/absorb":-0.03124,"rival/mark/doubleAbsorb":-0.06672,"rival/mark/tripleAbsorb":0.08451,"prev/tripleAbsorb/tiger":-0.00814,"rivalQi/rich/absorb":-0.01616,"rivalQi/rich/doubleAbsorb":-0.02998,"after/moon/doubleAbsorb":-0.00572,"qi/rich/tripleAbsorb":-0.03575,"rivalQi/rich/tripleAbsorb":-0.02132,"prev/tripleAbsorb/cross":-0.01976,"rival/mark/iceFire":-0.09421,"prev/tripleAbsorb/iceFire":0.0601,"after/iceRain/doubleAbsorb":-0.00916,"after/iceRain/tripleAbsorb":-0.00619,"afterKind/attack/tripleAbsorb":-0.00939,"prev/iceFire/tripleAbsorb":-0.01023,"after/iceRain/iceFire":-0.09735,"prev/parry/doubleAbsorb":-0.01115,"rivalQi/ready/tripleAbsorb":-0.00967,"prev/parry/tripleAbsorb":-0.00522,"after/parry/absorb":-0.01821,"afterKind/defense/absorb":-0.01307,"after/parry/doubleAbsorb":-0.03073,"afterKind/defense/doubleAbsorb":-0.02239,"after/parry/tripleAbsorb":-0.02219,"afterKind/defense/tripleAbsorb":-0.01591,"prev/cross/tripleAbsorb":-0.00815,"prev/tiger/doubleAbsorb":-0.00559,"after/parry/iceFire":-0.05148,"after/fly/iceFire":-0.06479,"after/bo/tiger":0.11057,"after/bo/parry":-0.00994,"after/bo/doubleAbsorb":-0.00508,"after/bo/cross":-0.02424,"after/bo/iceFire":-0.03723,"own/elbow/parry":-0.0122,"prev/elbow/parry":-0.22269,"id/palm":0.44257,"own/elbow/palm":0.44257,"rival/absorb/palm":0.3098,"qi/ready/palm":0.19774,"rivalQi/low/palm":0.18339,"after/moon/palm":0.09071,"afterKind/gather/palm":0.02859,"prev/elbow/palm":0.11541,"prev/palm/xiu":-0.00874,"prev/palm/zhen":-0.01442,"prev/palm/na":-0.0065,"prev/palm/parry":0.2899,"prev/palm/fly":-0.0526,"prev/palm/block":-0.01895,"prev/palm/elbow":-0.19449,"prev/palm/moon":-0.00589,"prev/palm/sun":0.09561,"prev/palm/sunMoon":-0.06378,"qi/rich/zhen":0.08543,"qi/rich/palm":0.13418,"after/iceFire/palm":0.09347,"afterKind/attack/palm":0.2281,"prev/parry/palm":0.14285,"prev/palm/bo":-0.00854,"prev/palm/double":-0.00652,"prev/palm/tiger":-0.01688,"rivalQi/rich/palm":-0.03347,"after/sunMoon/palm":-0.04635,"prev/palm/palm":0.01612,"rivalQi/ready/palm":0.08226,"after/tiger/palm":0.26049,"rivalQi/small/palm":0.05549,"after/absorb/xiu":-0.02201,"after/absorb/zhen":-0.0205,"after/absorb/na":-0.03283,"after/absorb/fly":-0.02554,"after/absorb/block":0.12165,"after/absorb/moon":-0.01114,"after/absorb/sun":-0.01968,"after/absorb/sunMoon":-0.05496,"prev/fly/zhen":-0.0057,"prev/fly/bo":-0.01254,"prev/fly/double":-0.00913,"prev/fly/tiger":-0.07508,"prev/fly/fly":-0.00565,"after/sun/truePalm":-0.09394,"prev/fly/truePalm":-0.02374,"after/zhen/xiu":0.1003,"after/zhen/zhen":-0.03347,"prev/block/bo":-0.00684,"after/zhen/dragon":-0.00654,"prev/block/double":-0.00501,"after/zhen/na":-0.02548,"after/zhen/fly":0.10944,"after/zhen/block":-0.02804,"after/zhen/moon":-0.00508,"after/zhen/sun":-0.00938,"after/zhen/truePalm":-0.04742,"prev/block/truePalm":-0.07333,"rival/iron/block":-0.03743,"rival/iron/tiger":0.21383,"rival/iron/thunder":-0.00844,"after/tiger/thunder":0.08354,"prev/sunMoon/thunder":0.05755,"after/fly/elbow":-0.08607,"after/fly/sunMoon":-0.00569,"prev/double/zhen":0.06273,"prev/double/bo":-0.00603,"prev/double/double":-0.00599,"prev/double/fly":-0.00566,"prev/double/truePalm":0.09156,"rival/elbow/xiu":-0.03341,"rival/elbow/zhen":0.06155,"rival/elbow/na":-0.03996,"rival/elbow/parry":0.36115,"rival/elbow/fly":-0.015,"rival/elbow/elbow":-0.08802,"rival/elbow/moon":-0.02213,"rival/elbow/sun":-0.05064,"rival/elbow/sunMoon":0.0494,"after/elbow/xiu":-0.01594,"after/elbow/zhen":-0.02541,"after/elbow/na":-0.01907,"after/elbow/parry":0.75762,"after/elbow/fly":-0.02822,"after/elbow/block":-0.02293,"after/elbow/moon":-0.0095,"after/elbow/sun":-0.01674,"after/elbow/sunMoon":0.08254,"rival/elbow/bo":-0.03558,"rival/elbow/dragon":-0.01418,"rival/elbow/double":0.08601,"rival/elbow/space":-0.03763,"rival/elbow/tiger":-0.02508,"rival/elbow/cross":0.0221,"rival/elbow/truePalm":-0.21654,"after/elbow/bo":-0.01227,"after/elbow/dragon":-0.00541,"after/elbow/double":-0.04234,"after/elbow/space":-0.01341,"after/elbow/tiger":-0.09564,"after/elbow/elbow":-0.19009,"after/elbow/cross":-0.20161,"after/truePalm/zhen":0.08811,"after/truePalm/bo":-0.01117,"after/truePalm/double":0.22838,"after/truePalm/space":-0.01276,"after/truePalm/fly":-0.00768,"after/truePalm/block":-0.00949,"after/truePalm/sun":-0.00531,"after/truePalm/sunMoon":-0.01456,"after/elbow/truePalm":-0.14156,"afterKind/other/truePalm":-0.03256,"prev/zhen/tiger":0.1435,"prev/zhen/parry":-0.01083,"prev/zhen/elbow":-0.06577,"prev/zhen/cross":-0.02228,"rival/mark/fly":0.12527,"rival/mark/domain/elbow":-0.03483,"rivalQi/rich/domain/elbow":-0.02217,"after/iceRain/domain/elbow":-0.04478,"afterKind/attack/domain/elbow":-0.03337,"prev/zhen/truePalm":-0.03435,"prev/sun/parry":-0.00965,"prev/sun/elbow":0.08148,"prev/sun/truePalm":-0.03527,"id/bigFly":0.19632,"own/elbow/bigFly":0.19632,"rival/mark/bigFly":-0.03518,"qi/low/bigFly":-0.15148,"rivalQi/low/bigFly":-0.15902,"after/mark/bigFly":-0.05273,"afterKind/other/bigFly":-0.06629,"prev/elbow/bigFly":-0.13413,"after/zhen/bigFly":-0.07459,"afterKind/defense/bigFly":0.27194,"prev/fly/bigFly":-0.011,"prev/xiu/bo":-0.009,"prev/xiu/parry":-0.0137,"prev/xiu/fly":0.08771,"prev/xiu/elbow":-0.03817,"qi/small/bigFly":-0.01993,"prev/xiu/bigFly":-0.0136,"after/mark/elbow":-0.09206,"prev/tiger/bigFly":-0.00974,"rivalQi/rich/bigFly":0.30035,"after/sun/bigFly":-0.00887,"afterKind/gather/bigFly":-0.01571,"qi/rich/bigFly":0.31865,"after/iceRain/bigFly":-0.03806,"afterKind/attack/bigFly":-0.06365,"after/sunMoon/bigFly":-0.01551,"prev/truePalm/bigFly":0.32373,"after/parry/bigFly":0.49657,"prev/bigFly/bo":0.17012,"prev/bigFly/double":-0.00687,"prev/bigFly/tiger":-0.0519,"prev/bigFly/parry":-0.03623,"prev/bigFly/elbow":0.07514,"after/tiger/bigFly":-0.01417,"prev/bigFly/bigFly":-0.01627,"rivalQi/low/thunder":0.03642,"after/parry/iron":-0.00943,"after/parry/chain":-0.05334,"after/thunder/tiger":0.14359,"after/thunder/thunder":-0.09439,"prev/bo/elbow":-0.02569,"after/absorb/elbow":-0.03176,"after/absorb/truePalm":0.09104,"rival/absorb/bigFly":0.17261,"after/na/bigFly":-0.05014,"rivalQi/ready/bigFly":-0.01111,"after/iceFire/bigFly":-0.02999,"prev/bigFly/truePalm":-0.11946,"after/double/bigFly":-0.00581,"after/cross/bigFly":-0.0071,"rivalQi/small/domain/elbow":-0.00505,"after/iceFire/domain/elbow":-0.00699,"after/space/bo":0.13048,"after/space/tiger":-0.01056,"after/space/parry":-0.00713,"after/space/elbow":-0.07135,"after/space/truePalm":-0.03347,"prev/bo/truePalm":0.07072};
  const earlyReplies = {"resource":0.37505,"gather":0.42487,"setup":0.46922,"id/xiu":0.19791,"own/other/xiu":0.05825,"rival/other/xiu":0.13853,"qi/low/xiu":0.05559,"rivalQi/low/xiu":0.4265,"hit":1.26333,"defense":-0.00753,"own/other/zhen":-0.27638,"qi/low/zhen":-0.19694,"rivalQi/low/zhen":-0.39586,"id/na":-0.78065,"own/other/na":-0.70509,"rival/other/na":-0.54646,"qi/low/na":-0.30036,"rivalQi/low/na":-0.26594,"id/parry":-0.78065,"own/other/parry":-0.70509,"rival/other/parry":-0.54646,"qi/low/parry":-0.30036,"rivalQi/low/parry":-0.26594,"risk":-0.4435,"riskMax":-1.32549,"id/fly":0.12252,"own/other/fly":0.31782,"rival/other/fly":0.08576,"qi/low/fly":-0.28969,"rivalQi/low/fly":-0.4211,"id/block":-0.76654,"own/other/block":-0.65993,"rival/other/block":-0.53657,"qi/low/block":-0.41284,"rivalQi/low/block":-0.32006,"qi/small/xiu":0.09962,"rivalQi/small/xiu":-0.16365,"after/xiu/xiu":-0.72385,"afterKind/gather/xiu":-0.46648,"prev/xiu/xiu":-0.36221,"qi/small/zhen":-0.2846,"rivalQi/small/zhen":0.45989,"after/xiu/zhen":0.16332,"afterKind/gather/zhen":0.10524,"prev/xiu/zhen":0.17838,"attack":0.08597,"qigate":-0.01557,"strength":0.09934,"id/bo":-0.09532,"own/other/bo":-0.25708,"rival/other/bo":-0.06673,"qi/small/bo":-0.57611,"rivalQi/small/bo":-0.24351,"after/xiu/bo":-0.49487,"afterKind/gather/bo":-0.31891,"prev/xiu/bo":-0.14697,"id/dragon":-0.1744,"own/other/dragon":0.01136,"rival/other/dragon":-0.12208,"qi/small/dragon":-0.07851,"rivalQi/small/dragon":0.21421,"prev/xiu/dragon":0.12804,"qi/small/na":-0.27957,"rivalQi/small/na":-0.22227,"after/xiu/na":-0.16894,"afterKind/gather/na":-0.10888,"prev/xiu/na":-0.13374,"qi/small/parry":-0.27957,"rivalQi/small/parry":-0.22227,"after/xiu/parry":-0.16894,"afterKind/gather/parry":-0.10888,"prev/xiu/parry":-0.13374,"qi/small/fly":0.41284,"rivalQi/small/fly":0.12438,"after/xiu/fly":0.39951,"afterKind/gather/fly":0.25746,"prev/xiu/fly":0.17165,"qi/small/block":-0.14476,"rivalQi/small/block":-0.14232,"after/xiu/block":0.05013,"afterKind/gather/block":0.03231,"prev/xiu/block":0.0413,"after/double/xiu":0.25251,"afterKind/attack/xiu":0.25772,"after/double/zhen":-0.07397,"afterKind/attack/zhen":0.0163,"rivalQi/low/bo":0.23864,"after/double/bo":-0.04255,"afterKind/attack/bo":-0.23326,"rivalQi/low/dragon":-0.27033,"after/double/dragon":-0.06124,"afterKind/attack/dragon":-0.10681,"id/double":-0.09466,"own/other/double":0.17711,"rival/other/double":-0.06627,"qi/small/double":0.14365,"rivalQi/low/double":0.36596,"after/double/double":0.3756,"afterKind/attack/double":0.32594,"prev/xiu/double":-0.08986,"after/double/na":-0.07324,"afterKind/attack/na":-0.13252,"after/double/parry":-0.07324,"afterKind/attack/parry":-0.13252,"after/double/fly":-0.22822,"afterKind/attack/fly":-0.09203,"after/double/block":-0.09923,"afterKind/attack/block":-0.21473,"prev/double/xiu":0.0728,"prev/double/zhen":-0.04625,"prev/double/na":-0.05089,"prev/double/parry":-0.05089,"prev/double/fly":0.1713,"prev/double/block":-0.10462,"after/bo/xiu":0.06774,"prev/zhen/xiu":0.2998,"change":0.30087,"after/bo/zhen":0.22788,"prev/zhen/zhen":-0.1918,"after/bo/na":-0.02654,"prev/zhen/na":-0.06847,"after/bo/parry":-0.02654,"prev/zhen/parry":-0.06847,"after/bo/fly":-0.26584,"prev/zhen/fly":-0.05465,"after/bo/block":-0.06767,"prev/zhen/block":-0.11617,"dangerLast":-0.47954,"after/bo/bo":-0.07709,"after/bo/dragon":0.13674,"after/dragon/xiu":0.56895,"after/dragon/zhen":-0.26207,"after/dragon/bo":-0.03674,"prev/zhen/bo":-0.05634,"after/dragon/dragon":-0.0502,"prev/zhen/dragon":0.04545,"after/dragon/na":-0.03173,"after/dragon/parry":-0.03173,"after/dragon/fly":-0.30825,"after/dragon/block":-0.06149,"rivalQi/small/double":-0.435,"after/xiu/double":-0.24561,"afterKind/gather/double":-0.15828,"after/zhen/xiu":0.18014,"afterKind/defense/xiu":0.30365,"after/zhen/zhen":-0.07554,"afterKind/defense/zhen":0.27546,"after/zhen/bo":-0.09388,"afterKind/defense/bo":-0.18997,"afterKind/defense/dragon":-0.09335,"after/zhen/na":-0.09225,"afterKind/defense/na":-0.09933,"after/zhen/parry":-0.09225,"afterKind/defense/parry":-0.09933,"after/zhen/fly":0.23604,"afterKind/defense/fly":0.08371,"after/zhen/block":-0.10251,"afterKind/defense/block":-0.13271,"after/zhen/double":-0.1071,"afterKind/defense/double":-0.23991,"finish":0.15581,"prev/fly/xiu":-0.03615,"after/space/zhen":-0.02152,"prev/fly/zhen":-0.00995,"after/space/bo":-0.04271,"prev/fly/bo":-0.18451,"prev/fly/dragon":-0.17537,"after/space/double":0.15407,"prev/fly/double":0.3062,"after/space/na":-0.01192,"prev/fly/na":-0.07094,"after/space/parry":-0.01192,"prev/fly/parry":-0.07094,"prev/fly/fly":0.33885,"after/space/block":-0.02267,"prev/fly/block":-0.10729,"after/block/xiu":0.38487,"after/block/zhen":-0.1601,"after/block/na":-0.03209,"after/block/parry":-0.03209,"after/block/fly":-0.01202,"after/block/block":-0.05054,"prev/block/xiu":0.08892,"prev/block/zhen":-0.01854,"prev/block/bo":-0.01481,"prev/block/dragon":-0.01796,"prev/block/na":-0.00742,"prev/block/parry":-0.00742,"prev/block/fly":-0.03264,"after/tiger/xiu":-0.44532,"after/tiger/zhen":0.15498,"after/tiger/bo":-0.16287,"after/tiger/dragon":-0.18982,"after/tiger/na":-0.06222,"after/tiger/parry":-0.06222,"after/tiger/fly":0.65765,"after/tiger/block":-0.08216,"after/tiger/double":-0.02934,"prev/dragon/xiu":0.09485,"prev/dragon/zhen":0.03946,"rivalQi/ready/xiu":-0.1342,"rivalQi/ready/zhen":-0.06309,"rivalQi/ready/bo":-0.05709,"rivalQi/ready/dragon":-0.05724,"rivalQi/ready/fly":0.37636,"rivalQi/ready/block":-0.03586,"id/space":0.33085,"own/other/space":0.40558,"rival/other/space":0.2316,"qi/small/space":0.2182,"rivalQi/small/space":0.09653,"after/zhen/space":0.17319,"afterKind/defense/space":0.02628,"prev/xiu/space":0.20022,"prev/space/xiu":0.00663,"prev/space/zhen":0.28857,"prev/space/na":-0.01668,"prev/space/parry":-0.01668,"prev/space/fly":0.02342,"prev/space/block":-0.01247,"prev/zhen/double":0.02517,"after/block/bo":-0.13728,"after/block/double":-0.13536,"rivalQi/low/space":0.11648,"after/block/space":0.14455,"after/fly/xiu":-0.13547,"after/fly/zhen":0.66097,"after/fly/na":-0.02674,"after/fly/parry":-0.02674,"after/fly/fly":-0.06513,"after/fly/block":-0.04917,"id/iron":0.40722,"own/other/iron":0.42415,"rival/other/iron":0.28506,"qi/low/iron":0.48851,"rivalQi/low/iron":0.25319,"after/na/xiu":-0.06382,"afterKind/other/xiu":-0.04112,"prev/iron/xiu":-0.04777,"after/na/zhen":-0.29095,"afterKind/other/zhen":-0.18751,"prev/iron/zhen":-0.08039,"after/na/na":-0.09324,"afterKind/other/na":-0.06008,"prev/iron/na":-0.01829,"after/na/parry":-0.09324,"afterKind/other/parry":-0.06008,"prev/iron/parry":-0.01829,"after/na/fly":-0.13396,"afterKind/other/fly":-0.08633,"prev/iron/fly":-0.06161,"after/na/block":-0.11504,"afterKind/other/block":-0.07414,"prev/iron/block":-0.02515,"after/na/iron":-0.51327,"afterKind/other/iron":-0.33078,"after/na/bo":1.06581,"afterKind/other/bo":0.68686,"after/na/dragon":0.15433,"afterKind/other/dragon":0.09946,"qi/small/iron":-0.14582,"prev/xiu/iron":-0.12055,"prev/bo/xiu":0.14499,"prev/bo/zhen":-0.19094,"qi/low/bo":0.5361,"prev/bo/bo":0.11571,"prev/bo/na":-0.0322,"prev/bo/parry":-0.0322,"prev/bo/fly":-0.13303,"prev/bo/block":-0.06031,"prev/bo/iron":0.1551,"rivalQi/small/iron":0.0115,"after/xiu/iron":0.52999,"afterKind/gather/iron":0.34155,"qi/ready/xiu":-0.00678,"qi/ready/zhen":0.48263,"qi/ready/bo":-0.03147,"prev/iron/bo":0.21056,"qi/ready/dragon":-0.0523,"prev/iron/dragon":-0.01589,"qi/ready/double":-0.21465,"after/dragon/double":-0.02587,"prev/iron/double":-0.08822,"qi/ready/space":0.02994,"after/dragon/space":0.32774,"afterKind/attack/space":0.1776,"prev/iron/space":0.22578,"id/tiger":0.18713,"own/other/tiger":0.08218,"rival/other/tiger":0.131,"qi/ready/tiger":-0.10094,"rivalQi/small/tiger":-0.1122,"after/dragon/tiger":-0.06973,"prev/iron/tiger":-0.04803,"qi/ready/fly":-0.03127,"qi/ready/block":-0.01732,"qi/ready/iron":-0.03727,"after/dragon/iron":-0.01661,"afterKind/attack/iron":-0.0107,"after/fly/bo":-0.04329,"prev/space/bo":0.0164,"after/fly/dragon":0.00698,"prev/space/dragon":-0.02737,"after/fly/double":-0.16494,"prev/space/double":-0.07801,"after/fly/space":-0.27695,"prev/space/space":-0.15895,"after/fly/tiger":0.01097,"afterKind/defense/tiger":0.08234,"prev/space/tiger":-0.05192,"after/fly/iron":-0.02811,"afterKind/defense/iron":-0.03387,"prev/space/iron":-0.01937,"prev/block/double":0.01303,"after/xiu/space":-0.02589,"afterKind/gather/space":-0.01669,"own/iron/xiu":0.04404,"own/iron/zhen":0.12017,"own/iron/na":-0.04567,"own/iron/parry":-0.04567,"own/iron/fly":-0.08482,"own/iron/block":-0.07213,"own/iron/iron":-0.01693,"id/chain":-0.03264,"own/iron/chain":-0.03264,"rival/other/chain":-0.02285,"qi/low/chain":-0.01584,"rivalQi/low/chain":-0.01263,"own/iron/bo":0.37363,"own/iron/dragon":-0.09002,"after/na/chain":-0.01136,"afterKind/other/chain":-0.00732,"prev/bo/chain":-0.00887,"rivalQi/small/chain":-0.00858,"after/xiu/chain":-0.00629,"own/iron/double":-0.12506,"own/iron/space":0.06444,"own/iron/tiger":-0.08933,"prev/dragon/na":-0.01411,"prev/dragon/parry":-0.01411,"prev/dragon/fly":-0.12157,"prev/dragon/block":-0.01024,"rivalQi/ready/na":-0.01591,"rivalQi/ready/parry":-0.01591,"after/space/xiu":-0.04169,"prev/dragon/bo":0.03234,"prev/dragon/dragon":0.01031,"rivalQi/ready/double":0.00749,"after/bo/double":0.03132,"after/double/space":0.02358,"after/tiger/space":-0.07574,"prev/fly/space":0.01399,"after/na/double":0.02691,"afterKind/other/double":0.01734,"after/block/dragon":-0.12653,"after/parry/xiu":0.04163,"after/parry/fly":-0.02899,"after/parry/bo":-0.02032,"after/parry/dragon":-0.02508,"after/parry/double":0.03513,"prev/iron/iron":-0.02634,"prev/fly/iron":-0.0202,"after/zhen/iron":-0.02444,"id/absorb":0.6276,"own/other/absorb":0.69531,"rival/other/absorb":0.43932,"qi/low/absorb":0.18758,"rivalQi/low/absorb":0.13322,"prev/absorb/xiu":-0.06788,"prev/absorb/zhen":0.06596,"prev/absorb/bo":-0.01046,"prev/absorb/dragon":-0.01781,"prev/absorb/double":-0.02074,"prev/absorb/fly":-0.04938,"qi/small/absorb":0.28578,"rivalQi/small/absorb":0.27472,"after/xiu/absorb":0.28153,"afterKind/gather/absorb":0.18143,"prev/absorb/absorb":0.09099,"qi/small/tiger":0.20992,"after/tiger/tiger":0.06664,"prev/absorb/tiger":0.01837,"after/tiger/absorb":0.03862,"afterKind/attack/absorb":0.02489,"prev/tiger/xiu":-0.11478,"prev/tiger/zhen":0.17388,"prev/tiger/dragon":-0.02379,"prev/tiger/double":-0.10324,"prev/tiger/na":-0.00723,"prev/tiger/parry":-0.00723,"prev/tiger/fly":-0.05022,"prev/tiger/block":-0.00799,"after/fly/absorb":0.12661,"afterKind/defense/absorb":0.07219,"prev/tiger/absorb":0.05716,"rivalQi/low/tiger":0.23384,"after/block/absorb":-0.00892,"prev/double/absorb":0.01082,"prev/xiu/absorb":0.07921,"prev/space/absorb":0.02577,"qi/low/tiger":0.03136,"prev/tiger/space":-0.02948,"prev/zhen/absorb":0.04102,"prev/tiger/tiger":0.00572,"prev/zhen/tiger":0.15101,"prev/fly/absorb":0.0163,"after/block/tiger":0.10536,"id/doubleAbsorb":0.38869,"own/other/doubleAbsorb":0.43181,"rival/other/doubleAbsorb":0.27209,"qi/low/doubleAbsorb":0.15882,"rivalQi/low/doubleAbsorb":0.08867,"prev/doubleAbsorb/zhen":-0.00848,"prev/doubleAbsorb/fly":-0.01361,"prev/doubleAbsorb/absorb":-0.00949,"prev/doubleAbsorb/doubleAbsorb":0.04247,"qi/small/doubleAbsorb":0.13429,"after/na/doubleAbsorb":-0.00542,"prev/xiu/doubleAbsorb":0.04832,"after/block/doubleAbsorb":0.01322,"after/fly/doubleAbsorb":-0.00536,"rivalQi/small/doubleAbsorb":0.16398,"after/xiu/doubleAbsorb":0.17312,"afterKind/gather/doubleAbsorb":0.11156,"prev/doubleAbsorb/bo":-0.00705,"prev/doubleAbsorb/space":-0.00877,"prev/doubleAbsorb/tiger":0.01726,"after/tiger/doubleAbsorb":0.11625,"afterKind/attack/doubleAbsorb":0.07492,"prev/tiger/doubleAbsorb":0.05078,"prev/bo/tiger":-0.00697,"prev/bo/doubleAbsorb":0.05423,"prev/zhen/doubleAbsorb":0.01153,"prev/xiu/tiger":-0.00763,"own/absorb/xiu":0.09561,"own/absorb/zhen":0.15766,"own/absorb/na":-0.02989,"own/absorb/parry":-0.02989,"own/absorb/fly":-0.11049,"own/absorb/block":-0.03447,"own/absorb/absorb":-0.06771,"own/absorb/doubleAbsorb":-0.04311,"id/tripleAbsorb":0.46149,"own/absorb/tripleAbsorb":0.46149,"rival/other/tripleAbsorb":0.32304,"qi/low/tripleAbsorb":0.05806,"rivalQi/low/tripleAbsorb":0.09538,"own/absorb/bo":-0.21187,"own/absorb/dragon":-0.09575,"qi/small/tripleAbsorb":0.28862,"after/na/tripleAbsorb":0.04925,"afterKind/other/tripleAbsorb":0.03174,"prev/xiu/tripleAbsorb":0.15089,"own/absorb/double":-0.14671,"after/block/tripleAbsorb":0.04927,"afterKind/defense/tripleAbsorb":0.04329,"own/absorb/space":-0.13917,"rivalQi/small/tripleAbsorb":0.20459,"after/xiu/tripleAbsorb":0.20664,"afterKind/gather/tripleAbsorb":0.13317,"prev/tripleAbsorb/xiu":-0.02022,"prev/tripleAbsorb/zhen":0.02403,"prev/tripleAbsorb/bo":-0.00878,"prev/tripleAbsorb/dragon":-0.00952,"prev/tripleAbsorb/double":-0.01687,"prev/tripleAbsorb/space":-0.01971,"own/absorb/tiger":0.19429,"prev/tripleAbsorb/tiger":0.03823,"prev/tripleAbsorb/fly":-0.00979,"prev/tripleAbsorb/absorb":-0.00524,"after/tiger/tripleAbsorb":0.07557,"afterKind/attack/tripleAbsorb":0.0487,"prev/tripleAbsorb/tripleAbsorb":0.0388,"after/fly/tripleAbsorb":0.01967,"prev/tiger/tripleAbsorb":0.06066,"prev/zhen/space":-0.01605,"after/xiu/tiger":0.03086,"afterKind/gather/tiger":0.01989,"after/na/tiger":0.01288,"afterKind/other/tiger":0.0083,"after/na/space":0.00728,"prev/space/tripleAbsorb":0.02684,"after/parry/tiger":0.01144};
  const transitionReplies = {"resource":0.21652,"deny":0.06944,"gather":0.23349,"setup":0.12224,"defense":0.28323,"id/xiu":0.37612,"rival/other/xiu":0.54586,"qi/low/xiu":0.23885,"rivalQi/low/xiu":0.88905,"hit":0.7703,"id/zhen":0.1175,"rival/other/zhen":0.02037,"qi/low/zhen":-0.32533,"rivalQi/low/zhen":0.43421,"id/na":-0.58628,"rival/other/na":-0.30616,"qi/low/na":-0.13161,"rivalQi/low/na":-0.25067,"id/parry":-0.41527,"rival/other/parry":-0.30404,"qi/low/parry":-0.1174,"rivalQi/low/parry":-0.29439,"risk":-0.11127,"riskMax":-0.78032,"id/fly":0.04644,"rival/other/fly":-0.06153,"qi/low/fly":0.13399,"rivalQi/low/fly":-0.25253,"id/block":-0.55706,"rival/other/block":-0.3347,"qi/low/block":-0.15806,"rivalQi/low/block":-0.21052,"learned":0.62617,"qi/rich/xiu":-0.07538,"rivalQi/small/xiu":-0.30726,"after/xiu/xiu":-0.32602,"afterKind/gather/xiu":-0.28495,"rivalQi/small/zhen":-0.23671,"after/xiu/zhen":-0.17698,"afterKind/gather/zhen":-0.13625,"attack":-0.14565,"qigate":0.09153,"strength":0.33727,"id/bo":-0.33256,"rival/other/bo":-0.1723,"qi/rich/bo":-0.07448,"rivalQi/small/bo":-0.0079,"after/xiu/bo":-0.07372,"afterKind/gather/bo":-0.03547,"id/dragon":-0.42993,"rival/other/dragon":-0.19552,"qi/rich/dragon":-0.0725,"rivalQi/small/dragon":-0.057,"after/xiu/dragon":-0.05895,"afterKind/gather/dragon":-0.04755,"id/double":-0.29945,"rival/other/double":-0.14307,"qi/rich/double":-0.12408,"rivalQi/small/double":-0.09831,"after/xiu/double":-0.07218,"afterKind/gather/double":-0.04233,"id/space":-0.07602,"rival/other/space":0.01485,"qi/rich/space":-0.23,"rivalQi/small/space":-0.12184,"after/xiu/space":-0.06995,"afterKind/gather/space":-0.0593,"id/tiger":0.46382,"rival/other/tiger":0.33912,"qi/rich/tiger":0.04904,"rivalQi/small/tiger":0.28531,"after/xiu/tiger":0.04931,"afterKind/gather/tiger":0.02331,"qi/rich/na":-0.05623,"rivalQi/small/na":-0.08473,"after/xiu/na":-0.05267,"afterKind/gather/na":-0.04282,"qi/rich/parry":0.0126,"rivalQi/small/parry":-0.05418,"after/xiu/parry":-0.06001,"afterKind/gather/parry":-0.01955,"qi/rich/fly":-0.07044,"rivalQi/small/fly":0.14749,"after/xiu/fly":0.08304,"afterKind/gather/fly":0.03628,"qi/rich/block":-0.06038,"rivalQi/small/block":-0.10054,"after/xiu/block":-0.05992,"afterKind/gather/block":-0.04904,"id/cross":0.20719,"rival/other/cross":0.03564,"qi/rich/cross":0.03014,"rivalQi/small/cross":0.06972,"afterKind/gather/cross":-0.05571,"id/iceFire":0.17313,"qi/rich/iceFire":0.1335,"rivalQi/small/iceFire":0.03773,"after/xiu/iceFire":0.05895,"afterKind/gather/iceFire":0.05265,"after/tiger/xiu":0.03959,"afterKind/attack/xiu":0.00934,"prev/tiger/xiu":0.41174,"after/tiger/zhen":-0.11446,"afterKind/attack/zhen":-0.08968,"prev/tiger/zhen":0.26769,"afterKind/attack/bo":-0.06881,"prev/tiger/bo":-0.0922,"after/tiger/dragon":-0.09986,"afterKind/attack/dragon":-0.08778,"prev/tiger/dragon":-0.08695,"after/tiger/double":-0.0555,"afterKind/attack/double":-0.04795,"prev/tiger/double":-0.07875,"after/tiger/space":-0.09354,"afterKind/attack/space":-0.08849,"prev/tiger/space":-0.09431,"change":-0.03154,"after/tiger/tiger":0.22524,"afterKind/attack/tiger":0.14522,"prev/tiger/tiger":-0.19802,"after/tiger/na":-0.10455,"afterKind/attack/na":-0.08007,"prev/tiger/na":-0.08483,"after/tiger/parry":-0.1216,"afterKind/attack/parry":-0.06775,"prev/tiger/parry":-0.0958,"after/tiger/fly":0.29674,"afterKind/attack/fly":0.20571,"prev/tiger/fly":0.09632,"after/tiger/block":-0.07506,"afterKind/attack/block":-0.06604,"prev/tiger/block":-0.08171,"after/tiger/cross":0.00514,"afterKind/attack/cross":0.12691,"prev/tiger/cross":-0.00727,"after/tiger/iceFire":0.0706,"afterKind/attack/iceFire":0.04616,"prev/tiger/iceFire":-0.00842,"prev/iceFire/xiu":-0.01037,"prev/iceFire/zhen":-0.03313,"rivalQi/low/bo":-0.20379,"rivalQi/low/dragon":-0.19501,"prev/iceFire/dragon":-0.00704,"rivalQi/low/double":-0.07677,"prev/iceFire/double":-0.00661,"rivalQi/low/space":0.1165,"prev/iceFire/space":-0.00636,"rivalQi/low/tiger":0.0214,"prev/iceFire/na":-0.00664,"prev/iceFire/parry":0.02765,"prev/iceFire/fly":-0.01124,"prev/iceFire/block":-0.00798,"rivalQi/low/cross":0.11998,"rivalQi/low/iceFire":0.04581,"after/bigFly/xiu":0.4643,"afterKind/defense/xiu":0.3784,"prev/cross/xiu":-0.02507,"finish":0.14432,"after/bigFly/zhen":0.6245,"afterKind/defense/zhen":0.35115,"prev/cross/zhen":-0.02706,"after/bigFly/bo":-0.1651,"afterKind/defense/bo":-0.16214,"after/bigFly/dragon":-0.10443,"afterKind/defense/dragon":-0.14357,"prev/cross/dragon":-0.0051,"after/bigFly/double":-0.12409,"afterKind/defense/double":-0.06891,"prev/cross/double":-0.00571,"after/bigFly/space":-0.10412,"afterKind/defense/space":0.1194,"prev/cross/space":-0.00675,"after/bigFly/tiger":-0.04369,"afterKind/defense/tiger":0.01614,"prev/cross/tiger":-0.02209,"after/bigFly/na":-0.11665,"afterKind/defense/na":-0.16375,"prev/cross/na":-0.01335,"after/bigFly/parry":-0.13011,"afterKind/defense/parry":-0.10137,"prev/cross/parry":0.00876,"after/bigFly/fly":-0.08699,"afterKind/defense/fly":-0.13595,"after/bigFly/block":-0.09449,"afterKind/defense/block":-0.15754,"prev/cross/block":-0.01642,"after/bigFly/cross":0.02347,"afterKind/defense/cross":0.06571,"prev/cross/cross":-0.01636,"after/bigFly/iceFire":0.01967,"qi/ready/xiu":0.19588,"qi/ready/zhen":0.17925,"qi/ready/bo":-0.0829,"qi/ready/dragon":-0.11801,"qi/ready/double":-0.1525,"qi/ready/space":-0.12013,"qi/ready/tiger":0.04771,"qi/ready/na":-0.07238,"qi/ready/parry":-0.01991,"qi/ready/fly":-0.08599,"qi/ready/block":-0.0546,"qi/ready/cross":0.12526,"own/elbow/xiu":-0.12388,"own/elbow/zhen":-0.08341,"own/elbow/na":-0.02499,"own/elbow/fly":-0.03618,"id/elbow":0.3641,"own/elbow/elbow":0.3641,"qi/low/elbow":0.0391,"rivalQi/low/elbow":0.01842,"enemyPriorGatherMaybe":0.12341,"own/elbow/bo":-0.02233,"own/elbow/dragon":-0.04148,"own/elbow/double":-0.0524,"own/elbow/space":-0.05558,"own/elbow/tiger":-0.05271,"qi/rich/elbow":0.17183,"rivalQi/small/elbow":0.04025,"afterKind/gather/elbow":0.03734,"own/elbow/cross":0.0376,"prev/elbow/xiu":-0.00511,"prev/elbow/zhen":-0.00757,"prev/elbow/dragon":-0.00897,"prev/elbow/double":-0.01059,"prev/elbow/space":-0.0123,"prev/elbow/tiger":0.01265,"prev/elbow/fly":-0.01343,"prev/elbow/block":-0.00693,"after/tiger/elbow":0.07858,"afterKind/attack/elbow":0.05294,"prev/elbow/elbow":0.02127,"prev/elbow/cross":-0.01332,"id/truePalm":0.06598,"own/elbow/truePalm":0.06598,"after/tiger/truePalm":0.01168,"afterKind/attack/truePalm":0.02088,"prev/elbow/truePalm":0.05158,"rivalQi/rich/xiu":-0.25048,"after/parry/xiu":0.02195,"prev/truePalm/xiu":-0.03301,"rivalQi/rich/zhen":-0.09124,"after/parry/zhen":-0.11017,"rivalQi/rich/na":-0.03362,"after/parry/na":-0.03317,"prev/truePalm/na":-0.00981,"stun":0.02012,"rivalQi/rich/parry":0.0815,"after/parry/parry":0.09162,"prev/truePalm/parry":0.05307,"rivalQi/rich/fly":0.1073,"after/parry/fly":-0.02532,"prev/truePalm/fly":0.01421,"rivalQi/rich/block":-0.03732,"after/parry/block":-0.03692,"prev/truePalm/block":-0.01025,"after/double/xiu":0.00698,"prev/parry/xiu":-0.00577,"prev/parry/zhen":-0.00742,"rivalQi/rich/bo":-0.01768,"rivalQi/rich/dragon":-0.01575,"rivalQi/rich/double":-0.00678,"prev/parry/double":-0.00604,"rivalQi/rich/space":-0.02438,"prev/parry/space":-0.00593,"rivalQi/rich/tiger":-0.00692,"prev/parry/tiger":0.0055,"prev/parry/fly":-0.00825,"rivalQi/rich/elbow":0.11752,"rivalQi/rich/cross":0.01664,"prev/parry/cross":0.04867,"after/iceFire/xiu":-0.0113,"after/iceFire/zhen":0.00627,"after/iceFire/bo":-0.00837,"after/iceFire/dragon":-0.01255,"after/iceFire/double":-0.0126,"after/iceFire/space":-0.00959,"after/iceFire/tiger":0.01409,"after/iceFire/fly":-0.00684,"after/iceFire/elbow":-0.00534,"after/iceFire/cross":0.03573,"rivalQi/rich/truePalm":0.03283,"after/iceFire/truePalm":0.00809,"rivalQi/ready/xiu":-0.08683,"rivalQi/ready/zhen":-0.02989,"rivalQi/ready/bo":0.01321,"rivalQi/ready/dragon":-0.0117,"rivalQi/ready/double":-0.01278,"rivalQi/ready/space":-0.01969,"rivalQi/ready/na":-0.01207,"rivalQi/ready/fly":0.02792,"rivalQi/ready/block":-0.01371,"rivalQi/ready/elbow":0.06048,"rivalQi/ready/cross":-0.07166,"rivalQi/ready/truePalm":0.01963,"afterKind/defense/truePalm":0.00528,"after/parry/bo":0.0223,"after/parry/dragon":0.00919,"after/parry/double":-0.01457,"after/parry/space":-0.01749,"after/parry/tiger":-0.03106,"after/parry/elbow":0.0422,"afterKind/defense/elbow":0.07212,"prev/tiger/elbow":0.02907,"after/parry/cross":-0.00644,"after/parry/truePalm":0.0082,"prev/tiger/truePalm":-0.00805,"prev/cross/elbow":0.09134,"rival/absorb/xiu":-0.04532,"rival/absorb/zhen":-0.08069,"rival/absorb/na":-0.03467,"rival/absorb/parry":0.05097,"rival/absorb/fly":-0.05973,"rival/absorb/block":-0.01207,"after/moon/zhen":-0.01034,"rival/absorb/bo":-0.00843,"after/moon/bo":0.02991,"rival/absorb/dragon":-0.0546,"after/moon/dragon":-0.00514,"rival/absorb/double":-0.05428,"after/moon/double":-0.00518,"rival/absorb/space":-0.04306,"after/moon/space":-0.00956,"rival/absorb/tiger":-0.04475,"after/moon/parry":0.01515,"after/moon/fly":-0.01449,"rival/absorb/cross":0.08766,"after/moon/cross":-0.04226,"rival/absorb/iceFire":0.04125,"rivalQi/ready/iceFire":0.02762,"after/sunMoon/xiu":-0.05315,"after/sunMoon/zhen":-0.01447,"after/sunMoon/bo":-0.00588,"after/sunMoon/double":0.01654,"after/sunMoon/tiger":-0.0109,"after/sunMoon/na":-0.00652,"after/sunMoon/parry":0.02015,"after/sunMoon/block":-0.0077,"after/sunMoon/cross":-0.02115,"qi/small/xiu":-0.07726,"qi/small/zhen":-0.13891,"qi/small/bo":-0.12636,"qi/small/dragon":-0.13194,"qi/small/double":0.052,"qi/small/na":-0.17949,"qi/small/parry":-0.18673,"qi/small/block":-0.14476,"qi/small/elbow":0.04717,"qi/ready/elbow":0.01499,"prev/truePalm/double":-0.00729,"prev/truePalm/space":-0.00728,"prev/truePalm/tiger":-0.01513,"prev/truePalm/elbow":0.02955,"prev/truePalm/cross":0.01345,"after/fly/xiu":0.05564,"after/fly/zhen":0.24853,"after/fly/bo":-0.0567,"after/fly/dragon":-0.05327,"after/fly/double":-0.06968,"qi/small/space":0.29312,"after/fly/space":0.04746,"after/fly/na":-0.04516,"after/fly/parry":-0.05164,"after/fly/fly":-0.04149,"after/fly/block":-0.04856,"qi/ready/truePalm":0.03372,"after/zhen/bo":-0.00576,"after/zhen/tiger":0.10937,"after/zhen/parry":-0.02171,"after/zhen/elbow":-0.00788,"after/zhen/cross":0.0612,"after/fly/cross":0.02375,"own/iron/xiu":0.03988,"own/iron/zhen":-0.14007,"own/iron/na":-0.04629,"own/iron/parry":-0.05105,"own/iron/fly":-0.03636,"own/iron/block":-0.05127,"id/iron":-0.03215,"own/iron/iron":-0.03215,"rival/other/iron":-0.0225,"qi/low/iron":0.01009,"rivalQi/low/iron":0.01434,"id/chain":-0.05815,"own/iron/chain":-0.05815,"rival/other/chain":-0.04071,"qi/low/chain":-0.0265,"rivalQi/low/chain":-0.00916,"rivalQi/small/iron":-0.03524,"after/xiu/iron":0.03811,"afterKind/gather/iron":0.02456,"rivalQi/small/chain":-0.02864,"after/xiu/chain":-0.01236,"afterKind/gather/chain":-0.00797,"after/na/xiu":0.16872,"afterKind/other/xiu":0.01164,"after/na/zhen":-0.15115,"afterKind/other/zhen":0.021,"own/iron/bo":0.16032,"after/na/bo":0.13725,"afterKind/other/bo":0.07354,"own/iron/dragon":0.07393,"after/na/dragon":0.06746,"afterKind/other/dragon":0.02954,"own/iron/double":0.12096,"afterKind/other/double":-0.01449,"own/iron/space":0.02141,"afterKind/other/space":-0.01572,"after/na/tiger":0.02868,"afterKind/other/tiger":0.08434,"after/na/na":-0.03666,"afterKind/other/na":-0.03065,"after/na/parry":-0.04043,"afterKind/other/parry":-0.02692,"after/na/fly":-0.05788,"afterKind/other/fly":-0.05463,"after/na/block":-0.04046,"afterKind/other/block":-0.02646,"after/na/iron":-0.07573,"afterKind/other/iron":-0.04881,"after/na/chain":-0.0243,"afterKind/other/chain":-0.01566,"afterKind/other/cross":-0.01674,"after/tiger/iron":-0.0308,"afterKind/attack/iron":-0.01985,"after/tiger/chain":-0.00937,"afterKind/attack/chain":-0.00604,"afterKind/defense/iron":0.00948,"qi/small/tiger":0.1766,"qi/small/iron":-0.0328,"qi/small/chain":-0.01648,"rival/iron/xiu":-0.03868,"rival/iron/zhen":-0.0207,"rival/iron/fly":0.01873,"rival/iron/elbow":0.10046,"after/chain/xiu":-0.00989,"after/chain/na":0.01699,"afterKind/other/elbow":0.02734,"prev/na/elbow":0.00507,"rival/iron/bo":-0.0056,"rival/iron/dragon":-0.00608,"rival/iron/double":-0.0072,"rival/iron/space":-0.00741,"after/sunMoon/elbow":0.04973,"after/cross/xiu":-0.014,"after/cross/zhen":-0.01107,"after/cross/bo":-0.00924,"after/cross/dragon":-0.00679,"after/cross/double":-0.00879,"after/cross/space":-0.01073,"after/cross/parry":0.03656,"after/cross/fly":-0.01008,"after/cross/block":-0.00519,"rival/iron/truePalm":-0.0245,"after/cross/truePalm":0.016,"after/cross/elbow":-0.00998,"after/thunder/elbow":0.02132,"rival/mark/xiu":-0.05892,"rival/mark/zhen":-0.02598,"rival/mark/na":-0.00968,"rival/mark/parry":-0.01254,"rival/mark/block":-0.01189,"after/sun/xiu":-0.02586,"after/sun/zhen":-0.00964,"after/sun/parry":-0.00562,"after/sun/fly":-0.01166,"prev/iron/fly":-0.00501,"prev/iron/iron":-0.01002,"rival/mark/space":-0.00692,"rival/mark/cross":0.03771,"after/cross/cross":0.06035,"dangerLast":-0.04325,"after/thunder/truePalm":-0.01645,"prev/double/tiger":0.01142,"prev/double/parry":-0.00872,"after/sun/bo":-0.00535,"after/sun/dragon":-0.00586,"after/sun/space":-0.00801,"after/sun/elbow":0.00821,"after/sun/cross":-0.02008,"id/mark":-0.0175,"qi/rich/mark":-0.01544,"id/iceRain":0.04234,"qi/rich/iceRain":0.03176,"prev/iceRain/tiger":-0.00836,"afterKind/attack/mark":-0.0061,"afterKind/defense/iceRain":0.02456,"prev/bo/parry":-0.00789,"after/dragon/tiger":-0.00528,"after/dragon/cross":0.01665,"rival/absorb/elbow":0.06804,"rival/absorb/truePalm":0.03837,"own/absorb/xiu":0.36467,"own/absorb/zhen":0.47424,"own/absorb/na":-0.18172,"own/absorb/parry":-0.19835,"own/absorb/fly":-0.17929,"own/absorb/block":-0.13098,"id/absorb":-0.08701,"own/absorb/absorb":-0.02483,"rivalQi/low/absorb":-0.03814,"id/doubleAbsorb":0.58467,"own/absorb/doubleAbsorb":-0.12699,"qi/low/doubleAbsorb":0.15407,"rivalQi/low/doubleAbsorb":0.03831,"id/tripleAbsorb":0.50324,"own/absorb/tripleAbsorb":0.50324,"qi/low/tripleAbsorb":0.06132,"rivalQi/low/tripleAbsorb":-0.00585,"afterKind/other/absorb":0.00866,"afterKind/other/doubleAbsorb":0.01288,"afterKind/other/tripleAbsorb":-0.00853,"prev/tripleAbsorb/zhen":0.03107,"prev/tripleAbsorb/na":-0.00572,"prev/tripleAbsorb/parry":-0.00618,"prev/tripleAbsorb/block":-0.00643,"prev/tripleAbsorb/doubleAbsorb":-0.01161,"afterKind/gather/doubleAbsorb":0.25235,"prev/doubleAbsorb/zhen":-0.02083,"own/absorb/double":-0.18126,"prev/doubleAbsorb/na":-0.00751,"prev/doubleAbsorb/parry":-0.00845,"prev/doubleAbsorb/block":-0.0082,"rivalQi/small/absorb":-0.01842,"afterKind/attack/absorb":-0.0168,"prev/doubleAbsorb/absorb":-0.00583,"rivalQi/small/doubleAbsorb":0.34173,"afterKind/attack/doubleAbsorb":0.0443,"prev/doubleAbsorb/doubleAbsorb":0.04165,"own/absorb/bo":-0.1652,"own/absorb/dragon":-0.16777,"own/absorb/space":0.05138,"own/absorb/tiger":0.05714,"qi/ready/doubleAbsorb":0.03437,"own/absorb/cross":0.05092,"own/absorb/iceFire":0.01833,"after/tiger/absorb":-0.02607,"after/tiger/doubleAbsorb":0.06874,"prev/iceFire/doubleAbsorb":0.01601,"prev/doubleAbsorb/tiger":0.07888,"qi/rich/absorb":-0.00928,"qi/rich/doubleAbsorb":-0.02265,"after/sun/iceFire":0.02276,"after/cross/iceFire":-0.01069,"prev/fly/parry":-0.02269,"prev/fly/cross":0.01986,"prev/truePalm/truePalm":-0.0052,"after/truePalm/tiger":-0.01121,"after/truePalm/cross":0.0261,"after/truePalm/truePalm":0.01309,"prev/iron/tiger":0.00544,"prev/tripleAbsorb/tiger":0.08475,"qi/rich/tripleAbsorb":0.03975,"afterKind/attack/tripleAbsorb":0.02518,"afterKind/defense/absorb":-0.03452,"after/parry/doubleAbsorb":-0.01049,"afterKind/defense/doubleAbsorb":-0.03287,"after/parry/tripleAbsorb":-0.00676,"prev/tiger/doubleAbsorb":0.02197,"after/fly/iceFire":-0.01553,"after/bo/cross":0.05025,"after/bo/iceFire":0.01443,"own/elbow/parry":0.06618,"prev/elbow/parry":-0.00842,"qi/rich/zhen":0.37311,"prev/fly/zhen":-0.05552,"prev/fly/bo":-0.00951,"prev/fly/double":0.02391,"prev/fly/tiger":0.02433,"prev/fly/fly":0.15765,"after/zhen/xiu":-0.05918,"after/zhen/zhen":-0.03376,"after/zhen/dragon":-0.02278,"after/zhen/na":-0.0184,"after/zhen/fly":-0.02408,"after/zhen/block":-0.02024,"rival/iron/block":-0.00985,"after/fly/elbow":0.07758,"prev/double/zhen":-0.03356,"prev/double/fly":0.00624,"rival/elbow/xiu":-0.06997,"rival/elbow/zhen":0.2103,"rival/elbow/na":-0.05445,"rival/elbow/parry":-0.01383,"rival/elbow/fly":-0.07259,"rival/elbow/elbow":0.08637,"after/elbow/xiu":-0.13972,"after/elbow/zhen":0.18695,"after/elbow/na":-0.02745,"after/elbow/fly":-0.02574,"rival/elbow/bo":-0.04171,"rival/elbow/dragon":-0.03898,"rival/elbow/double":-0.04973,"rival/elbow/space":-0.00507,"rival/elbow/tiger":0.0525,"rival/elbow/cross":-0.01916,"rival/elbow/truePalm":0.03232,"after/elbow/bo":-0.02237,"after/elbow/dragon":-0.02076,"after/elbow/double":-0.01775,"after/elbow/space":-0.02348,"after/elbow/tiger":0.10423,"after/elbow/elbow":0.02896,"after/elbow/cross":-0.02186,"after/elbow/truePalm":0.01878,"afterKind/other/truePalm":0.0121,"prev/zhen/tiger":0.16307,"prev/zhen/parry":-0.03364,"prev/zhen/elbow":0.00565,"prev/zhen/cross":0.00774,"rival/mark/fly":0.0955,"id/bigFly":-0.05315,"own/elbow/bigFly":0.00535,"qi/low/bigFly":0.01499,"rivalQi/low/bigFly":-0.18608,"afterKind/other/bigFly":-0.02226,"prev/elbow/bigFly":-0.00775,"after/zhen/bigFly":-0.00544,"afterKind/defense/bigFly":-0.0413,"prev/fly/bigFly":-0.00649,"prev/xiu/bo":-0.04872,"prev/xiu/parry":-0.11862,"prev/xiu/fly":-0.09773,"prev/xiu/elbow":0.01099,"qi/small/bigFly":-0.05209,"prev/tiger/bigFly":-0.06203,"rivalQi/rich/bigFly":0.12701,"after/sun/bigFly":0.07531,"afterKind/gather/bigFly":0.09067,"qi/rich/bigFly":-0.04264,"afterKind/attack/bigFly":-0.03129,"after/sunMoon/bigFly":0.04227,"after/parry/bigFly":0.09485,"prev/bigFly/bo":-0.01009,"prev/bigFly/double":-0.00958,"prev/bigFly/tiger":0.01902,"prev/bigFly/parry":0.02117,"after/tiger/bigFly":-0.01819,"prev/bigFly/bigFly":0.01103,"after/thunder/tiger":0.00776,"rival/absorb/bigFly":0.15132,"after/na/bigFly":-0.00837,"rivalQi/ready/bigFly":0.11062,"after/iceFire/bigFly":0.01469,"after/cross/bigFly":-0.0134,"after/space/tiger":-0.01054,"after/space/parry":-0.00854,"prev/xiu/xiu":-0.15659,"prev/xiu/zhen":0.13872,"prev/xiu/dragon":-0.08002,"prev/xiu/na":-0.1224,"qi/small/fly":0.05727,"prev/xiu/block":-0.11431,"prev/xiu/iron":-0.02549,"prev/xiu/chain":-0.01314,"prev/xiu/double":-0.06772,"prev/double/xiu":0.04472,"prev/double/na":-0.00772,"prev/double/block":-0.00835,"prev/dragon/xiu":0.03082,"prev/dragon/zhen":-0.0054,"prev/dragon/fly":-0.00863,"after/zhen/double":0.02316,"after/zhen/iron":0.01604,"prev/fly/xiu":-0.09425,"prev/fly/na":-0.01832,"prev/fly/block":-0.02169,"prev/fly/iron":-0.00517,"own/other/xiu":0.09545,"own/other/zhen":-0.13326,"own/other/na":-0.33329,"own/other/parry":-0.23205,"own/other/fly":0.29828,"own/other/block":-0.32855,"own/other/absorb":-0.06218,"rival/other/absorb":-0.08986,"own/other/doubleAbsorb":0.71166,"rival/other/doubleAbsorb":0.44368,"prev/doubleAbsorb/xiu":-0.06539,"after/na/absorb":-0.00658,"after/na/doubleAbsorb":0.03564,"own/other/bo":-0.30536,"own/other/dragon":-0.29461,"qi/small/absorb":-0.0471,"after/bigFly/absorb":-0.03175,"prev/xiu/absorb":-0.00808,"qi/small/doubleAbsorb":0.27271,"after/bigFly/doubleAbsorb":-0.04012,"prev/xiu/doubleAbsorb":0.14657,"after/block/xiu":0.10446,"after/block/zhen":-0.18421,"after/block/bo":-0.04634,"after/block/dragon":-0.05149,"own/other/double":-0.18675,"after/block/double":0.07826,"after/block/na":-0.04072,"after/block/parry":-0.04547,"after/block/fly":-0.03309,"after/block/block":-0.04425,"after/block/absorb":-0.01472,"after/block/doubleAbsorb":-0.01048,"after/xiu/absorb":-0.00536,"after/xiu/doubleAbsorb":0.39158,"prev/double/doubleAbsorb":0.00742,"own/other/tiger":0.46054,"qi/low/tiger":0.07451,"prev/tiger/absorb":-0.00581,"prev/xiu/tiger":0.13819,"after/tiger/bo":-0.07689,"own/other/space":-0.09323,"after/block/space":0.2433,"prev/xiu/space":0.13563,"prev/space/xiu":-0.02054,"prev/space/zhen":0.02061,"prev/space/na":-0.01424,"prev/space/parry":-0.01648,"prev/space/fly":-0.02475,"prev/space/block":-0.01551,"prev/space/absorb":-0.00671,"prev/space/doubleAbsorb":0.05953,"prev/doubleAbsorb/bo":-0.00687,"prev/doubleAbsorb/dragon":-0.00628,"prev/doubleAbsorb/space":0.00593,"qi/ready/absorb":-0.00789,"after/fly/absorb":-0.01014,"after/fly/doubleAbsorb":0.01218,"prev/fly/dragon":-0.0087,"prev/fly/doubleAbsorb":0.03058,"prev/iron/xiu":0.00721,"prev/iron/zhen":-0.00642,"prev/iron/bo":0.02173,"prev/space/bo":-0.01455,"prev/space/dragon":-0.00664,"prev/space/double":0.00955,"prev/zhen/xiu":0.07433,"prev/zhen/zhen":-0.04941,"prev/zhen/bo":-0.03588,"prev/zhen/dragon":-0.02492,"prev/zhen/double":-0.02206,"prev/zhen/space":-0.04611,"prev/zhen/na":-0.03009,"prev/zhen/fly":-0.02643,"prev/zhen/block":-0.02221,"after/block/tiger":-0.00771,"after/zhen/space":0.01614,"prev/zhen/absorb":-0.01099,"prev/zhen/doubleAbsorb":-0.02495,"rival/other/tripleAbsorb":0.32037,"qi/small/tripleAbsorb":0.23474,"after/bigFly/tripleAbsorb":-0.03142,"prev/xiu/tripleAbsorb":0.10501,"after/block/tripleAbsorb":0.05492,"prev/tripleAbsorb/xiu":-0.05983,"prev/tripleAbsorb/dragon":-0.00658,"prev/tripleAbsorb/fly":-0.01124,"prev/tripleAbsorb/tripleAbsorb":0.01436,"after/na/tripleAbsorb":0.00787,"qi/ready/tripleAbsorb":0.04161,"after/fly/tripleAbsorb":-0.01697,"prev/zhen/tripleAbsorb":0.10076,"rivalQi/small/tripleAbsorb":0.33296,"after/xiu/tripleAbsorb":0.42071,"afterKind/gather/tripleAbsorb":0.27112,"prev/tripleAbsorb/space":-0.01014,"after/tiger/tripleAbsorb":0.03907,"prev/tiger/tripleAbsorb":0.08505,"prev/space/space":0.00894,"prev/bo/xiu":0.02142,"prev/bo/zhen":-0.01901,"qi/low/bo":0.03431,"prev/bo/bo":0.0124,"prev/bo/na":-0.00685,"prev/bo/fly":-0.0098,"prev/bo/block":0.02122,"prev/fly/space":-0.00579,"rival/solar/xiu":-0.06969,"rival/solar/zhen":-0.02105,"rival/solar/na":-0.00877,"rival/solar/parry":-0.01147,"rival/solar/fly":0.11214,"rival/solar/block":-0.00998,"rival/solar/double":0.04786,"rival/solar/space":-0.0056,"rival/solar/tiger":-0.02698,"after/space/xiu":-0.00502,"after/space/zhen":-0.0185,"after/space/na":-0.00672,"after/space/fly":0.05345,"after/space/block":-0.0095,"after/space/double":0.02083,"own/other/cross":0.11868,"prev/xiu/cross":0.04694,"own/other/bigFly":0.12987,"rival/other/bigFly":-0.14681,"qi/ready/bigFly":0.03988,"rivalQi/small/bigFly":-0.08609,"after/xiu/bigFly":-0.06456,"after/bigFly/bigFly":-0.10191,"after/fly/bigFly":-0.04912,"prev/zhen/bigFly":-0.03559,"after/moon/xiu":-0.03714,"after/moon/bigFly":0.08768,"prev/bo/space":-0.00598,"prev/block/xiu":0.00856,"prev/block/zhen":-0.01099,"prev/block/space":0.0198,"prev/space/bigFly":0.02346,"prev/bigFly/xiu":-0.0133,"prev/bigFly/zhen":-0.01738,"prev/bigFly/na":-0.00511,"prev/bigFly/block":-0.00727,"prev/bo/tripleAbsorb":0.00837,"prev/bigFly/dragon":-0.00995,"prev/bigFly/space":-0.01302,"prev/bigFly/cross":0.02875,"prev/cross/bigFly":0.04612,"after/space/bigFly":-0.01174,"prev/parry/bigFly":-0.00897,"after/bo/xiu":-0.02333,"after/bo/zhen":0.01363,"after/bo/bo":-0.00656,"after/bo/dragon":-0.0102,"after/bo/double":-0.01013,"after/bo/space":-0.01504,"after/bo/bigFly":-0.00795,"after/dragon/xiu":0.02661,"after/dragon/zhen":-0.00779,"after/dragon/bigFly":-0.00768,"own/other/iceFire":0.1548,"rival/other/iceFire":0.07994,"prev/xiu/iceFire":0.10142,"prev/iceFire/bigFly":0.0526,"rival/elbow/block":-0.01145,"rival/elbow/absorb":0.02895,"rival/elbow/doubleAbsorb":-0.03441,"rival/elbow/tripleAbsorb":0.0319,"own/absorb/bigFly":-0.18837,"rival/elbow/bigFly":-0.031,"after/elbow/absorb":0.02001,"after/elbow/doubleAbsorb":-0.01566,"after/elbow/tripleAbsorb":-0.0211,"after/elbow/bigFly":-0.02418,"prev/tripleAbsorb/bigFly":-0.00935,"own/elbow/block":-0.04626,"prev/elbow/na":0.00575,"prev/truePalm/zhen":-0.01393,"prev/cross/bo":-0.0051,"qi/rich/truePalm":0.01317,"rivalQi/small/truePalm":-0.00957,"after/doubleAbsorb/elbow":0.01347,"own/absorb/mark":-0.0175,"rival/other/mark":-0.01225,"prev/tiger/mark":-0.00718,"qi/ready/mark":0.00592,"rivalQi/small/mark":-0.00877,"after/xiu/mark":-0.00607,"after/tiger/mark":-0.00947,"prev/absorb/xiu":0.01827,"prev/absorb/tiger":-0.00844,"prev/zhen/iceFire":0.01531,"prev/mark/zhen":0.0081,"rival/iron/bigFly":-0.01071,"own/absorb/iceRain":0.04234,"rival/other/iceRain":0.02964,"rivalQi/low/iceRain":0.02752,"prev/xiu/iceRain":0.02625,"after/bigFly/iceRain":0.04006,"prev/iceRain/doubleAbsorb":0.01512,"prev/bo/chain":-0.00741};
  const earlyReplyWeight = /* early reply fit weight */ 0.61;
  const hasFittedReplies = Object.keys(learnedReplies).length > 0;
  const hasEarlyReplies = Object.keys(earlyReplies).length > 0;
  const hasTransitionReplies = Object.keys(transitionReplies).length > 0;
  const advancedSkills = new Set(globalThis.XIU_DATA.skills.filter(card => card.tier > 0).map(card => card.id));
  const thirdTier = new Set(globalThis.XIU_DATA.skills.filter(card => card.tier === 3).map(card => card.id));
  const thirdTierGroups = globalThis.XIU_DATA.groups.filter(group => group.tier === 3);

  function copyProfile(save) {
    return {
      ...save,
      learned: [...save.learned],
      disabled: [...save.disabled],
      order: [...save.order],
      ratings: { ...save.ratings },
    };
  }

  function chooseBuild(save, publicSkills, previousOwn, publicDisabled) {
    if (save.points >= 4 && save.points <= 8 && publicSkills.has("elbow") && save.lastDecisiveResult === "lose") {
      return save.points === 4 ? fourPointElbowCounter : midPointElbowCounter;
    }
    if (save.mode === "normal" && save.points >= 7 && save.points <= 8
      && publicSkills.has("burst") && publicSkills.has("tigerUpgrade")
      && !publicDisabled.includes("burst") && !publicDisabled.includes("tigerUpgrade")) return burstMirrorBuild;
    if (save.points < 3 && ![...publicSkills].some(id => advancedSkills.has(id))) return initialBuild;
    if (!save.ratings.full && save.points < 12) {
      if (save.points >= 6 && publicSkills.has("tripleAbsorb") && !publicSkills.has("bigFly")) return antiAbsorbBuild;
      return defaultBuild;
    }
    if (save.points >= 12) {
      const openingMatch = !save.lastDecisiveResult && save.wins === 0 && save.losses === 0
        && ![...previousOwn].some(id => advancedSkills.has(id));
      if (openingMatch || publicSkills.has("elbow") || publicSkills.has("truePalm")) return guardElbowBuild;
      if (!save.lastDecisiveResult || save.lastDecisiveResult === "win") return absorptionBuild;
      if (publicSkills.has("tripleAbsorb")) return ironBuild;
      return elbowBuild;
    }
    if (publicSkills.has("elbow") || publicSkills.has("tripleAbsorb")) return defaultBuild;
    if (save.points >= 10 && !publicSkills.has("chain")) return absorptionBuild;
    return solarCrossBuild;
  }

  function allocate(save, opponentPublicBuild) {
    const engine = globalThis.XiuEngine;
    const known = new Set(opponentPublicBuild?.learned || opponentPublicBuild?.knownSkills?.map(card => card.id) || []);
    const working = copyProfile(save);
    engine.resetTree(working, true);
    const build = chooseBuild(working, known, new Set(save.learned), opponentPublicBuild?.disabled || []);
    let result = working;
    for (const group of build) {
      while (engine.treeStatus(result, group).available) {
        const next = copyProfile(result);
        if (!engine.unlock(next, group).ok) break;
        const full = engine.getRatings(next).full;
        if (!result.ratings.full && full && !["S", "A"].includes(full.grade)) break;
        result = next;
      }
    }
    Object.assign(save, {
      learned: result.learned, disabled: result.disabled, points: result.points, ratings: result.ratings,
    });
    return save;
  }

  function pick(card) {
    return { kind: card.kind === "domain" ? "domain" : "skill", id: card.id };
  }

  function cardKey(card) {
    return card.kind === "domain" ? "domain/" + card.id : card.id;
  }

  function forecast(view) {
    const engine = globalThis.XiuEngine;
    const side = view.side === "player" ? "player" : "enemy";
    const rivalSide = side === "player" ? "enemy" : "player";
    const ours = engine.createSave("预测己方", view.mode);
    const theirs = engine.createSave("预测对方", view.mode);
    ours.learned = [...view.own.learned];
    ours.disabled = [...(view.own.disabled || [])];
    theirs.learned = view.rival.knownSkills.map(card => card.id);
    theirs.disabled = [...(view.rival.disabled || [])];
    const profiles = side === "player" ? [ours, theirs] : [theirs, ours];
    const match = engine.createMatch(profiles[0], () => 0.5, profiles[1]);
    const habits = [];
    for (let index = 0; index < view.rival.revealed.length; index++) {
      const ownCard = view.ownRevealed[index];
      const rivalCard = view.rival.revealed[index];
      if (index >= view.rival.revealed.length - 24) habits.push({
        ownQi: match[side].qi, qi: match[rivalSide].qi, hp: match[rivalSide].hp,
        after: index ? cardKey(view.ownRevealed[index - 1]) : "", id: cardKey(rivalCard), ours: cardKey(ownCard),
      });
      const cards = side === "player" ? [ownCard, rivalCard] : [rivalCard, ownCard];
      const step = engine.resolveTurn(match, pick(cards[0]), pick(cards[1]));
      if (!step.ok || step.damage[side === "player" ? 0 : 1] !== ownCard.damage
        || step.damage[side === "player" ? 1 : 0] !== rivalCard.damage) return null;
      engine.continueTurn(match);
    }
    if (match.round !== view.round || Math.abs(match[side].qi - view.own.qi) > 1e-7
      || match[side].hp !== view.own.hp || match[side].domain !== view.own.domain) return null;
    if (Number.isInteger(view.own.skillStreak) && (match[side].skillStreak !== view.own.skillStreak
      || match[side].lastSkill !== view.own.lastSkill)) return null;
    return { match, side, rivalSide, habits, after: view.ownRevealed.length ? cardKey(view.ownRevealed.at(-1)) : "" };
  }

  function cloneActor(actor) {
    return { ...actor, used: { ...actor.used }, sealed: [...actor.sealed], free: { ...actor.free }, marks: { ...actor.marks } };
  }

  function transition(match, side, ourCard, rivalCard) {
    const copy = { ...match, log: [], player: cloneActor(match.player), enemy: cloneActor(match.enemy),
      clash: match.clash ? [...match.clash] : null };
    const cards = side === "player" ? [ourCard, rivalCard] : [rivalCard, ourCard];
    const step = globalThis.XiuEngine.resolveTurn(copy, pick(cards[0]), pick(cards[1]));
    if (!step.ok) return null;
    globalThis.XiuEngine.continueTurn(copy);
    return copy;
  }

  function options(match, side) {
    const engine = globalThis.XiuEngine;
    return [...engine.listSkills(match, side), ...engine.listDomains(match, side)].filter(card => card.available);
  }

  function battleState(actor) {
    const has = id => actor.learned.includes(id) && !actor.disabled.includes(id);
    const tigerReady = has("tigerUpgrade");
    const qi = actor.qi;
    const lowCostAttack = tigerReady ? (qi >= 1 ? 0.14 : 0)
      : 0.025 * Math.min(qi, 5) + (qi >= 3 ? 0.07 : 0);
    const crossReserve = has("cross") ? Math.min(qi, 4) * 0.043 : 0;
    const tertiaryAttack = [...highAttack].some(has);
    const sustainedPressure = tertiaryAttack ? 0.10 * Math.log1p(Math.min(qi, 60) / 8) : 0;
    const domain = actor.domain ? (actor.domain === "iceRain" ? 0.39 : 0.29) : 0;
    const marked = actor.domains.includes("iceRain") ? Math.min(5, Math.max(0, ...Object.values(actor.marks))) * 0.042 : 0;
    const absorbed = actor.domains.includes("iceFire") ? Math.min(5, actor.absorbHits) * 0.035 : 0;
    const domainProgress = actor.domain ? 0 : Math.min(3, actor.domainParries) * (actor.domains.length ? 0.055 : 0)
      + (actor.domains.includes("elbow") ? Math.min(actor.elbowStreak, 3) * 0.062 : 0) + marked + absorbed;
    const offense = Math.min(actor.truePalmCharges, 4) * 0.098
      + Math.min(8, Object.values(actor.free).reduce((sum, value) => sum + value, 0)) * 0.045;
    const mobilityLoss = actor.sealed.reduce((sum, id) => sum + (sealedValue[id] || 0.045), 0);
    const guardCooldown = actor.skillStreak >= 2 && (actor.lastSkill === "bigFly"
      || (actor.lastSkill === "zhen" && has("tigerFormation"))) ? 0.085 : 0;
    return (actor.hp - 1) * 0.86 + 0.12 * Math.log1p(Math.min(qi, 30))
      + lowCostAttack + crossReserve + sustainedPressure + domain + domainProgress + offense - mobilityLoss - guardCooldown;
  }

  function advantage(match, side, rivalSide) {
    if (match.result === "draw") return -0.055;
    if (match.result) return (match.result === "win") === (side === "player") ? 5.6 : -5.6;
    const own = match[side];
    const rival = match[rivalSide];
    const lock = (rival.attackStunRound === match.round ? 0.14 : 0)
      - (own.attackStunRound === match.round ? 0.14 : 0);
    const elbowCooldown = actor => {
      if (actor.elbowCooldownRound !== match.round) return 0;
      const canPay = actor.domain === "elbow" && !actor.elbowLastCross && actor.qi >= 10;
      return canPay ? 0.045 : 0.23;
    };
    const elbow = elbowCooldown(rival) - elbowCooldown(own);
    return battleState(own) - battleState(rival) + lock + elbow;
  }

  function normalized(weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    return weights.map(weight => weight / total);
  }

  function defaultLikelihood(card, actor, rival) {
    if (card.kind === "domain") return 2.6;
    if (card.kind === "gather") {
      const active = id => actor.learned.includes(id) && !actor.disabled.includes(id);
      const multiplier = (active("burst") ? 2 : 1) * (active("burstUpgrade2") ? 2 : 1);
      const gain = Math.min(28, (card.gather || 0) * multiplier);
      return (0.52 + 0.11 * gain + (actor.qi < 2 ? 0.46 : 0)) * (actor.qi > 18 ? 0.55 : 1);
    }
    if (card.kind === "attack") return 0.31 + 0.20 * Math.min(5, card.attack / Math.max(1, card.cost))
      + (rival.qi < 1 && card.attack > 2 ? 0.25 : 0) + (card.id === "cross" || card.id === "truePalm" ? 0.67 : 0);
    if (card.id === "elbow") return actor.elbowStreak > 0 ? 2.85 : 1.65;
    if (["absorb", "doubleAbsorb", "tripleAbsorb"].includes(card.id)) return card.id === "tripleAbsorb" ? 1.34 : 0.69;
    if (card.id === "mark") return actor.learned.includes("markUpgrade") && !actor.disabled.includes("markUpgrade") ? 1.05 : 0.46;
    if (card.id === "chain") return actor.learned.includes("chainUpgrade") && !actor.chainHeals ? 1.22 : 0.48;
    if (card.id === "zhen" || card.id === "bigFly" || card.id === "fly") return 0.49;
    if (card.id === "parry") return rival.learned.some(id => ["cross", "iceRain", "iceFire", "thunder", "truePalm"].includes(id)) ? 0.78 : 0.13;
    return 0.14;
  }

  function anticipatedActions(ourMoves, actor, rival, habits) {
    const guesses = ourMoves.map(card => defaultLikelihood(card, actor, rival));
    const histories = habits.slice(-8);
    histories.forEach((record, index) => {
      const choice = ourMoves.findIndex(card => cardKey(card) === record.ours);
      if (choice === -1) return;
      guesses[choice] += (0.76 ** (histories.length - 1 - index))
        / (1 + Math.abs(record.ownQi - actor.qi) * 0.16);
    });
    return normalized(guesses);
  }

  function reaction(card, lastMove) {
    if ((card.id === "cross" && lastMove === "bigFly") || (card.id === "bo" && lastMove === "iceFire")
      || (card.id === "na" && (lastMove === "iron" || lastMove === "chain"))) return 2.65;
    if (card.id === "parry" && (lastMove === "cross" || highAttack.has(lastMove))) return 2.1;
    if (vulnerableGather.has(lastMove) && (card.id === "cross" || card.id === "elbow")) return 1.8;
    if ((lastMove === "sunMoon" && card.id === "double") || (lastMove === "sun" && card.id === "dragon")) return 1.75;
    if (lastMove === "elbow" && card.id === "absorb") return 1.7;
    if (card.id === "tiger" && lastMove === "parry") return 1.65;
    return 1;
  }

  function calibrateFromPractice(prior, moves, actor, round, lastMove) {
    // These counts came from live GPT training games with an independent holdout save.
    const blend = (id, selected, legal) => {
      const index = moves.findIndex(card => cardKey(card) === id);
      if (index < 0 || prior[index] >= 1) return;
      const previous = prior[index];
      const adjusted = (previous * 19 + selected) / (19 + legal);
      const scale = (1 - adjusted) / (1 - previous);
      prior.forEach((probability, column) => { prior[column] = column === index ? adjusted : probability * scale; });
    };
    if (round === 1) {
      if (actor.learned.includes("chain")) blend("chain", 3, 3);
      else if (actor.learned.includes("elbow")) blend("sunMoon", 2, 3);
      else if (actor.learned.includes("iceFire")) blend("sunMoon", 3, 3);
    }
    else blend("iceFire", 8, 15);
    if (lastMove === "bigFly") blend("cross", 2, 6);
    if (lastMove === "cross") blend("parry", 3, 11);
    if (gatherCards.has(lastMove)) blend("elbow", 6, 8);
    else if (globalThis.XIU_DATA.skills.some(card => card.id === lastMove && card.kind === "attack")) blend("elbow", 6, 17);
    return prior;
  }

  function learnedBuild(actor) {
    const classes = [["elbow", "elbow"], ["chain", "iron"], ["tripleAbsorb", "absorb"], ["mark", "mark"], ["sunMoon", "solar"]];
    return classes.find(([skill]) => actor.learned.includes(skill))?.[1] || "other";
  }

  function fittedColumns(moves, options, cells, match, side, rivalSide, habits, after, coefficients = learnedReplies) {
    const us = match[side];
    const them = match[rivalSide];
    const ourDamage = side === "player" ? 0 : 1;
    const theirDamage = 1 - ourDamage;
    const ownBuild = learnedBuild(them);
    const rivalBuild = learnedBuild(us);
    const recent = habits.slice(-8);
    const close = value => Math.max(-1, Math.min(1, value / 10));
    const band = value => value < 1 ? "low" : value < 4 ? "small" : value < 9 ? "ready" : "rich";
    const optionPrior = options.map((card, index) => {
      const id = cardKey(card);
      const historyMass = recent.reduce((mass, turn, i) => mass + (turn.ours === id ? 0.8 ** (recent.length - i - 1) : 0), 0);
      const gather = card.kind === "gather" ? 0.3 + 0.06 * (card.gather || 0) + (us.qi < 4 ? 0.25 : 0) : 0;
      const attack = card.kind === "attack" ? 0.20 + 0.05 * card.attack : 0;
      const counter = ["parry", "elbow", "na", "bigFly", "fly", "zhen", "block"].includes(card.id) ? 0.28 : 0;
      return { index, id, weight: 0.10 + gather + attack + counter + historyMass * 0.95 + (card.kind === "domain" ? 0.3 : 0) };
    }).sort((a, b) => b.weight - a.weight).slice(0, 9);
    const mass = optionPrior.reduce((total, option) => total + option.weight, 0);
    const recentEnemy = recent.at(-1)?.id || "";
    const recentEnemySkill = recentEnemy.startsWith("domain/") ? recentEnemy.slice(7) : recentEnemy;
    const priorKind = after.startsWith("domain/") ? "domain" : globalThis.XIU_DATA.skills.find(card => card.id === after)?.kind;
    const logits = moves.map((card, j) => {
      const id = cardKey(card);
      const nodes = optionPrior.map(({ index, weight }) => ({ node: cells[index][j].node, probability: weight / mass }));
      const mean = property => nodes.reduce((sum, { node, probability }) => sum + probability * property(node), 0);
      const hit = mean(node => node.last.damage[ourDamage]);
      const risk = mean(node => node.last.damage[theirDamage]);
      const energy = mean(node => close(node[rivalSide].qi - them.qi));
      const deny = mean(node => close(us.qi - node[side].qi));
      const stun = mean(node => Number(node[side].attackStunRound === match.round + 1));
      const low = them.qi < 4;
      const endangered = Number(them.hp === 1);
      const repeats = Number(card.id === recentEnemySkill && card.kind !== "gather");
      const learned = Number(["elbow", "sunMoon", "cross", "iceFire", "truePalm"].includes(card.id));
      const attack = Number(card.kind === "attack");
      const gather = Number(card.kind === "gather");
      const features = [
        ["hit", hit], ["risk", risk], ["dangerLast", risk * endangered], ["finish", hit * Number(us.hp === 1)],
        ["resource", energy], ["deny", deny], ["stun", stun], ["riskMax", Number(nodes.some(({ node }) => node.last.damage[theirDamage]))],
        ["change", repeats], ["attack", attack], ["gather", gather], ["setup", low ? gather : 0], ["qigate", close(card.cost)],
        ["strength", close(card.attack)], ["defense", Math.min(1, card.defense / 10)], ["learned", learned],
        ["id/" + id, 1], ["own/" + ownBuild + "/" + id, 1], ["rival/" + rivalBuild + "/" + id, 0.7],
        ["qi/" + band(them.qi) + "/" + id, 0.75], ["rivalQi/" + band(us.qi) + "/" + id, 0.65],
      ];
      if (after) features.push(["after/" + after + "/" + id, 0.9], ["afterKind/" + priorKind + "/" + id, 0.58]);
      if (recentEnemy) features.push(["prev/" + recentEnemy + "/" + id, 0.62]);
      if (card.id === "elbow") {
        const gathering = optionPrior.filter(option => gatherCards.has(option.id)).reduce((total, option) => total + option.weight / mass, 0);
        features.push(["enemyPriorGatherMaybe", gathering]);
      }
      const baseline = 1.35 * hit - (1.15 + 0.65 * endangered) * risk + 0.60 * energy + 0.29 * deny + 0.38 * stun
        - 0.08 * repeats + 0.075 * attack + (low ? 0.29 * gather : 0) + 0.12 * learned;
      return features.reduce((logit, [name, value]) => logit + (coefficients[name] || 0) * value, baseline);
    });
    const maximum = Math.max(...logits);
    return normalized(logits.map(logit => Math.exp(logit - maximum)));
  }

  function tacticalColumns(moves, ourMoves, cells, match, side, rivalSide, habits, after) {
    const theirActor = match[rivalSide];
    const ownActor = match[side];
    const movement = anticipatedActions(ourMoves, ownActor, theirActor, habits);
    const best = moves.map((card, index) => cells.reduce((total, row, i) => total + movement[i] * row[index].value, 0));
    const center = Math.min(...best);
    const base = moves.map((card, index) =>
      defaultLikelihood(card, theirActor, ownActor) * reaction(card, after)
      * (0.06 + 0.94 * Math.exp((center - best[index]) * 2.3)));
    let prior = calibrateFromPractice(normalized(base), moves, theirActor, match.round, after);
    const reachedThird = [ownActor, theirActor].some(actor => actor.learned.some(id => thirdTier.has(id)));
    const early = hasEarlyReplies && !reachedThird;
    const complete = actor => ["attack", "defense"].every(kind => thirdTierGroups.some(group => group.kind === kind
      && group.skills.every(id => actor.learned.includes(id))));
    const inTransition = hasTransitionReplies && reachedThird && ![ownActor, theirActor].every(complete);
    if (early || inTransition || hasFittedReplies) {
      const coefficients = early ? earlyReplies : inTransition ? transitionReplies : learnedReplies;
      const fitted = fittedColumns(moves, ourMoves, cells, match, side, rivalSide, habits, after, coefficients);
      const learnedWeight = early ? earlyReplyWeight : inTransition ? 0.9 : theirActor.learned.some(id => highAttack.has(id)) ? 0.38 : 0.22;
      prior = prior.map((value, index) => value * (1 - learnedWeight) + fitted[index] * learnedWeight);
    }
    const empirical = moves.map(() => 0);
    const qiProximity = (left, right, scale) => Math.abs(Math.min(left, 16) - Math.min(right, 16)) * scale;
    habits.forEach((record, i) => {
      const index = moves.findIndex(card => cardKey(card) === record.id);
      if (index < 0) return;
      const qiMatch = 1 / (1 + qiProximity(record.qi, theirActor.qi, 0.7) + qiProximity(record.ownQi, ownActor.qi, 0.19));
      const phaseMatch = (record.hp === theirActor.hp ? 1 : 0.8) * (record.after === after ? 1.4 : 0.8);
      empirical[index] += qiMatch * phaseMatch * (0.92 ** (habits.length - i - 1));
    });
    const mass = empirical.reduce((sum, value) => sum + value, 0);
    if (!mass) return prior;
    const lastChoices = habits.slice(-6);
    const repeated = lastChoices.length === 6 && lastChoices.every(record => record.id === lastChoices[0].id
      && record.qi === theirActor.qi);
    const historyInfluence = repeated ? 0.91 : Math.min(0.69, mass / (mass + 5.5));
    return prior.map((value, index) => value * (1 - historyInfluence) + historyInfluence * empirical[index] / mass);
  }

  function buildSimilarity(actor, priorBuild, priorDisabled) {
    const active = new Set(actor.learned.filter(id => advancedSkills.has(id) && !actor.disabled.includes(id)));
    const recorded = new Set(priorBuild.filter(id => advancedSkills.has(id) && !priorDisabled.includes(id)));
    const union = new Set([...active, ...recorded]);
    if (!union.size) return 1;
    const common = [...active].filter(id => recorded.has(id)).length;
    return common / union.size;
  }

  function incorporateOpponentHistory(prior, view, moves, match, side, rivalSide) {
    const history = view.own.opponentHistory;
    if (!history?.length || view.round > 28) return prior;
    const ownLast = view.ownRevealed.length ? cardKey(view.ownRevealed.at(-1)) : null;
    const rivalLast = view.rival.revealed.length ? cardKey(view.rival.revealed.at(-1)) : null;
    const indexByKey = new Map(moves.map((card, index) => [cardKey(card), index]));
    const evidence = moves.map(() => 0);
    history.forEach((game, k) => {
      if (game.mode !== view.mode) return;
      const rivalSimilarity = buildSimilarity(match[rivalSide], game.rivalBuild, game.rivalDisabled);
      if (rivalSimilarity < 0.65) return;
      const ownSimilarity = buildSimilarity(match[side], game.ownBuild, game.ownDisabled);
      const sampleWeight = (0.72 ** (history.length - k - 1)) * rivalSimilarity ** 2 * (0.35 + 0.65 * ownSimilarity);
      game.turnPairsOwnThenRival.forEach(([, rivalAction], index, turns) => {
        const option = indexByKey.get(rivalAction);
        if (option === undefined) return;
        const distance = Math.abs(view.round - index - 1);
        if ((view.round === 1 && index !== 0) || (view.round > 1 && index === 0)) return;
        const [thenOwn, thenRival] = turns[index - 1] || [];
        const context = (thenOwn === ownLast ? 1.7 : 0.75) * (thenRival === rivalLast ? 1.3 : 0.9);
        evidence[option] += sampleWeight * context / (1 + 0.43 * distance);
      });
    });
    const mass = evidence.reduce((sum, count) => sum + count, 0);
    if (!mass) return prior;
    const weight = Math.min(0.30, mass / (14 + mass));
    return prior.map((probability, index) => probability * (1 - weight) + weight * evidence[index] / mass);
  }

  function scoreRows(cells, odds, fragile) {
    return cells.map(row => {
      const average = row.reduce((sum, cell, index) => sum + cell.value * odds[index], 0);
      const worst = Math.min(...row.map(cell => cell.value));
      const floor = fragile ? 0.15 : 0.065;
      return average * (1 - floor) + worst * floor;
    });
  }

  function demonstratedMoves(candidates, rival, cells, match, side, rivalSide, habits) {
    if (!hasFittedReplies || !match[side].learned.some(id => thirdTier.has(id))) return null;
    const reversedCells = rival.map((_, column) => cells.map(row => row[column]));
    const reversedHistory = habits.map(turn => ({ ours: turn.id, id: turn.ours }));
    return fittedColumns(candidates, rival, reversedCells, match, rivalSide, side,
      reversedHistory, habits.at(-1)?.id || "");
  }

  function repeatingStance(habits, rival) {
    const previous = habits.slice(-3);
    const stance = previous.at(-1)?.id;
    if (counterableStances.has(stance) && previous.length === 3 && previous.every(turn => turn.id === stance)) return stance;
    const reveals = habits.slice(-6).map(turn => turn.id);
    for (const length of [3, 2]) {
      if (reveals.length < length * 2) continue;
      const cycle = reveals.slice(-length);
      const priorCycle = reveals.slice(-length * 2, -length);
      if (!cycle.some(id => id === "bigFly" || id === "zhen") || !cycle.every((id, i) => id === priorCycle[i])) continue;
      if (counterableStances.has(cycle[0]) && rival.some(card => cardKey(card) === cycle[0])) return cycle[0];
    }
    return null;
  }

  function breakRepeatingDefense(candidates, rival, cells, match, side, rivalSide, habits) {
    const actor = match[side];
    const stance = repeatingStance(habits, rival);
    if (!stance) return null;
    const barrier = rival.findIndex(card => cardKey(card) === stance);
    if (barrier < 0) return null;
    const safe = index => cells[index].every(cell => cell.node[side].hp >= actor.hp);
    const punish = candidates.reduce((best, card, index) => {
      const damages = cells[index][barrier].node[rivalSide].hp < match[rivalSide].hp;
      return damages && safe(index) && (!best || card.cost < best.cost) ? card : best;
    }, null);
    if (punish) return punish;
    if (stance === "bigFly") {
      if (!actor.learned.includes("cross") || actor.qi >= 4) return null;
    } else if (actor.qi >= 5) {
      return null;
    }
    const best = candidates.reduce((gather, card, index) => {
      if (card.kind !== "gather" || !safe(index)) return gather;
      const gain = cells[index][barrier].node[side].qi - actor.qi;
      return gain > gather.gain ? { gain, card } : gather;
    }, { gain: 0, card: null });
    return best.card;
  }

  function recentlyPunished(view, rival) {
    const threats = new Set(rival.map(cardKey));
    const choices = new Set();
    const recent = Math.max(0, view.ownRevealed.length - 7);
    for (let i = recent; i < view.ownRevealed.length; i++) {
      const played = cardKey(view.ownRevealed[i]);
      const counter = specialCounters[played];
      if (counter && threats.has(counter) && counter === cardKey(view.rival.revealed[i]) && view.ownRevealed[i].damage) {
        choices.add(played);
      }
    }
    const previous = view.ownRevealed.at(-1);
    const previousRival = view.rival.revealed.at(-1);
    if (previous?.damage && previousRival?.kind === "attack" && threats.has(cardKey(previousRival))) {
      const id = cardKey(previousRival);
      if (previous.id === "parry" && id !== "cross" && !highAttack.has(id)) choices.add("parry");
      if (vulnerableGather.has(previous.id) && view.own.qi >= 4) choices.add(previous.id);
    }
    return choices;
  }

  function coveredActions(match, side, rivalSide, cells, candidates) {
    const actor = match[side];
    const rival = match[rivalSide];
    if (!actor.learned.includes("elbow") || !actor.learned.includes("bigFly")) return candidates;
    if (["cross", "chain", "iceRain"].some(id => rival.learned.includes(id) || rival.free[id]) || rival.domains.includes("iceFire")) {
      return candidates;
    }
    const ownDamage = side === "player" ? 0 : 1;
    const won = side === "player" ? "win" : "lose";
    const safe = candidates.filter(index => cells[index].every(({ node }) => {
      if (node.result) return node.result === won || node.result === "draw";
      if (node.last.damage[ownDamage]) return false;
      return options(node, side).some(card => card.id === "elbow" || card.id === "bigFly");
    }));
    return safe.length ? safe : candidates;
  }

  function chance(index, values, optionsAtRoot, rng) {
    const best = Math.max(...index.map(i => values[i]));
    const warmth = best > 3 ? 0.162 : 0.104;
    const weights = index.map(i => Math.exp((values[i] - best) / warmth));
    let roll = rng() * weights.reduce((sum, value) => sum + value, 0);
    for (let i = 0; i < index.length; i++) {
      roll -= weights[i];
      if (roll < 0) return optionsAtRoot[index[i]];
    }
    return optionsAtRoot[index[0]];
  }

  function pursueOffense(base, candidates, eligible, cells, odds, side) {
    if (!hasFittedReplies) return base;
    const own = side === "player" ? 0 : 1;
    const win = side === "player" ? "win" : "lose";
    const loss = win === "win" ? "lose" : "win";
    const expected = (index, value) => cells[index].reduce((total, cell, column) => total + value(cell.node) * odds[column], 0);
    const tally = index => ({
      hit: expected(index, node => node.last.damage[1 - own]), risk: expected(index, node => node.last.damage[own]),
      win: expected(index, node => Number(node.result === win)), loss: expected(index, node => Number(node.result === loss)),
    });
    const baseline = tally(candidates.indexOf(base));
    let choice = base;
    let best = 0;
    for (const index of eligible) {
      const alternative = tally(index);
      const hitGain = alternative.hit - baseline.hit;
      const winGain = alternative.win - baseline.win;
      const riskGain = alternative.risk - baseline.risk;
      const lossGain = alternative.loss - baseline.loss;
      if ((hitGain >= 0.11 || winGain >= 0.07) && lossGain <= 0.015 && riskGain <= 0.12) {
        const score = 2.2 * hitGain + 2 * winGain - 0.72 * riskGain - 0.6 * lossGain;
        if (score > best) { best = score; choice = candidates[index]; }
      }
    }
    return choice;
  }

  function secondRoundValue(node, side, rivalSide, after) {
    if (node.result) return advantage(node, side, rivalSide);
    const value = (card, actor, rival) => defaultLikelihood(card, actor, rival) + (card.id === "cross" ? 0.7 : 0);
    const ordered = (cards, actor, rival) => cards.sort((a, b) =>
      value(b, actor, rival) - value(a, actor, rival)).slice(0, 8);
    const our = ordered(options(node, side), node[side], node[rivalSide]);
    const rival = ordered(options(node, rivalSide), node[rivalSide], node[side]);
    if (!our.length || !rival.length) return advantage(node, side, rivalSide);
    const cells = our.map(a => rival.map(b => {
      const next = transition(node, side, a, b);
      return next ? { node: next, value: advantage(next, side, rivalSide) } : null;
    }));
    if (cells.some(row => row.some(cell => cell === null))) return advantage(node, side, rivalSide);
    return Math.max(...scoreRows(cells, tacticalColumns(rival, our, cells, node, side, rivalSide, [], after), node[side].hp === 1));
  }

  function defendXiuAgainstCheapAttack(baseline, candidates, choices, rival, cells, odds, match, side, rivalSide) {
    const own = match[side], opposing = match[rivalSide];
    if (baseline.id !== "xiu" || baseline.kind !== "gather" || (own.hp !== 2 && own.hp !== 3)
      || match.round >= globalThis.XiuEngine.roundLimit || match.clash || own.domain || opposing.domain
      || rival.some(card => card.kind === "domain")) return baseline;

    const groups = globalThis.XIU_DATA.groups;
    const mastered = actor => {
      const completed = groups.filter(group => group.tier === 3 && group.skills.every(id => actor.learned.includes(id)));
      return completed.some(group => group.kind === "attack") && completed.some(group => group.kind === "defense");
    };
    if (mastered(own) && mastered(opposing)) return baseline;

    const ownIndex = side === "player" ? 0 : 1;
    const win = side === "player" ? "win" : "lose";
    const rank = result => result === win ? 1 : result && result !== "draw" ? -1 : 0;
    const xiu = cells[candidates.indexOf(baseline)];
    const pressure = rival.map((card, column) =>
      (card.id === "tiger" || card.id === "space") && xiu[column].node.last.damage[ownIndex] > 0);
    const pressureOdds = pressure.reduce((total, proposed, column) => total + (proposed ? odds[column] : 0), 0);
    if (pressureOdds < .20) return baseline;

    let chosen = baseline, best = 0;
    for (const index of choices) {
      const card = candidates[index];
      if (card.kind !== "defense") continue;
      let prevented = 0, targeted = 0, forgoneQi = 0;
      const noExtraWounds = cells[index].every(({ node }, column) => {
        const reference = xiu[column].node;
        const saved = reference.last.damage[ownIndex] - node.last.damage[ownIndex];
        if (saved < 0 || node[side].hp <= 0 || rank(node.result) < rank(reference.result)) return false;
        prevented += odds[column] * saved;
        if (pressure[column]) targeted += odds[column] * saved;
        forgoneQi += odds[column] * Math.min(4, Math.max(0, reference[side].qi - node[side].qi));
        return true;
      });
      if (!noExtraWounds || targeted < .16) continue;
      const score = prevented - .036 * forgoneQi;
      if (score >= .105 && score > best) {
        chosen = card;
        best = score;
      }
    }
    return chosen;
  }

  function choose(view, candidates, rng) {
    if (candidates.length <= 1) return candidates[0];
    const advanced = id => advancedSkills.has(id);
    if (!view.own.learned.some(advanced) && !view.rival.knownSkills.some(card => advanced(card.id))) {
      return earlierPolicy(view, candidates, rng);
    }
    const state = forecast(view);
    if (!state) return earlierPolicy(view, candidates, rng);
    const { match, side, rivalSide, habits, after } = state;
    const rival = options(match, rivalSide);
    if (!rival.length) return earlierPolicy(view, candidates, rng);
    const cells = candidates.map(a => rival.map(b => {
      const node = transition(match, side, a, b);
      if (!node) return null;
      return { node, value: advantage(node, side, rivalSide) };
    }));
    if (cells.some(row => row.some(cell => cell === null))) return earlierPolicy(view, candidates, rng);
    const breakDefense = breakRepeatingDefense(candidates, rival, cells, match, side, rivalSide, habits);
    if (breakDefense) return breakDefense;

    const fragile = match[side].hp === 1;
    const eligible = candidates.map((_, index) => index);
    const safe = fragile ? eligible.filter(index => cells[index].every(cell => cell.node[side].hp > 0)) : eligible;
    const feasible = safe.length ? safe : eligible;
    const repeatedTrap = recentlyPunished(view, rival);
    const unpunished = feasible.filter(index => !repeatedTrap.has(cardKey(candidates[index])));
    const choices = coveredActions(match, side, rivalSide, cells, unpunished.length ? unpunished : feasible);
    const odds = incorporateOpponentHistory(tacticalColumns(rival, candidates, cells, match, side, rivalSide, habits, after),
      view, rival, match, side, rivalSide);
    const searchOptions = choices.map(index => candidates[index]);
    const finishChoice = action => defendXiuAgainstCheapAttack(action, candidates, choices, rival, cells, odds, match, side, rivalSide);
    const counterElbow = match[rivalSide].learned.includes("elbow") && !match[side].learned.includes("elbow");
    const elbowMove = counterElbow && globalThis.XiuMidElbowAI?.solve(match, side, rivalSide, searchOptions, rival, odds, habits, rng);
    const deeperMove = elbowMove || globalThis.XiuMidAI?.solve(match, side, rivalSide, searchOptions, rival, odds, habits, rng)
      || globalThis.XiuEarlyAI?.solve(match, side, rivalSide, searchOptions, rival, odds, habits, rng);
    if (deeperMove) return finishChoice(deeperMove);
    const absorptionMatch = match[rivalSide].learned.some(id =>
      id === "absorb" || id === "doubleAbsorb" || id === "tripleAbsorb");
    const preDomainMove = absorptionMatch && globalThis.XiuPreDomainAI?.solve(
      match, side, rivalSide, searchOptions, rival, odds, habits, rng
    );
    if (preDomainMove) return finishChoice(preDomainMove);
    const scores = scoreRows(cells, odds, fragile);
    const demonstrations = demonstratedMoves(candidates, rival, cells, match, side, rivalSide, habits);
    if (demonstrations) {
      const influence = fragile ? 0.057 : 0.079;
      for (const index of choices) scores[index] += influence * Math.log(0.025 + demonstrations[index]);
    }
    const ranked = [...choices].sort((a, b) => scores[b] - scores[a]);
    if (ranked.length < 2 || scores[ranked[0]] - scores[ranked[1]] > 1.5) return finishChoice(candidates[ranked[0]]);
    const finalists = ranked.filter(index => scores[index] >= scores[ranked[0]] - 0.27).slice(0, 3);
    const prediction = odds.map((p, index) => ({ p, index })).sort((a, b) => b.p - a.p).slice(0, 3);
    for (const index of finalists) {
      const revealedNext = cardKey(candidates[index]);
      for (const { p, index: other } of prediction) {
        const { node, value } = cells[index][other];
        if (!node.result && p >= 0.1) scores[index] += p * 0.27 * (secondRoundValue(node, side, rivalSide, revealedNext) - value);
      }
    }
    const baseline = chance(finalists, scores, candidates, rng);
    return finishChoice(pursueOffense(baseline, candidates, choices, cells, odds, side));
  }

  globalThis.XiuAI = { ...globalThis.XiuAI, allocate, choose };
})();


(() => {
  "use strict";

  const cache = new Map();
  const maxQi = 24;
  const width = maxQi + 1;
  const maxDepth = 5;
  const categories = ["", "gather", "attack", "guard", "fly"];
  const category = card => card.id === "fly" ? 4 : card.kind === "gather" ? 1 : card.kind === "attack" ? 2 : 3;
  const half = qi => Math.round(qi * 2);
  const cap = qi => Math.max(0, Math.min(maxQi, qi));
  const has = (actor, id) => actor.learned.includes(id) && !actor.disabled.includes(id);

  function supports(match) {
    if (match.clash || match.phase !== "select") return false;
    const cards = globalThis.XIU_DATA.skills;
    const players = [match.player, match.enemy];
    let enabledPassive = false;
    for (const actor of players) {
      if (actor.domain || actor.domains.length || actor.sealed.length || actor.truePalmCharges || actor.hp < 1 || actor.hp > 3
        || has(actor, "tigerFormation")
        || Object.values(actor.free).some(Boolean) || !Number.isFinite(actor.qi)
        || Math.abs(actor.qi * 2 - half(actor.qi)) > 1e-7) return false;
      for (const id of actor.learned) {
        const card = cards.find(card => card.id === id);
        if (!card || (card.tier > 0 && card.kind !== "passive")) return false;
        if (card.kind === "passive" && !actor.disabled.includes(id)) enabledPassive = true;
      }
    }
    return enabledPassive;
  }

  function actorAtTwelve(actor) {
    return {
      ...actor, qi: 12, hp: 3, attackStunRound: 0, elbowCooldownRound: 0,
      used: { ...actor.used }, sealed: [], free: {}, marks: { ...actor.marks },
    };
  }

  function prepare(match, side, rivalSide) {
    const engine = globalThis.XiuEngine;
    const all = who => engine.listSkills(match, who).slice().sort((a, b) => a.id.localeCompare(b.id));
    const ours = all(side);
    const theirs = all(rivalSide);
    const signature = (cards, actor) => JSON.stringify({
      cards: cards.map(({ id, attack, defense, cost }) => [id, attack, defense, cost]),
      passives: actor.learned.filter(id => !cards.some(card => card.id === id) && has(actor, id)).sort(),
    });
    const key = signature(ours, match[side]) + "|" + signature(theirs, match[rivalSide]);
    if (cache.has(key)) return cache.get(key);
    const select = id => ({ id, kind: "skill" });
    const index = Number(side === "enemy");
    const pairs = ours.map(a => theirs.map(b => {
      const replay = {
        ...match, round: 1, result: null, last: null, log: [], drawReason: null,
        player: actorAtTwelve(match.player), enemy: actorAtTwelve(match.enemy),
      };
      const order = index ? [b.id, a.id] : [a.id, b.id];
      const resolved = engine.resolveTurn(replay, select(order[0]), select(order[1]));
      if (!resolved.ok) throw new Error("Base matrix rejected a high-Qi legal action");
      return {
        hit: resolved.damage[1 - index], hurt: resolved.damage[index],
        ownQi: half(replay[side].qi - 12), rivalQi: half(replay[rivalSide].qi - 12),
      };
    }));
    const choices = cards => Array.from({ length: width }, (_, qi) =>
      cards.map((card, i) => ({ card, i })).filter(({ card }) => half(card.cost) <= qi).map(({ i }) => i));
    const prepared = { ours, theirs, pairs, offer: choices(ours), oppose: choices(theirs) };
    if (cache.size >= 48) cache.delete(cache.keys().next().value);
    cache.set(key, prepared);
    return prepared;
  }

  function solve(match, side, rivalSide, candidates, rivalOptions, odds, habits = [], rng = Math.random) {
    if (!supports(match) || candidates.length < 2) return null;
    const horizon = Math.min(maxDepth, globalThis.XiuEngine.roundLimit - match.round + 1);
    if (horizon < 2) return null;
    const { ours, theirs, pairs, offer, oppose } = prepare(match, side, rivalSide);
    const rootOffer = candidates.map(card => ours.findIndex(candidate => candidate.id === card.id));
    if (rootOffer.some(index => index < 0)) return null;
    const rootRival = new Map(rivalOptions.map((card, i) => [card.id, odds[i] || 0]));
    const [ownQi, rivalQi] = [cap(half(match[side].qi)), cap(half(match[rivalSide].qi))];
    const [ownHp, rivalHp] = [match[side].hp, match[rivalSide].hp];
    const recent = habits.slice(-12);
    const originalRound = match.round;
    const memo = new Map();
    const priors = new Map();
    const ceilingAt = offer.map(moves => Math.max(0, ...moves.map(move => ours[move].attack)));
    const tacticalQi = Array.from({ length: width }, (_, qi) =>
      0.083 * Math.log1p(qi / 3.3) + (qi >= 6 ? 0.017 : 0) + (qi >= 10 ? 0.017 : 0));

    function basePrior(card, q, r, last) {
      if (card.kind === "gather") return .55 + (r < 4 ? .62 : .18) + (q < 1 ? .15 : 0);
      if (card.kind === "attack") return .36 + .09 * Math.min(5, card.attack / Math.max(.75, card.cost)) + (q < 2 ? .22 : 0);
      if (card.id === "zhen") return last === 4 ? .92 : .58;
      if (card.id === "fly") {
        return ceilingAt[q] >= 3 ? .67 : .24;
      }
      if (card.id === "block") return .19;
      return .07;
    }

    function distribution(q, r, last) {
      const key = (q * width + r) * categories.length + last;
      if (priors.has(key)) return priors.get(key);
      const options = oppose[r];
      const weights = options.map(index => {
        const card = theirs[index];
        const prior = basePrior(card, q, r, last) * (0.78 + Math.min(0.65, 2.9 * (rootRival.get(card.id) || 0)));
        let history = 0;
        recent.forEach((item, i) => {
          if (item.id !== card.id) return;
          const priorAction = ours.find(previous => previous.id === item.after);
          const reaction = priorAction && category(priorAction) === last ? 1.4 : .82;
          const proximity = 1 / (1 + Math.abs(item.qi - r / 2) * .55 + Math.abs(item.ownQi - q / 2) * .29);
          history += .85 ** (recent.length - i - 1) * reaction * proximity;
        });
        return prior + 1.28 * history;
      });
      const total = weights.reduce((sum, value) => sum + value, 0);
      const result = options.map((move, i) => ([move, weights[i] / total]));
      priors.set(key, result);
      return result;
    }

    function heuristic(q, r, hp, otherHp) {
      const fragility = (Number(otherHp === 1) - Number(hp === 1)) * .045;
      return (hp - otherHp) * .24 + tacticalQi[q] - tacticalQi[r] + fragility;
    }

    function safeSet(moves, defenses, hp) {
      if (hp !== 1) return moves;
      const safe = moves.filter(a => defenses.every(b => !pairs[a][b].hurt));
      return safe.length ? safe : moves;
    }

    function rowValue(q, r, hp, otherHp, a, possible, remaining) {
      let mean = 0;
      let takesHit = 0;
      for (const [b, probability] of possible) {
        if (!probability) continue;
        const outcome = pairs[a][b];
        const ownAfter = cap(q + outcome.ownQi);
        const rivalAfter = cap(r + outcome.rivalQi);
        const left = hp - outcome.hurt;
        const right = otherHp - outcome.hit;
        const settlingRound = originalRound + horizon - remaining;
        let value;
        if (settlingRound >= globalThis.XiuEngine.roundLimit || (left <= 0 && right <= 0)) value = 0;
        else if (left <= 0 || right <= 0) value = left <= 0 ? -1.5 : 1.5;
        else if (remaining === 1) value = heuristic(ownAfter, rivalAfter, left, right);
        else value = .965 * calculate(ownAfter, rivalAfter, left, right, category(ours[a]), remaining - 1);
        mean += probability * value;
        takesHit += probability * outcome.hurt;
      }
      return mean - (hp === 1 ? .065 : .032) * takesHit;
    }

    function calculate(q, r, hp, otherHp, last, remaining) {
      const key = (((((q * width + r) * 3 + hp - 1) * 3 + otherHp - 1) * categories.length + last) * maxDepth + remaining);
      if (memo.has(key)) return memo.get(key);
      const possible = distribution(q, r, last);
      let best = -Infinity;
      for (const a of safeSet(offer[q], oppose[r], hp)) {
        best = Math.max(best, rowValue(q, r, hp, otherHp, a, possible, remaining));
      }
      memo.set(key, best);
      return best;
    }

    let possible = oppose[rivalQi].map(index => [index, rootRival.get(theirs[index].id) || 0]);
    const sum = possible.reduce((value, row) => value + row[1], 0);
    if (sum > 0) possible = possible.map(([move, weight]) => [move, weight / sum]);
    else {
      const previous = ours.find(card => card.id === recent.at(-1)?.ours);
      possible = distribution(ownQi, rivalQi, previous ? category(previous) : 0);
    }
    const picks = safeSet(rootOffer, oppose[rivalQi], ownHp);
    const scores = picks.map(index => rowValue(ownQi, rivalQi, ownHp, rivalHp, index, possible, horizon));
    const best = Math.max(...scores);
    const weights = scores.map(score => Math.exp((score - best) / (ownHp === 1 ? .043 : .056)));
    let draw = rng() * weights.reduce((sum, value) => sum + value, 0);
    const chosen = weights.findIndex(weight => (draw -= weight) < 0);
    return candidates[rootOffer.indexOf(picks[chosen < 0 ? scores.indexOf(best) : chosen])];
  }

  globalThis.XiuEarlyAI = { supports, prepare, solve };
})();



(() => {
  "use strict";

  const cache = new Map();
  const extra = new Set(["cross", "iron", "chain"]);
  const ownSealed = 1, rivalSealed = 2, ownStun = 4, rivalStun = 8, ownHeal = 16, rivalHeal = 32;
  const allButExpiredStuns = ownSealed | rivalSealed | ownHeal | rivalHeal;
  const half = qi => Math.round(qi * 2);
  const category = card => card.id === "fly" ? 4 : card.kind === "gather" ? 1 : card.kind === "attack" ? 2 : 3;
  const owns = (actor, id) => actor.learned.includes(id) && !actor.disabled.includes(id);

  function supports(match) {
    if (globalThis.XiuEngine.combatRulesRevision !== 5 || match.clash || match.phase !== "select") return false;
    const indexed = globalThis.XIU_DATA.skills;
    let midStage = false;
    for (const actor of [match.player, match.enemy]) {
      if (actor.domain || actor.domains.length || actor.truePalmCharges || owns(actor, "tigerFormation")
        || actor.hp < 1 || actor.hp > 4 || actor.sealed.some(id => id !== "iron")
        || Object.values(actor.free).some(Boolean) || !Number.isFinite(actor.qi)
        || Math.abs(actor.qi * 2 - half(actor.qi)) > 1e-7) return false;
      for (const id of actor.learned) {
        const card = indexed.find(entry => entry.id === id);
        if (!card || (card.tier > 0 && card.kind !== "passive" && !extra.has(id))) return false;
        if (extra.has(id)) midStage = true;
      }
    }
    return midStage;
  }

  const cloneActor = actor => ({
    ...actor, hp: 3, qi: 12, attackStunRound: 0, chainHeals: 0, lastSkill: null, skillStreak: 0,
    used: { ...actor.used }, sealed: [], free: {}, marks: { ...actor.marks },
  });

  function prepare(match, side, rivalSide) {
    const E = globalThis.XiuEngine;
    const all = who => E.listSkills(match, who).slice().sort((a, b) => a.id.localeCompare(b.id));
    const ourselves = all(side), others = all(rivalSide);
    const signature = (cards, actor) => JSON.stringify({
      cards: cards.map(({ id, attack, defense, cost }) => [id, attack, defense, cost]),
      gather: 2 ** (Number(owns(actor, "burst")) + Number(owns(actor, "burstUpgrade2"))),
      chainHeal: owns(actor, "chainUpgrade"),
    });
    const key = signature(ourselves, match[side]) + "|" + signature(others, match[rivalSide]);
    if (cache.has(key)) return cache.get(key);
    const index = Number(side === "enemy");
    const pick = id => ({ kind: "skill", id });
    const pairs = ourselves.map(a => others.map(b => {
      const replay = {
        ...match, round: 1, result: null, last: null, log: [], drawReason: null,
        player: cloneActor(match.player), enemy: cloneActor(match.enemy),
      };
      const moves = index ? [b.id, a.id] : [a.id, b.id];
      const result = E.resolveTurn(replay, pick(moves[0]), pick(moves[1]));
      if (!result.ok) throw new Error("Mid-stage matrix rejected a legal unrestricted pairing");
      const own = replay[side], rival = replay[rivalSide];
      const nextFlags = (own.sealed.includes("iron") ? ownSealed : 0)
        | (rival.sealed.includes("iron") ? rivalSealed : 0)
        | (own.attackStunRound === 2 ? ownStun : 0)
        | (rival.attackStunRound === 2 ? rivalStun : 0);
      return {
        hit: result.damage[1 - index], hurt: result.damage[index],
        ownQi: half(own.qi - 12), rivalQi: half(rival.qi - 12), nextFlags,
        ownHeals: Number(own.chainHeals > 0), rivalHeals: Number(rival.chainHeals > 0),
      };
    }));
    const maxCost = Math.max(1, ...[...ourselves, ...others].map(card => half(card.cost)));
    const prepared = { ourselves, others, pairs, maxCost };
    if (cache.size >= 48) cache.delete(cache.keys().next().value);
    cache.set(key, prepared);
    return prepared;
  }

  function readState(match, side, rivalSide) {
    const own = match[side], rival = match[rivalSide];
    const flags = (own.sealed.includes("iron") ? ownSealed : 0)
      | (rival.sealed.includes("iron") ? rivalSealed : 0)
      | (own.attackStunRound === match.round ? ownStun : 0)
      | (rival.attackStunRound === match.round ? rivalStun : 0)
      | (own.chainHeals ? ownHeal : 0) | (rival.chainHeals ? rivalHeal : 0);
    return { hp: own.hp, rivalHp: rival.hp, qi: half(own.qi), rivalQi: half(rival.qi), flags };
  }

  function advance(state, outcome) {
    const heals = outcome.ownHeals && !(state.flags & ownHeal) ? 1 : 0;
    const rivalRecovers = outcome.rivalHeals && !(state.flags & rivalHeal) ? 1 : 0;
    return {
      hp: state.hp + heals - outcome.hurt, rivalHp: state.rivalHp + rivalRecovers - outcome.hit,
      qi: state.qi + outcome.ownQi, rivalQi: state.rivalQi + outcome.rivalQi,
      flags: (state.flags & allButExpiredStuns) | outcome.nextFlags | (heals ? ownHeal : 0) | (rivalRecovers ? rivalHeal : 0),
    };
  }

  function catalogue(catalog, maxQi) {
    return Array.from({ length: maxQi + 1 }, (_, qi) => Array.from({ length: 4 }, (_, mask) => {
      const unlocked = [];
      catalog.forEach((card, i) => {
        if (half(card.cost) > qi || ((mask & 1) && card.id === "iron") || ((mask & 2) && card.kind === "attack")) return;
        unlocked.push(i);
      });
      return unlocked;
    }));
  }

  function solve(match, side, rivalSide, candidates, rivalOptions, odds, habits = [], rng = Math.random) {
    if (!supports(match) || candidates.length < 2 || match.round >= globalThis.XiuEngine.roundLimit) return null;
    const { ourselves, others, pairs, maxCost } = prepare(match, side, rivalSide);
    const rootOffer = candidates.map(card => ourselves.findIndex(option => option.id === card.id));
    if (rootOffer.some(i => i < 0)) return null;
    const rootOdds = new Map(rivalOptions.map((card, i) => [card.id, odds[i] || 0]));
    const start = readState(match, side, rivalSide);
    const largeBranch = rootOffer.length * rivalOptions.length > 118
      || ([ourselves, others].every(list => list.some(card => card.id === "iron")));
    const plannedHorizon = Math.min(largeBranch ? 4 : 5, globalThis.XiuEngine.roundLimit - match.round + 1);
    const maxQi = maxCost * (plannedHorizon + 1);
    const searchLimits = { 3: 32000, 4: 58000, 5: 76000 };
    const budgetReached = Symbol("mid search budget reached");
    let horizon = plannedHorizon, remainingPairs;
    const width = maxQi + 1;
    const ourOptions = catalogue(ourselves, maxQi), rivalLegal = catalogue(others, maxQi);
    const memo = new Map(), prior = new Map();
    const recent = habits.slice(-12).map(entry => ({
      ...entry, actionClass: category(ourselves.find(card => card.id === entry.after) || { id: "", kind: "other" }),
    }));
    const reserve = Array.from({ length: width }, (_, qi) => .087 * Math.log1p(qi / 3.3) + (qi >= 8 ? .019 : 0));

    function saturate(qi, remaining) {
      return Math.min(qi, maxCost * (remaining + 1));
    }
    function ownMoves(node) { return ourOptions[node.qi][(node.flags & ownSealed ? 1 : 0) + (node.flags & ownStun ? 2 : 0)]; }
    function otherMoves(node) { return rivalLegal[node.rivalQi][(node.flags & rivalSealed ? 1 : 0) + (node.flags & rivalStun ? 2 : 0)]; }

    const initial = { ...start, qi: saturate(start.qi, plannedHorizon), rivalQi: saturate(start.rivalQi, plannedHorizon) };
    function futureOdds(node, last) {
      const { qi: q, rivalQi: r, flags } = node;
      const tag = ((q * width + r) * 64 + flags) * 5 + last;
      if (prior.has(tag)) return prior.get(tag);
      const legal = otherMoves(node);
      const weights = legal.map(i => {
        const card = others[i];
        let value = .12;
        if (card.kind === "gather") value = .56 + (r < 4 ? .54 : .16) + (card.id === "iron" ? .28 : 0);
        if (card.kind === "attack") value = .38 + .12 * Math.min(5, card.attack / Math.max(.75, card.cost));
        if (card.id === "cross" && last === 3) value += .35;
        if (card.id === "parry" && q >= 8 && !(flags & ownStun) && ourselves.some(our => our.id === "cross")) value += .44;
        if (card.id === "na" && !(flags & ownSealed) && ourselves.some(our => our.id === "iron")) value += .38;
        if (card.id === "chain" && !(flags & ownSealed) && ourselves.some(our => our.id === "iron")) value += .32;
        if (card.id === "fly") value += q >= 6 ? .32 : .09;
        if (card.id === "zhen") value += last === 4 ? .68 : .40;
        value *= .81 + Math.min(.60, 2.65 * (rootOdds.get(card.id) || 0));
        for (const [i, entry] of recent.entries()) if (entry.id === card.id) {
          const similarity = 1 / (1 + Math.abs(entry.qi - r / 2) * .49 + Math.abs(entry.ownQi - q / 2) * .22);
          value += .87 ** (recent.length - i - 1) * (entry.actionClass === last ? 1.45 : .87) * similarity;
        }
        return value;
      });
      const total = weights.reduce((sum, value) => sum + value, 0);
      const result = legal.map((i, index) => [i, weights[index] / total]);
      prior.set(tag, result);
      return result;
    }

    function safeSet(node, actions, rival) {
      if (node.hp !== 1) return actions;
      const safe = actions.filter(a => rival.every(b => {
        const pair = pairs[a][b];
        return !pair.hurt || (pair.ownHeals && !(node.flags & ownHeal));
      }));
      return safe.length ? safe : actions;
    }

    function evaluate(node) {
      const fragile = (Number(node.rivalHp === 1) - Number(node.hp === 1)) * .045;
      const control = (Number(Boolean(node.flags & rivalStun)) - Number(Boolean(node.flags & ownStun))) * .085;
      const sealed = (Number(Boolean(node.flags & rivalSealed)) - Number(Boolean(node.flags & ownSealed))) * .13;
      const q = reserve[Math.min(node.qi, maxQi)], r = reserve[Math.min(node.rivalQi, maxQi)];
      return (node.hp - node.rivalHp) * .24 + q - r + fragile + control + sealed;
    }

    function row(node, a, possible, remaining, recurse) {
      remainingPairs -= possible.length;
      if (remainingPairs < 0) throw budgetReached;
      let value = 0, danger = 0;
      for (const [b, probability] of possible) {
        if (!probability) continue;
        const outcome = pairs[a][b];
        const next = advance(node, outcome);
        const round = match.round + horizon - remaining;
        let score;
        if (round >= globalThis.XiuEngine.roundLimit || (next.hp <= 0 && next.rivalHp <= 0)) score = 0;
        else if (next.hp <= 0 || next.rivalHp <= 0) score = next.hp <= 0 ? -1.5 : 1.5;
        else if (remaining === 1 || !recurse) score = evaluate(next);
        else {
          next.qi = saturate(next.qi, remaining - 1);
          next.rivalQi = saturate(next.rivalQi, remaining - 1);
          score = .966 * calculate(next, category(ourselves[a]), remaining - 1);
        }
        value += probability * score;
        danger += probability * outcome.hurt;
      }
      return value - (node.hp === 1 ? .064 : .034) * danger;
    }

    function calculate(node, last, remaining) {
      const { qi, rivalQi, hp, rivalHp, flags } = node;
      const tag = (((((qi * width + rivalQi) * 4 + hp - 1) * 4 + rivalHp - 1) * 64 + flags) * 5 + last) * 5 + remaining;
      if (memo.has(tag)) return memo.get(tag);
      const possible = futureOdds(node, last);
      let moves = safeSet(node, ownMoves(node), otherMoves(node));
      // Screen later branches with exact immediate outcomes. The root never drops a legal move for this beam.
      if (remaining > 1 && moves.length > 6) {
        moves = moves.map(a => ({ a, rank: row(node, a, possible, remaining, false) }))
          .sort((a, b) => b.rank - a.rank).slice(0, 6).map(entry => entry.a);
      }
      let best = -Infinity;
      for (const a of moves) best = Math.max(best, row(node, a, possible, remaining, true));
      memo.set(tag, best);
      return best;
    }

    let possible = otherMoves(initial).map(i => [i, rootOdds.get(others[i].id) || 0]);
    const total = possible.reduce((sum, item) => sum + item[1], 0);
    if (total) possible = possible.map(([move, weight]) => [move, weight / total]);
    else {
      const previous = ourselves.find(card => card.id === recent.at(-1)?.ours);
      possible = futureOdds(initial, previous ? category(previous) : 0);
    }
    const rootMoves = safeSet(initial, rootOffer, otherMoves(initial));
    // Accept only complete depth trials so card ordering cannot skew a budget cutoff.
    let scores;
    while (horizon > 2 && !scores) {
      remainingPairs = searchLimits[horizon];
      memo.clear();
      try {
        scores = rootMoves.map(a => row(initial, a, possible, horizon, true));
      } catch (error) {
        if (error !== budgetReached) throw error;
        horizon -= 1;
      }
    }
    if (!scores) {
      horizon = 1;
      remainingPairs = Infinity;
      scores = rootMoves.map(a => row(initial, a, possible, horizon, false));
    }
    const peak = Math.max(...scores);
    const weights = scores.map(score => Math.exp((score - peak) / (initial.hp === 1 ? .052 : .065)));
    let roll = rng() * weights.reduce((sum, weight) => sum + weight, 0);
    const i = weights.findIndex(weight => (roll -= weight) < 0);
    return candidates[rootOffer.indexOf(rootMoves[i < 0 ? scores.indexOf(peak) : i])];
  }

  globalThis.XiuMidAI = { supports, prepare, readState, advance, solve };
})();



(() => {
  "use strict";

  const cache = new Map();
  const extra = new Set(["cross", "iron", "chain", "elbow", "palm"]);
  const ownSealed = 1, rivalSealed = 2, ownStun = 4, rivalStun = 8, ownHeal = 16, rivalHeal = 32;
  const ownElbowCooldown = 64, rivalElbowCooldown = 128;
  const persistentFlags = ownSealed | rivalSealed | ownHeal | rivalHeal;
  const half = qi => Math.round(qi * 2);
  const category = card => {
    if (card.id === "elbow") return 5;
    if (card.id === "fly") return 4;
    if (card.kind === "attack") return 2;
    return card.kind === "gather" ? 1 : 3;
  };
  const owns = (actor, id) => actor.learned.includes(id) && !actor.disabled.includes(id);

  function supports(match) {
    if (globalThis.XiuEngine.combatRulesRevision !== 5 || match.clash || match.phase !== "select") return false;
    const indexed = globalThis.XIU_DATA.skills;
    let elbowStage = false;
    for (const actor of [match.player, match.enemy]) {
      if (actor.domain || actor.domains.length || actor.truePalmCharges || owns(actor, "tigerFormation")
        || actor.hp < 1 || actor.hp > 4 || actor.sealed.some(id => id !== "iron")
        || Object.values(actor.free).some(Boolean) || !Number.isFinite(actor.qi)
        || Math.abs(actor.qi * 2 - half(actor.qi)) > 1e-7) return false;
      for (const id of actor.learned) {
        const card = indexed.find(entry => entry.id === id);
        if (!card || (card.tier > 0 && card.kind !== "passive" && !extra.has(id))) return false;
        if (id === "elbow" || id === "palm") elbowStage = true;
      }
    }
    return elbowStage;
  }

  const cloneActor = actor => ({
    ...actor, hp: 3, qi: 12, attackStunRound: 0, elbowCooldownRound: 0, elbowStreak: 0, elbowLastCross: false,
    chainHeals: 0, lastSkill: null, skillStreak: 0,
    used: { ...actor.used }, sealed: [], free: {}, marks: { ...actor.marks },
  });

  function prepare(match, side, rivalSide) {
    const E = globalThis.XiuEngine;
    const all = who => E.listSkills(match, who).slice().sort((a, b) => a.id.localeCompare(b.id));
    const ourselves = all(side), others = all(rivalSide);
    const signature = (cards, actor) => JSON.stringify({
      cards: cards.map(({ id, attack, defense, cost }) => [id, attack, defense, cost]),
      gather: 2 ** (Number(owns(actor, "burst")) + Number(owns(actor, "burstUpgrade2"))),
      chainHeal: owns(actor, "chainUpgrade"),
      elbowGather: owns(actor, "elbowUpgrade1"),
      elbowAttack: owns(actor, "elbowUpgrade2"),
    });
    const key = signature(ourselves, match[side]) + "|" + signature(others, match[rivalSide]);
    if (cache.has(key)) return cache.get(key);
    const index = Number(side === "enemy");
    const pick = id => ({ kind: "skill", id });
    const pairs = ourselves.map(a => others.map(b => {
      const replay = {
        ...match, round: 1, result: null, last: null, log: [], drawReason: null,
        player: cloneActor(match.player), enemy: cloneActor(match.enemy),
      };
      const moves = index ? [b.id, a.id] : [a.id, b.id];
      const result = E.resolveTurn(replay, pick(moves[0]), pick(moves[1]));
      if (!result.ok) throw new Error("Mid-stage elbow matrix rejected a legal unrestricted pairing");
      const own = replay[side], rival = replay[rivalSide];
      const nextFlags = (own.sealed.includes("iron") ? ownSealed : 0)
        | (rival.sealed.includes("iron") ? rivalSealed : 0)
        | (own.attackStunRound === 2 ? ownStun : 0)
        | (rival.attackStunRound === 2 ? rivalStun : 0)
        | (own.elbowCooldownRound === 2 ? ownElbowCooldown : 0)
        | (rival.elbowCooldownRound === 2 ? rivalElbowCooldown : 0);
      return {
        hit: result.damage[1 - index], hurt: result.damage[index],
        ownQi: half(own.qi - 12), rivalQi: half(rival.qi - 12), nextFlags,
        ownHeals: Number(own.chainHeals > 0), rivalHeals: Number(rival.chainHeals > 0),
      };
    }));
    const maxCost = Math.max(1, ...[...ourselves, ...others].map(card => half(card.cost)));
    const prepared = { ourselves, others, pairs, maxCost };
    if (cache.size >= 48) cache.delete(cache.keys().next().value);
    cache.set(key, prepared);
    return prepared;
  }

  function readState(match, side, rivalSide) {
    const own = match[side], rival = match[rivalSide];
    const flags = (own.sealed.includes("iron") ? ownSealed : 0)
      | (rival.sealed.includes("iron") ? rivalSealed : 0)
      | (own.attackStunRound === match.round ? ownStun : 0)
      | (rival.attackStunRound === match.round ? rivalStun : 0)
      | (own.chainHeals ? ownHeal : 0) | (rival.chainHeals ? rivalHeal : 0)
      | (own.elbowCooldownRound === match.round ? ownElbowCooldown : 0)
      | (rival.elbowCooldownRound === match.round ? rivalElbowCooldown : 0);
    return { hp: own.hp, rivalHp: rival.hp, qi: half(own.qi), rivalQi: half(rival.qi), flags };
  }

  function advance(state, outcome) {
    const heals = outcome.ownHeals && !(state.flags & ownHeal) ? 1 : 0;
    const rivalRecovers = outcome.rivalHeals && !(state.flags & rivalHeal) ? 1 : 0;
    return {
      hp: state.hp + heals - outcome.hurt, rivalHp: state.rivalHp + rivalRecovers - outcome.hit,
      qi: state.qi + outcome.ownQi, rivalQi: state.rivalQi + outcome.rivalQi,
      flags: (state.flags & persistentFlags) | outcome.nextFlags | (heals ? ownHeal : 0) | (rivalRecovers ? rivalHeal : 0),
    };
  }

  function catalogue(catalog, maxQi) {
    return Array.from({ length: maxQi + 1 }, (_, qi) => Array.from({ length: 8 }, (_, mask) => {
      const unlocked = [];
      catalog.forEach((card, i) => {
        if (half(card.cost) > qi || ((mask & 1) && card.id === "iron")
          || ((mask & 2) && card.kind === "attack") || ((mask & 6) && card.id === "elbow")) return;
        unlocked.push(i);
      });
      return unlocked;
    }));
  }

  function solve(match, side, rivalSide, candidates, rivalOptions, odds, habits = [], rng = Math.random) {
    if (!supports(match) || candidates.length < 2 || match.round >= globalThis.XiuEngine.roundLimit) return null;
    const { ourselves, others, pairs, maxCost } = prepare(match, side, rivalSide);
    const rootOffer = candidates.map(card => ourselves.findIndex(option => option.id === card.id));
    if (rootOffer.some(i => i < 0)) return null;
    const rootOdds = new Map(rivalOptions.map((card, i) => [card.id, odds[i] || 0]));
    const start = readState(match, side, rivalSide);
    const largeBranch = rootOffer.length * rivalOptions.length > 118
      || ([ourselves, others].every(list => list.some(card => card.id === "iron")));
    const plannedHorizon = Math.min(largeBranch ? 4 : 5, globalThis.XiuEngine.roundLimit - match.round + 1);
    const maxQi = maxCost * (plannedHorizon + 1);
    const searchLimits = { 3: 32000, 4: 58000, 5: 76000 };
    const budgetReached = Symbol("mid search budget reached");
    let horizon = plannedHorizon, remainingPairs;
    const width = maxQi + 1;
    const ourOptions = catalogue(ourselves, maxQi), rivalLegal = catalogue(others, maxQi);
    const memo = new Map(), prior = new Map();
    const recent = habits.slice(-12).map(entry => ({
      ...entry, actionClass: category(ourselves.find(card => card.id === entry.after) || { id: "", kind: "other" }),
    }));
    const reserve = Array.from({ length: width }, (_, qi) => .087 * Math.log1p(qi / 3.3) + (qi >= 8 ? .019 : 0));

    function saturate(qi, remaining) {
      return Math.min(qi, maxCost * (remaining + 1));
    }
    const elbowOwned = ourselves.some(card => card.id === "elbow");
    const palmOwned = ourselves.some(card => card.id === "palm");
    const crossOwned = ourselves.some(card => card.id === "cross");
    function ownMoves(node) {
      const mask = (node.flags & ownSealed ? 1 : 0) | (node.flags & ownStun ? 2 : 0)
        | (node.flags & ownElbowCooldown ? 4 : 0);
      return ourOptions[node.qi][mask];
    }
    function otherMoves(node) {
      const mask = (node.flags & rivalSealed ? 1 : 0) | (node.flags & rivalStun ? 2 : 0)
        | (node.flags & rivalElbowCooldown ? 4 : 0);
      return rivalLegal[node.rivalQi][mask];
    }

    const initial = { ...start, qi: saturate(start.qi, plannedHorizon), rivalQi: saturate(start.rivalQi, plannedHorizon) };
    function futureOdds(node, last) {
      const { qi: q, rivalQi: r, flags } = node;
      const tag = ((q * width + r) * 256 + flags) * 6 + last;
      if (prior.has(tag)) return prior.get(tag);
      const legal = otherMoves(node);
      const weights = legal.map(i => {
        const card = others[i];
        let value = .12;
        if (card.kind === "gather") value = .56 + (r < 4 ? .54 : .16) + (card.id === "iron" ? .28 : 0);
        if (card.kind === "attack") value = .38 + .12 * Math.min(5, card.attack / Math.max(.75, card.cost));
        if (card.id === "cross" && last === 3) value += .35;
        if (card.id === "elbow") value += .64 + (last === 1 ? .55 : last === 2 ? .20 : 0);
        if (card.kind === "gather" && elbowOwned && !(flags & (ownStun | ownElbowCooldown))) value *= .74;
        if (card.id === "parry" && !(flags & ownStun) && ((q >= 8 && crossOwned) || (q >= 10 && palmOwned))) value += .44;
        if (card.id === "na" && !(flags & ownSealed) && ourselves.some(our => our.id === "iron")) value += .38;
        if (card.id === "chain" && !(flags & ownSealed) && ourselves.some(our => our.id === "iron")) value += .32;
        if (card.id === "fly") value += q >= 6 ? .32 : .09;
        if (card.id === "zhen") value += last === 4 ? .68 : .40;
        value *= .81 + Math.min(.60, 2.65 * (rootOdds.get(card.id) || 0));
        for (const [i, entry] of recent.entries()) if (entry.id === card.id) {
          const similarity = 1 / (1 + Math.abs(entry.qi - r / 2) * .49 + Math.abs(entry.ownQi - q / 2) * .22);
          value += .87 ** (recent.length - i - 1) * (entry.actionClass === last ? 1.45 : .87) * similarity;
        }
        return value;
      });
      const total = weights.reduce((sum, value) => sum + value, 0);
      const result = legal.map((i, index) => [i, weights[index] / total]);
      prior.set(tag, result);
      return result;
    }

    function safeSet(node, actions, rival) {
      if (node.hp !== 1) return actions;
      const safe = actions.filter(a => rival.every(b => {
        const pair = pairs[a][b];
        return !pair.hurt || (pair.ownHeals && !(node.flags & ownHeal));
      }));
      return safe.length ? safe : actions;
    }

    function evaluate(node) {
      const fragile = (Number(node.rivalHp === 1) - Number(node.hp === 1)) * .045;
      const impaired = (stun, cooldown) => node.flags & stun ? .085 : node.flags & cooldown ? .074 : 0;
      const control = impaired(rivalStun, rivalElbowCooldown) - impaired(ownStun, ownElbowCooldown);
      const sealed = (Number(Boolean(node.flags & rivalSealed)) - Number(Boolean(node.flags & ownSealed))) * .13;
      const q = reserve[Math.min(node.qi, maxQi)], r = reserve[Math.min(node.rivalQi, maxQi)];
      return (node.hp - node.rivalHp) * .24 + q - r + fragile + control + sealed;
    }

    function row(node, a, possible, remaining, recurse) {
      remainingPairs -= possible.length;
      if (remainingPairs < 0) throw budgetReached;
      let value = 0, danger = 0;
      for (const [b, probability] of possible) {
        if (!probability) continue;
        const outcome = pairs[a][b];
        const next = advance(node, outcome);
        const round = match.round + horizon - remaining;
        let score;
        if (round >= globalThis.XiuEngine.roundLimit || (next.hp <= 0 && next.rivalHp <= 0)) score = 0;
        else if (next.hp <= 0 || next.rivalHp <= 0) score = next.hp <= 0 ? -1.5 : 1.5;
        else if (remaining === 1 || !recurse) score = evaluate(next);
        else {
          next.qi = saturate(next.qi, remaining - 1);
          next.rivalQi = saturate(next.rivalQi, remaining - 1);
          score = .966 * calculate(next, category(ourselves[a]), remaining - 1);
        }
        value += probability * score;
        danger += probability * outcome.hurt;
      }
      return value - (node.hp === 1 ? .064 : .034) * danger;
    }

    function calculate(node, last, remaining) {
      const { qi, rivalQi, hp, rivalHp, flags } = node;
      const tag = (((((qi * width + rivalQi) * 4 + hp - 1) * 4 + rivalHp - 1) * 256 + flags) * 6 + last) * 6 + remaining;
      if (memo.has(tag)) return memo.get(tag);
      const possible = futureOdds(node, last);
      let moves = safeSet(node, ownMoves(node), otherMoves(node));
      // Screen later branches with exact immediate outcomes. The root never drops a legal move for this beam.
      if (remaining > 1 && moves.length > 6) {
        moves = moves.map(a => ({ a, rank: row(node, a, possible, remaining, false) }))
          .sort((a, b) => b.rank - a.rank).slice(0, 6).map(entry => entry.a);
      }
      let best = -Infinity;
      for (const a of moves) best = Math.max(best, row(node, a, possible, remaining, true));
      memo.set(tag, best);
      return best;
    }

    let possible = otherMoves(initial).map(i => [i, rootOdds.get(others[i].id) || 0]);
    const total = possible.reduce((sum, item) => sum + item[1], 0);
    if (total) possible = possible.map(([move, weight]) => [move, weight / total]);
    else {
      const previous = ourselves.find(card => card.id === recent.at(-1)?.ours);
      possible = futureOdds(initial, previous ? category(previous) : 0);
    }
    const rootMoves = safeSet(initial, rootOffer, otherMoves(initial));
    // Accept only complete depth trials so card ordering cannot skew a budget cutoff.
    let scores;
    while (horizon > 2 && !scores) {
      remainingPairs = searchLimits[horizon];
      memo.clear();
      try {
        scores = rootMoves.map(a => row(initial, a, possible, horizon, true));
      } catch (error) {
        if (error !== budgetReached) throw error;
        horizon -= 1;
      }
    }
    if (!scores) {
      horizon = 1;
      remainingPairs = Infinity;
      scores = rootMoves.map(a => row(initial, a, possible, horizon, false));
    }
    const peak = Math.max(...scores);
    const weights = scores.map(score => Math.exp((score - peak) / (initial.hp === 1 ? .052 : .065)));
    let roll = rng() * weights.reduce((sum, weight) => sum + weight, 0);
    const i = weights.findIndex(weight => (roll -= weight) < 0);
    return candidates[rootOffer.indexOf(rootMoves[i < 0 ? scores.indexOf(peak) : i])];
  }

  globalThis.XiuMidElbowAI = { supports, prepare, readState, advance, solve };
})();



(() => {
  "use strict";

  const absorbCards = new Set(["absorb", "doubleAbsorb", "tripleAbsorb"]);
  const extra = new Set(["cross", "iron", "chain", "elbow", "palm", "bigFly", "iceFire", ...absorbCards]);
  const reasonsForSearch = new Set(["bigFly", "iceFire", ...absorbCards]);
  const chargeIds = ["bo", "dragon", "double", "space", "tiger"];
  const chargeShift = new Map(chargeIds.map((id, index) => [id, 3 * index]));
  const sealIds = ["iron", "bigFly", ...absorbCards];
  const sealBit = new Map(sealIds.map((id, index) => [id, 1 << index]));
  const sealWidth = sealIds.length;
  const ownStun = 1, rivalStun = 2, ownElbow = 4, rivalElbow = 8, ownHeal = 16, rivalHeal = 32;
  const cache = new Map();
  const half = qi => Math.round(qi * 2);
  const active = (actor, id) => actor.learned.includes(id) && !actor.disabled.includes(id);
  const charge = (packed, shift) => shift === undefined ? 0 : (packed >>> shift) & 7;
  const changeCharge = (packed, shift, amount) => {
    if (shift === undefined || !amount) return packed;
    const next = Math.min(7, Math.max(0, charge(packed, shift) + amount));
    return (packed & ~(7 << shift)) | (next << shift);
  };
  const packCharges = actor => chargeIds.reduce((total, id) => changeCharge(total, chargeShift.get(id), actor.free[id] || 0), 0);
  const packedSeals = actor => actor.sealed.reduce((total, id) => total | sealBit.get(id), 0);
  const guardKey = (id, actor) => id === "bigFly" ? 1 : id === "zhen" && active(actor, "tigerFormation") ? 3 : 0;
  const guardState = actor => {
    const family = guardKey(actor.lastSkill, actor);
    return family ? family + Number(actor.skillStreak >= 2) : 0;
  };
  const category = card => {
    if (card.id === "elbow") return 5;
    if (card.id === "fly") return 4;
    if (card.kind === "attack") return 2;
    return card.kind === "gather" ? 1 : 3;
  };

  function supports(match) {
    if (globalThis.XiuEngine.combatRulesRevision !== 5 || match.phase !== "select" || match.clash) return false;
    const { groups, skills } = globalThis.XIU_DATA;
    const initial = groups.find(group => group.id === "initial").skills;
    let usesExtension = false;
    for (const actor of [match.player, match.enemy]) {
      if (actor.domain || actor.domains.length || actor.truePalmCharges || active(actor, "python")
        || actor.hp < 1 || actor.hp > 4 || !Number.isFinite(actor.qi) || Math.abs(actor.qi * 2 - half(actor.qi)) > 1e-7
        || actor.sealed.some(id => !sealBit.has(id))
        || Object.entries(actor.free).some(([id, count]) => count && !chargeShift.has(id))
        || initial.some(id => !actor.learned.includes(id))) return false;
      for (const id of actor.learned) {
        const card = skills.find(entry => entry.id === id);
        if (!card || (card.tier > 0 && card.kind !== "passive" && !extra.has(id))) return false;
        if (reasonsForSearch.has(id)) usesExtension = true;
      }
    }
    return usesExtension;
  }

  function neutral(actor) {
    return {
      ...actor, hp: 3, qi: 12, attackStunRound: 0, elbowCooldownRound: 0, elbowStreak: 0, elbowLastCross: false,
      chainHeals: 0, lastSkill: null, skillStreak: 0, used: {}, sealed: [], free: {}, marks: {},
    };
  }

  function prepare(match, side, rivalSide) {
    const E = globalThis.XiuEngine;
    const all = who => E.listSkills(match, who).slice().sort((a, b) => a.id.localeCompare(b.id)).map(card => ({
      ...card, cost: card.baseCost, halfCost: half(card.baseCost), shift: chargeShift.get(card.id),
      bit: sealBit.get(card.id) || 0, guard: guardKey(card.id, match[who]), category: category(card),
    }));
    const ours = all(side), theirs = all(rivalSide);
    const signature = (cards, actor) => JSON.stringify([
      cards.map(({ id, attack, defense, cost, guard }) => [id, attack, defense, cost, guard]),
      2 ** (Number(active(actor, "burst")) + Number(active(actor, "burstUpgrade2"))),
      active(actor, "chainUpgrade"), active(actor, "elbowUpgrade1"), active(actor, "elbowUpgrade2"),
    ]);
    const tag = side + signature(ours, match[side]) + "|" + signature(theirs, match[rivalSide]);
    if (cache.has(tag)) return cache.get(tag);

    const ourIndex = side === "enemy" ? 1 : 0;
    const select = card => ({ kind: "skill", id: card.id });
    const credit = actor => chargeIds.reduce((sum, id) => sum + ((actor.free[id] || 0) << chargeShift.get(id)), 0);
    const outcomes = ours.map(a => theirs.map(b => {
      const replay = {
        ...match, round: 1, result: null, last: null, log: [], drawReason: null,
        player: neutral(match.player), enemy: neutral(match.enemy),
      };
      const picks = ourIndex ? [b, a] : [a, b];
      const settled = E.resolveTurn(replay, select(picks[0]), select(picks[1]));
      if (!settled.ok) throw new Error("Pre-domain matrix rejected an unrestricted skill pairing");
      const own = replay[side], rival = replay[rivalSide];
      const flags = (own.attackStunRound === 2 ? ownStun : 0)
        | (rival.attackStunRound === 2 ? rivalStun : 0)
        | (own.elbowCooldownRound === 2 ? ownElbow : 0)
        | (rival.elbowCooldownRound === 2 ? rivalElbow : 0);
      return {
        a, b, flags, seals: packedSeals(own) | (packedSeals(rival) << sealWidth),
        hurt: settled.damage[ourIndex], hit: settled.damage[1 - ourIndex],
        ownQi: half(own.qi - 12), rivalQi: half(rival.qi - 12), ownCredit: credit(own), rivalCredit: credit(rival),
        ownHeals: Number(own.chainHeals > 0), rivalHeals: Number(rival.chainHeals > 0),
      };
    }));

    const prepared = { ours, theirs, outcomes, maxCost: Math.max(1, ...ours.map(c => c.halfCost), ...theirs.map(c => c.halfCost)) };
    if (cache.size >= 32) cache.delete(cache.keys().next().value);
    cache.set(tag, prepared);
    return prepared;
  }

  function readState(match, side, rivalSide) {
    const own = match[side], rival = match[rivalSide];
    const flags = (own.attackStunRound === match.round ? ownStun : 0)
      | (rival.attackStunRound === match.round ? rivalStun : 0)
      | (own.elbowCooldownRound === match.round ? ownElbow : 0)
      | (rival.elbowCooldownRound === match.round ? rivalElbow : 0)
      | (own.chainHeals ? ownHeal : 0) | (rival.chainHeals ? rivalHeal : 0);
    return {
      hp: own.hp, rivalHp: rival.hp, qi: half(own.qi), rivalQi: half(rival.qi), flags,
      seals: packedSeals(own) | (packedSeals(rival) << sealWidth),
      ownGuard: guardState(own), rivalGuard: guardState(rival),
      ownFree: packCharges(own), rivalFree: packCharges(rival),
    };
  }

  function consumeAndCredit(packed, shift, used, earned) {
    const remaining = used ? changeCharge(packed, shift, -1) : packed;
    if (!earned) return remaining;
    for (const id of chargeIds) {
      const index = chargeShift.get(id);
      const count = charge(earned, index);
      if (count) return changeCharge(remaining, index, count);
    }
    return remaining;
  }

  function advance(node, pair) {
    const { a, b } = pair;
    const ourFree = charge(node.ownFree, a.shift) > 0;
    const theirFree = charge(node.rivalFree, b.shift) > 0;
    const heals = pair.ownHeals && !(node.flags & ownHeal);
    const rivalHeals = pair.rivalHeals && !(node.flags & rivalHeal);
    return {
      hp: node.hp + Number(heals) - pair.hurt, rivalHp: node.rivalHp + Number(rivalHeals) - pair.hit,
      qi: node.qi + pair.ownQi + (ourFree ? a.halfCost : 0),
      rivalQi: node.rivalQi + pair.rivalQi + (theirFree ? b.halfCost : 0),
      flags: (node.flags & (ownHeal | rivalHeal)) | pair.flags | (heals ? ownHeal : 0) | (rivalHeals ? rivalHeal : 0),
      seals: node.seals | pair.seals,
      ownGuard: a.guard ? a.guard + Number(node.ownGuard === a.guard) : 0,
      rivalGuard: b.guard ? b.guard + Number(node.rivalGuard === b.guard) : 0,
      ownFree: consumeAndCredit(node.ownFree, a.shift, ourFree, pair.ownCredit),
      rivalFree: consumeAndCredit(node.rivalFree, b.shift, theirFree, pair.rivalCredit),
    };
  }

  function legal(cards, node, rival = false) {
    const qi = rival ? node.rivalQi : node.qi;
    const free = rival ? node.rivalFree : node.ownFree;
    const streak = rival ? node.rivalGuard : node.ownGuard;
    const sealed = rival ? node.seals >>> sealWidth : node.seals;
    const stunned = node.flags & (rival ? rivalStun : ownStun);
    const cooled = node.flags & (rival ? rivalElbow : ownElbow);
    const offered = [];
    for (const [index, card] of cards.entries()) {
      if ((card.bit & sealed) || (card.guard && streak === card.guard + 1)
        || (stunned && card.kind === "attack") || ((stunned || cooled) && card.id === "elbow")
        || (card.halfCost > qi && !charge(free, card.shift))) continue;
      offered.push(index);
    }
    return offered;
  }

  function solve(match, side, rivalSide, candidates, rivalOptions, odds, habits = [], rng = Math.random) {
    const limit = globalThis.XiuEngine.roundLimit;
    if (!supports(match) || candidates.length < 2 || limit - match.round < 2) return null;
    const { ours, theirs, outcomes, maxCost } = prepare(match, side, rivalSide);
    const root = candidates.map(card => ours.findIndex(entry => entry.id === card.id));
    if (root.some(i => i < 0)) return null;
    const schedule = root.length * rivalOptions.length >= 128 ? 4 : 5;
    const planned = Math.min(schedule, limit - match.round + 1);
    const maxQi = maxCost * (planned + 1);
    const width = maxQi + 1;
    const limitByDepth = { 3: 32000, 4: 55000, 5: 74000 };
    const budget = Symbol("pre-domain search pairs exhausted");
    let remainingPairs, depth;
    const rootPrior = new Map(rivalOptions.map((card, index) => [card.id, odds[index] || 0]));
    const recent = habits.slice(-12).map(record => {
      const ourCard = ours.find(card => card.id === record.after);
      return { ...record, category: ourCard?.category || 0 };
    });
    const initial = readState(match, side, rivalSide);
    initial.qi = Math.min(initial.qi, maxQi);
    initial.rivalQi = Math.min(initial.rivalQi, maxQi);
    const memo = new Map(), rememberedPriors = new Map();
    const resource = Array.from({ length: width }, (_, value) => .075 * Math.log1p(value / 3.2) + (value >= 8 ? .025 : 0));
    const freeValue = packed => chargeIds.reduce((sum, id) => sum + Math.min(2, charge(packed, chargeShift.get(id))), 0) * .023;
    function stateTag(node, last) {
      const q = node.qi * width + node.rivalQi;
      const hp = (node.hp - 1) * 4 + node.rivalHp - 1;
      return ((((q * 16 + hp) * 64 + node.flags) * 1024 + node.seals) * 25
        + node.ownGuard * 5 + node.rivalGuard) * 6 + last;
    }
    const freeTag = node => node.ownFree * 32768 + node.rivalFree;

    function probabilities(node, last) {
      const charges = freeTag(node), tag = stateTag(node, last);
      let bucket = rememberedPriors.get(charges);
      if (!bucket) rememberedPriors.set(charges, bucket = new Map());
      if (bucket.has(tag)) return bucket.get(tag);
      const options = legal(theirs, node, true);
      const weights = options.map(index => {
        const target = theirs[index];
        const r = node.rivalQi / 2, q = node.qi / 2;
        let value = .15;
        if (target.kind === "gather") value = .65 + (r < 2 ? .45 : .12);
        if (target.kind === "attack") value = .42 + .12 * Math.min(5, target.attack / Math.max(.75, target.cost));
        if (target.id === "elbow") value += .72 + (last === 1 ? .55 : last === 2 ? .22 : 0);
        if (absorbCards.has(target.id)) value += .5 + (last === 1 || last === 2 ? .58 : 0);
        if (target.id === "zhen") value += last === 4 ? .95 : .4;
        if (target.id === "bigFly") value += .43 + (node.rivalHp === 1 ? .44 : .15);
        if (target.id === "cross" && last === 3) value += .29;
        if (target.id === "parry" && q >= 4) value += .43;
        if (charge(node.rivalFree, target.shift)) value += .38;
        value *= .77 + Math.min(.8, 2.6 * (rootPrior.get(target.id) || 0));
        for (const [i, report] of recent.entries()) if (report.id === target.id) {
          const distance = 1 + .40 * Math.abs(report.qi - r) + .17 * Math.abs(report.ownQi - q);
          value += .88 ** (recent.length - i - 1) * (report.category === last ? 1.45 : .85) / distance;
        }
        return value;
      });
      const sum = weights.reduce((total, value) => total + value, 0);
      const result = options.map((index, i) => [index, weights[i] / sum]);
      bucket.set(tag, result);
      return result;
    }

    function safeOptions(node, own, opposing) {
      if (node.hp !== 1) return own;
      const safe = own.filter(a => opposing.every(b => {
        const pair = outcomes[a][b];
        return !pair.hurt || (pair.ownHeals && !(node.flags & ownHeal));
      }));
      return safe.length ? safe : own;
    }

    function value(node) {
      const control = (node.flags & rivalStun ? .09 : node.flags & rivalElbow ? .061 : 0)
        - (node.flags & ownStun ? .09 : node.flags & ownElbow ? .061 : 0);
      const guard = (node.rivalGuard === 2 || node.rivalGuard === 4 ? .045 : 0)
        - (node.ownGuard === 2 || node.ownGuard === 4 ? .045 : 0);
      return .29 * (node.hp - node.rivalHp) + resource[Math.min(maxQi, node.qi)] - resource[Math.min(maxQi, node.rivalQi)]
        + freeValue(node.ownFree) - freeValue(node.rivalFree) + control + guard;
    }

    function evaluateRow(node, a, distribution, remaining, deeper) {
      remainingPairs -= distribution.length;
      if (remainingPairs < 0) throw budget;
      let total = 0, harm = 0;
      for (const [b, probability] of distribution) {
        if (!probability) continue;
        const pair = outcomes[a][b], next = advance(node, pair);
        const round = match.round + depth - remaining;
        let score;
        if (round >= limit || (next.hp <= 0 && next.rivalHp <= 0)) score = 0;
        else if (next.hp <= 0 || next.rivalHp <= 0) score = next.hp <= 0 ? -1.7 : 1.7;
        else if (remaining === 1 || !deeper) score = value(next);
        else {
          next.qi = Math.min(next.qi, maxCost * remaining);
          next.rivalQi = Math.min(next.rivalQi, maxCost * remaining);
          score = .97 * search(next, ours[a].category, remaining - 1);
        }
        total += score * probability;
        harm += pair.hurt * probability;
      }
      return total - (node.hp === 1 ? .09 : .04) * harm;
    }

    function search(node, last, remaining) {
      const charges = freeTag(node), id = stateTag(node, last) * 6 + remaining;
      let bucket = memo.get(charges);
      if (!bucket) memo.set(charges, bucket = new Map());
      if (bucket.has(id)) return bucket.get(id);
      const distribution = probabilities(node, last);
      let moves = safeOptions(node, legal(ours, node), distribution.map(([b]) => b));
      if (remaining > 1 && moves.length > 6) {
        moves = moves.map(a => ({ a, score: evaluateRow(node, a, distribution, remaining, false) }))
          .sort((a, b) => b.score - a.score).slice(0, 6).map(row => row.a);
      }
      let best = -Infinity;
      for (const a of moves) best = Math.max(best, evaluateRow(node, a, distribution, remaining, true));
      bucket.set(id, best);
      return best;
    }

    const opposing = legal(theirs, initial, true);
    const available = legal(ours, initial);
    if (root.some(i => !available.includes(i))) return null;
    const moves = safeOptions(initial, root, opposing);
    const rootWeights = opposing.map(b => [b, rootPrior.get(theirs[b].id) || 0]);
    const total = rootWeights.reduce((sum, [, weight]) => sum + weight, 0);
    const distribution = total ? rootWeights.map(([a, p]) => [a, p / total]) : probabilities(initial, 0);
    for (depth = planned; depth >= 3; depth--) {
      remainingPairs = limitByDepth[depth];
      memo.clear();
      let scores;
      try { scores = moves.map(a => evaluateRow(initial, a, distribution, depth, true)); }
      catch (error) { if (error !== budget) throw error; }
      if (!scores) continue;
      const peak = Math.max(...scores);
      const weights = scores.map(score => Math.exp((score - peak) / (initial.hp === 1 ? .041 : .056)));
      let roll = rng() * weights.reduce((sum, weight) => sum + weight, 0);
      const picked = weights.findIndex(weight => (roll -= weight) < 0);
      return candidates[root.indexOf(moves[picked < 0 ? scores.indexOf(peak) : picked])];
    }
    return null;
  }

  globalThis.XiuPreDomainAI = { supports, prepare, readState, advance, legal, solve };
})();


});
