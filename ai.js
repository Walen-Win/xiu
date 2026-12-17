(() => {
  'use strict';

  const difficulties = Object.freeze([
    { id: 'easy', label: '简单', wins: 3, losses: 8, draws: 1 },
    { id: 'normal', label: '普通', wins: 93, losses: 66, draws: 0 },
    { id: 'hard', label: '困难', wins: 61, losses: 32, draws: 0 },
    { id: 'hell', label: '地狱', wins: 28, losses: 4, draws: 0 },
  ].map(level => Object.freeze(level)));
  const byId = new Map(difficulties.map(level => [level.id, level]));
  const policies = new Map();
  const compactSolvers = ['XiuEarlyAI', 'XiuMidAI', 'XiuMidElbowAI', 'XiuPreDomainAI'];

  function difficulty(id) {
    return byId.get(id) || byId.get('normal');
  }

  function installPolicy(id, load) {
    if (!byId.has(id) || policies.has(id)) throw new Error('未知或重复的电脑难度：' + id);
    // The compact solvers build their costs and transitions from the live engine.
    // Their revision-5 state cannot represent the new Tiger cooldown or domain routes.
    const engine = { ...globalThis.XiuEngine, combatRulesRevision: 5 };
    const scope = { XiuEngine: engine, XIU_DATA: globalThis.XIU_DATA };
    load(scope);
    for (const name of compactSolvers) {
      const solver = scope[name];
      if (!solver) continue;
      const solve = solver.solve;
      solver.solve = (match, ...args) => {
        const needsFullRules = [match.player, match.enemy].some(actor =>
          actor.domain || actor.domains.length
          || (actor.learned.includes('tigerUpgrade') && !actor.disabled.includes('tigerUpgrade')));
        return needsFullRules ? null : solve.call(solver, match, ...args);
      };
    }
    const policy = scope.XiuAI;
    if (typeof policy?.choose !== 'function' || typeof policy.allocate !== 'function') {
      throw new Error('电脑策略未完整加载：' + id);
    }
    policies.set(id, policy);
  }

  function policyFor(id) {
    const level = difficulty(id);
    const policy = policies.get(level.id);
    if (!policy) throw new Error('缺少电脑策略文件：' + level.label);
    return policy;
  }

  function allocate(save, knownOpponent, rng = Math.random, id) {
    return policyFor(id).allocate(save, knownOpponent, rng);
  }

  function choose(view, cards, rng, id) {
    return policyFor(id).choose(view, cards, rng);
  }

  globalThis.XiuAI = { difficulties, difficulty, installPolicy, allocate, choose };
})();
