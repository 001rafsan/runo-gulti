// What Gulti shows: the scores, the tower count, birds and goblins left, and the power buttons
import { goblins } from './engine.js';
import { aim, POWERS } from './aim.js';
import { SEAT } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const shot = p => ({ t: 'shot', p, get a() { return aim.a; }, toJSON() { return { t: 'shot', a: aim.a, p }; } });
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.score[p]),
  made: (G, p) => G.score[p] === Math.max(...G.score) && G.score[p] > 0,
  color: (G, p) => SEAT[p],
  status: (G, p, me, on) => on ? 'নিশানা করছে' : `${bn(G.score[p])} পয়েন্ট`,
  score(G, name, me) {
    return `<b>টাওয়ার ${bn(Math.min(G.level + 1, G.towers))}/${bn(G.towers)}</b> · বাকি পাখি ${bn(G.left)} · চোরছানা ${bn(goblins(G.cells))}<br>চোরছানা ১০০ · কাঠ ১০ · বরফ ৫ · পাথর ২০` +
      (G.turn === me && !G.over ? '<br>আকাশে বা টাওয়ারে ছুঁয়ে দিক ঠিক করো, তারপর জোর বাছো' : '');
  },
  buttons(G, me) { if (G.over || G.turn !== me) return []; return POWERS.map(([label, p, cls]) => ({ label, a: shot(p), cls })); },
  auto(G) { return null; },
  key(G, me, k) { if (k === 'arrowup' || k === 'w') aim.a = Math.min(1.5, aim.a + .02); else if (k === 'arrowdown' || k === 's') aim.a = Math.max(-.3, aim.a - .02); return null; },
  botWait: () => 900,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    const pops = res.hits.filter(h => h.k === 'g').length + res.falls.filter(f => f.k === 'g' && f.broke).length;
    if (pops) { sfx.uno(); ctx.burst(pops > 1 ? `${bn(pops)}টা চোরছানা!` : 'চোরছানা ধরা!', '#9cff6a'); ctx.act(p, 'joy', 1); } else if (res.pts) sfx.hit(1); else sfx.no();
    ctx.say(p, res.pts ? `+${bn(res.pts)}` : 'ফসকে গেল', res.pts ? 'joy' : 'cry');
    if (res.cleared) ctx.toast(`টাওয়ার সাফ! বাকি পাখির বোনাস +${bn(res.bonus)}`, 2600);
    if (res.newTower) ctx.note('নতুন টাওয়ার', 1600);
    await ctx.sleep(250);
  },
  end(G) { const rows = [...Array(G.n).keys()].sort((a, b) => G.score[b] - G.score[a]).map(p => [p, `${bn(G.score[p])} পয়েন্ট`, '']); return { rows, goal: `${bn(G.towers)}টা টাওয়ার শেষে সবচেয়ে বেশি পয়েন্ট` }; },
};
