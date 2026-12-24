import { TROOPS } from '../stats/troops.js';
import { ABILITIES } from '../stats/abilities.js';
import { ACADEMY_LEVEL_COSTS, ACADEMY_UPGRADES } from '../academy/academy.js';
import { JUNGLE_MONSTER_TYPES, JUNGLE_WANDERER_TYPES } from '../stats/monsters/index.js';
import { NEUTRAL_DRAGON_STATS } from '../stats/dragons/dragon.js';
import { HERO_SPLASH_URLS, UNIT_ICON_URLS } from '../assets/heroes/icons.js';
import { ABILITY_ICON_URLS, HERO_PASSIVE_ICON_URLS } from '../assets/heroes/ability_icons.js';

const RULES = [
  ['Gameplay overview', 'rules/gameplay-reference.md'],
  ['Draft', 'rules/draft.md'],
  ['Combat and effects', 'rules/combat.md'],
  ['Movement and arena', 'rules/movement.md'],
  ['Resources and Academy', 'rules/resources-and-academy.md'],
  ['Jungle', 'rules/jungle.md'],
  ['Neutral dragon', 'rules/dragons.md'],
  ['Hero-specific technical rules', 'rules/heroes/README.md'],
  ['Eli · technical interactions', 'rules/heroes/eli.md'],
  ['Trump · technical rules', 'rules/heroes/trump.md'],
];
const DEVELOPER_DOCS = [
  ['Architecture', 'docs/architecture.md'],
  ['Development guide', 'docs/development.md'],
  ['Runtime mechanics', 'docs/runtime-mechanics.md'],
  ['Re:creators Wikia', 'docs/wikia.md'],
  ['Stat normalization', 'docs/stat-normalization.md'],
  ['Adding a hero', 'docs/adding-a-hero.md'],
  ['Adding a jungle monster', 'docs/adding-a-jungle-monster.md'],
];
const HEROES = TROOPS.filter((hero) => hero.isPlayableHero !== false).sort((a, b) => a.name.localeCompare(b.name));
const PLAYABLE_ABILITIES = ABILITIES.filter((ability) => !ability.temporaryActionOnly && !ability.basicAttackOnly);
const ABILITIES_BY_HERO = PLAYABLE_ABILITIES.reduce((groups, ability) => {
  (groups[ability.troop] ||= []).push(ability);
  return groups;
}, Object.create(null));
const MONSTERS = [...JUNGLE_MONSTER_TYPES, ...JUNGLE_WANDERER_TYPES];
export const WIKI_CATALOG = Object.freeze({
  heroes: HEROES,
  abilities: PLAYABLE_ABILITIES,
  upgrades: ACADEMY_UPGRADES,
  monsters: MONSTERS,
  dragon: NEUTRAL_DRAGON_STATS,
});
const CORE_HERO_STATS = [
  'inkCost', 'hp', 'force', 'atk', 'apt', 'armor', 'magicResist', 'movement', 'range', 'sight',
  'attackCost', 'initialAC', 'acPerTurn', 'size', 'mass', 'criticalChance', 'criticalDamage',
  'tenacity', 'precision', 'aggro', 'preferredTargetTag', 'movementType', 'attackStyle', 'attackTypes', 'psychologicalResistance',
];
const TECHNICAL_KEYS = new Set([
  'id', 'name', 'troop', 'description', 'icon', 'color', 'sprite', 'spriteFile', 'visual', 'visuals',
  'preview', 'weaponSprite', 'weaponVisuals', 'flightVisual', 'effectIcon', 'projectileSprite',
  'onCast', 'onHit', 'onExpire', 'onImpact', 'source', 'placeholder',
]);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function safeLink(href) {
  const value = String(href || '').trim();
  return /^(https?:|\.\.?\/|#|mailto:)/i.test(value) ? value : '#';
}

function renderInline(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, href) => `<a href="${escapeHtml(safeLink(href))}">${label}</a>`);
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return html;
}

function renderMarkdown(markdown) {
  if (!markdown?.trim()) return '<p class="wiki-muted">No document is available for this entry yet.</p>';
  const lines = markdown.replace(/\r/g, '').split('\n');
  const blocks = [];
  let paragraph = [];
  let list = [];
  let table = [];
  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push(`<ul>${list.map((line) => `<li>${renderInline(line)}</li>`).join('')}</ul>`);
    list = [];
  };
  const flushTable = () => {
    if (table.length) {
      const rows = table.map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim()));
      const dataRows = rows.filter((row) => !row.every((cell) => /^:?-{2,}:?$/.test(cell)));
      if (dataRows.length) {
        const [header, ...body] = dataRows;
        blocks.push(`<div class="wiki-table-wrap"><table><thead><tr>${header.map((cell) => `<th>${renderInline(cell)}</th>`).join('')}</tr></thead><tbody>${body.map((row) => `<tr>${header.map((_cell, index) => `<td>${renderInline(row[index] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      }
    }
    table = [];
  };
  for (const line of lines) {
    if (/^\|.*\|$/.test(line.trim())) {
      flushParagraph(); flushList(); table.push(line); continue;
    }
    flushTable();
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      flushParagraph(); flushList();
      const level = Math.min(4, Number(heading[1].length) + 1);
      blocks.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
    } else if (/^\s*[-*]\s+/.test(line)) {
      flushParagraph(); list.push(line.replace(/^\s*[-*]\s+/, ''));
    } else if (!line.trim()) {
      flushParagraph(); flushList();
    } else if (/^\s*>/.test(line)) {
      flushParagraph(); flushList(); blocks.push(`<blockquote>${renderInline(line.replace(/^\s*>\s?/, ''))}</blockquote>`);
    } else paragraph.push(line.trim());
  }
  flushParagraph(); flushList(); flushTable();
  return blocks.join('');
}

function readSections(markdown) {
  const sections = [];
  let current = { title: '', level: 1, lines: [] };
  for (const line of String(markdown || '').split(/\r?\n/)) {
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      if (current.title || current.lines.length) sections.push({ ...current, body: current.lines.join('\n') });
      current = { title: heading[2], level: heading[1].length, lines: [] };
    } else current.lines.push(line);
  }
  if (current.title || current.lines.length) sections.push({ ...current, body: current.lines.join('\n') });
  return sections;
}

function prettyLabel(key) {
  const acronyms = new Map([['apt', 'APT'], ['atk', 'ATT'], ['ac', 'AC'], ['hp', 'HP'], ['ap', 'AP'], ['ink', 'Ink'], ['id', 'ID']]);
  return String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').split('.').map((part) =>
    acronyms.get(part.toLowerCase()) || part.replace(/^./, (char) => char.toUpperCase()),
  ).join(' · ');
}

function formatValue(value, path = '') {
  const key = path.split('.').at(-1) || '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (/scaling|fraction|multiplier|percent|bonus/i.test(path) && Math.abs(value) <= 5) {
      const percentage = value * 100;
      return `${Number.isInteger(percentage) ? percentage : percentage.toFixed(1)}%`;
    }
    if (/chance/i.test(key) && value <= 1) return `${(value * 100).toFixed(value * 100 % 1 ? 1 : 0)}%`;
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
  }
  return String(value);
}

export function flattenMetrics(value, prefix = '', rows = [], depth = 0) {
  if (value === null || value === undefined || depth > 4) return rows;
  if (Array.isArray(value)) {
    if (value.every((item) => item === null || ['string', 'number', 'boolean'].includes(typeof item))) {
      rows.push([prettyLabel(prefix), value.map((item) => formatValue(item, prefix)).join(', ')]);
    } else value.forEach((item, index) => flattenMetrics(item, `${prefix}[${index + 1}]`, rows, depth + 1));
    return rows;
  }
  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (TECHNICAL_KEYS.has(key) || typeof nested === 'function') continue;
      flattenMetrics(nested, prefix ? `${prefix}.${key}` : key, rows, depth + 1);
    }
    return rows;
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') {
    if (prefix) rows.push([prettyLabel(prefix), formatValue(value, prefix)]);
  }
  return rows;
}

function metricTable(rows, className = '') {
  const filtered = rows.filter((row) => row[1] !== undefined && row[1] !== '');
  if (!filtered.length) return '<p class="wiki-muted">No numeric parameters are set for this entry.</p>';
  return `<dl class="wiki-metrics ${className}">${filtered.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
}

function heroStatsRows(hero) {
  const rows = CORE_HERO_STATS.filter((key) => hero[key] !== undefined).map((key) => [prettyLabel(key), formatValue(hero[key], key)]);
  if (hero.basicAttack) rows.push(...flattenMetrics(hero.basicAttack, 'Basic attack'));
  if (hero.passive) rows.push(...flattenMetrics(hero.passive, 'Passive parameters'));
  if (hero.swarm) rows.push(...flattenMetrics(hero.swarm, 'Swarm parameters'));
  return rows;
}

function imageMarkup(src, alt, className, fallback = '') {
  if (!src) return `<div class="wiki-image-fallback ${className}">${escapeHtml(fallback || alt.slice(0, 1))}</div>`;
  return `<img class="${className}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">`;
}

function resolveAbilitySection(sections, ability, index) {
  const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const name = normalize(ability.name || '');
  return sections.find((section) => section.level <= 3 && section.title && normalize(section.title).includes(name)) ||
    sections.find((section) => section.level <= 3 && new RegExp(`competence\\s*${index + 1}\\b`, 'i').test(normalize(section.title))) || null;
}

const docCache = new Map();
async function loadMarkdown(path) {
  if (!docCache.has(path)) {
    const url = new URL(`../${path}`, import.meta.url);
    docCache.set(path, fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
      return response.text();
    }));
  }
  return docCache.get(path);
}

export class WikiPanel {
  constructor(root) {
    this.root = root;
    this.sidebar = root.querySelector('#wikiSidebar');
    this.content = root.querySelector('#wikiContent');
    this.section = 'rules';
    this.item = RULES[0][1];
    this.requestId = 0;
    root.querySelector('#closeWikia').addEventListener('click', () => this.close());
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-wiki-section], [data-wiki-item]');
      if (!button) return;
      if (button.dataset.wikiSection) {
        this.section = button.dataset.wikiSection;
        this.item = this.firstItemFor(this.section);
      } else this.item = button.dataset.wikiItem;
      this.render();
    });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !this.root.classList.contains('hidden')) this.close();
    });
  }

  firstItemFor(section) {
    if (section === 'rules') return RULES[0][1];
    if (section === 'dev') return DEVELOPER_DOCS[0][1];
    if (section === 'heroes') return HEROES[0]?.id || '';
    if (section === 'academy') return 'overview';
    if (section === 'jungle') return 'overview';
    return '';
  }

  open() {
    this.root.classList.remove('hidden');
    this.section = 'rules';
    this.item = this.firstItemFor('rules');
    this.render();
  }

  close() {
    this.root.classList.add('hidden');
    document.getElementById('openWikia')?.focus();
  }

  renderSidebar() {
    const sections = [
      ['rules', 'Rules', '§'], ['dev', 'Dev', '</>'], ['heroes', 'Heroes', '✦'],
      ['academy', 'Academy', '◇'], ['jungle', 'Jungle', '♧'],
    ];
    const list = this.section === 'rules' ? RULES : this.section === 'dev' ? DEVELOPER_DOCS : [];
    const itemMarkup = list.length
      ? `<div class="wiki-nav-items">${list.map(([name, path]) => `<button type="button" data-wiki-item="${escapeHtml(path)}" class="${this.item === path ? 'active' : ''}">${escapeHtml(name)}</button>`).join('')}</div>`
      : this.section === 'heroes'
        ? `<div class="wiki-nav-items">${HEROES.map((hero) => `<button type="button" data-wiki-item="${escapeHtml(hero.id)}" class="${this.item === hero.id ? 'active' : ''}">${escapeHtml(hero.name)}</button>`).join('')}</div>`
        : this.section === 'academy'
          ? `<div class="wiki-nav-items"><button type="button" data-wiki-item="overview" class="${this.item === 'overview' ? 'active' : ''}">Academy rules</button>${ACADEMY_UPGRADES.map((upgrade) => `<button type="button" data-wiki-item="${escapeHtml(upgrade.id)}" class="${this.item === upgrade.id ? 'active' : ''}">${escapeHtml(upgrade.name)}</button>`).join('')}</div>`
          : this.section === 'jungle'
            ? `<div class="wiki-nav-items"><button data-wiki-item="overview" class="${this.item === 'overview' ? 'active' : ''}">Jungle rules</button>${MONSTERS.map((monster) => `<button type="button" data-wiki-item="${escapeHtml(monster.id)}" class="${this.item === monster.id ? 'active' : ''}">${escapeHtml(monster.name)}</button>`).join('')}<button type="button" data-wiki-item="neutral-dragon" class="${this.item === 'neutral-dragon' ? 'active' : ''}">Neutral dragon</button></div>`
            : '';
    this.sidebar.innerHTML = `${sections.map(([id, label, icon]) => `<button class="wiki-section-button ${this.section === id ? 'active' : ''}" data-wiki-section="${id}" type="button"><span>${icon}</span>${label}</button>`).join('')}${itemMarkup}`;
  }

  async render() {
    this.renderSidebar();
    const requestId = ++this.requestId;
    this.content.innerHTML = '<div class="wiki-loading">Loading entry…</div>';
    try {
      let html;
      if (this.section === 'rules' || this.section === 'dev') html = await this.renderDocument(this.item);
      else if (this.section === 'heroes') html = await this.renderHero(this.item);
      else if (this.section === 'academy') html = await this.renderAcademy(this.item);
      else html = await this.renderJungle(this.item);
      if (requestId === this.requestId) this.content.innerHTML = html;
    } catch (error) {
      if (requestId === this.requestId) this.content.innerHTML = `<article class="wiki-error"><h1>Entry unavailable</h1><p>${escapeHtml(error.message)}</p><p>Open the game through the local web server so Markdown documents can be loaded.</p></article>`;
    }
  }

  async renderDocument(path) {
    const markdown = await loadMarkdown(path);
    return `<article class="wiki-prose"><small class="wiki-eyebrow">${escapeHtml(path)}</small>${renderMarkdown(markdown)}</article>`;
  }

  async renderHero(heroId) {
    const hero = HEROES.find((entry) => entry.id === heroId);
    if (!hero) throw new Error(`Hero not found: ${heroId}`);
    let markdown = '';
    try { markdown = await loadMarkdown(`stats/heroes/${hero.id}/gameplay.md`); } catch { /* Optional draft hero page. */ }
    const sections = readSections(markdown);
    let inPassive = false;
    const passiveSections = sections.filter((section) => {
      if (section.level === 2) inPassive = /^passif/i.test(section.title);
      return inPassive && /^passif/i.test(section.title) || inPassive && section.level > 2;
    });
    const basicSections = sections.filter((section) => /attaque de base|basic attack/i.test(section.title));
    const abilities = ABILITIES_BY_HERO[hero.id] || [];
    const abilitySections = abilities.map((ability, index) => resolveAbilitySection(sections, ability, index));
    const splash = HERO_SPLASH_URLS[hero.id] || UNIT_ICON_URLS[hero.id];
    const skillCards = abilities.map((ability, index) => {
      const section = abilitySections[index];
      const icon = ABILITY_ICON_URLS[ability.id];
      const metrics = flattenMetrics(ability);
      return `<section class="wiki-skill-card">${imageMarkup(icon, ability.name, 'wiki-skill-icon', ability.name)}<div class="wiki-skill-copy"><div class="wiki-skill-title"><span>SKILL ${index + 1}</span><h3>${escapeHtml(ability.name)}</h3></div>${renderMarkdown(section?.body || ability.description || '')}${metricTable(metrics)}</div></section>`;
    }).join('');
    const passiveIcon = HERO_PASSIVE_ICON_URLS[hero.id];
    const identityIntro = sections.find((section) => section.level === 1)?.body || '';
    const bio = identityIntro ? renderMarkdown(identityIntro) : `<p>${escapeHtml(hero.description || '')}</p>`;
    const bodySections = [...passiveSections, ...basicSections, ...abilitySections.filter(Boolean)];
    const technicalPath = `rules/heroes/${hero.id}.md`;
    let technical = '';
    try { technical = await loadMarkdown(technicalPath); } catch { /* Most heroes need no separate technical rule page. */ }
    const passiveMarkup = passiveSections.length
      ? `<section class="wiki-prose wiki-hero-foundation"><h2>Passive</h2><div class="wiki-passive-entry">${imageMarkup(passiveIcon, `${hero.name} passive`, 'wiki-passive-icon', 'P')}<div>${passiveSections.map((section) => `${section.level > 2 ? `<h3>${renderInline(section.title)}</h3>` : ''}${renderMarkdown(section.body)}`).join('')}</div></div></section>`
      : '';
    const basicMarkup = basicSections.length
      ? `<section class="wiki-prose wiki-hero-foundation"><h2>Basic attack</h2>${basicSections.map((section) => renderMarkdown(section.body)).join('')}</section>`
      : '';
    const otherSections = sections.filter((section) => section.level > 1 && !bodySections.includes(section));
    return `<article class="wiki-hero-page"><header class="wiki-hero-banner">${imageMarkup(splash, hero.name, 'wiki-hero-splash', hero.icon || hero.name)}<div class="wiki-hero-heading"><small>HERO DATABASE</small><h1>${escapeHtml(hero.name)}</h1><p>${escapeHtml(hero.description || '')}</p></div></header><section class="wiki-prose wiki-hero-intro">${bio}</section><section class="wiki-data-section"><h2>Combat profile</h2>${metricTable(heroStatsRows(hero), 'wiki-hero-metrics')}</section>${passiveMarkup}${basicMarkup}<section class="wiki-data-section"><h2>Abilities</h2><div class="wiki-skills">${skillCards || '<p class="wiki-muted">No registered abilities yet.</p>'}</div></section>${otherSections.length ? `<details class="wiki-source-notes"><summary>Additional gameplay notes</summary>${otherSections.map((section) => `<h3>${renderInline(section.title)}</h3>${renderMarkdown(section.body)}`).join('')}</details>` : ''}${technical ? `<details class="wiki-source-notes"><summary>Technical rules</summary>${renderMarkdown(technical)}</details>` : ''}</article>`;
  }

  async renderAcademy(upgradeId) {
    const upgrade = ACADEMY_UPGRADES.find((entry) => entry.id === upgradeId);
    const rules = await loadMarkdown('rules/resources-and-academy.md');
    const list = ACADEMY_UPGRADES.map((entry) => `<button type="button" data-wiki-item="${escapeHtml(entry.id)}" class="wiki-inline-choice ${entry.id === upgradeId ? 'active' : ''}">${escapeHtml(entry.name)}</button>`).join('');
    if (!upgrade) return `<article class="wiki-prose"><small class="wiki-eyebrow">ACADEMY</small><h1>Academy</h1><p>Upgrade cost by hero level: ${ACADEMY_LEVEL_COSTS.map((cost) => `${cost} XP`).join(' · ')}.</p><div class="wiki-inline-choices">${list}</div>${renderMarkdown(rules)}</article>`;
    const metrics = flattenMetrics(upgrade);
    return `<article class="wiki-prose wiki-data-page"><small class="wiki-eyebrow">ACADEMY UPGRADE</small><h1>${escapeHtml(upgrade.name)}</h1><p>${escapeHtml(upgrade.description || '')}</p><div class="wiki-inline-choices">${list}</div><h2>Upgrade data</h2>${metricTable(metrics)}<p class="wiki-muted">XP price depends on the hero’s current level: ${ACADEMY_LEVEL_COSTS.map((cost) => `${cost} XP`).join(' · ')}.</p></article>`;
  }

  async renderJungle(item) {
    if (item === 'overview') {
      const [rules, dragonRules] = await Promise.all([loadMarkdown('rules/jungle.md'), loadMarkdown('rules/dragons.md')]);
      return `<article class="wiki-prose"><small class="wiki-eyebrow">JUNGLE ENCYCLOPEDIA</small><h1>Jungle rules</h1>${renderMarkdown(rules)}<h2>Neutral dragon</h2>${renderMarkdown(dragonRules)}<section class="wiki-data-section"><h2>Dragon base stats</h2>${metricTable(flattenMetrics(NEUTRAL_DRAGON_STATS))}</section><h2>Dragon variants</h2><div class="wiki-variant-grid">${NEUTRAL_DRAGON_STATS.variants.map((variant) => `<article><h3>${escapeHtml(variant.name)}</h3>${metricTable(flattenMetrics(variant))}</article>`).join('')}</div></article>`;
    }
    if (item === 'neutral-dragon') return this.renderJungle('overview');
    const monster = MONSTERS.find((entry) => entry.id === item);
    if (!monster) throw new Error(`Jungle entry not found: ${item}`);
    const jungleRules = await loadMarkdown('rules/jungle.md');
    const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const monsterRule = readSections(jungleRules).find((section) => section.level === 3 &&
      (normalize(section.title).includes(normalize(monster.name)) ||
        (JUNGLE_WANDERER_TYPES.includes(monster) && /wandering amnesty|wandering catharsis/i.test(section.title))));
    const sprite = monster.sprite ? new URL(`../assets/monsters/sprites/${monster.sprite}`, import.meta.url).href : '';
    const classText = JUNGLE_WANDERER_TYPES.includes(monster) ? 'Wandering neutral' : 'Jungle camp monster';
    return `<article class="wiki-hero-page"><header class="wiki-hero-banner wiki-monster-banner">${imageMarkup(sprite, monster.name, 'wiki-hero-splash', monster.name)}<div class="wiki-hero-heading"><small>${classText.toUpperCase()}</small><h1>${escapeHtml(monster.name)}</h1><p>${escapeHtml(monster.description || '')}</p>${monster.virtue ? `<p class="wiki-virtue">Virtue · ${escapeHtml(monster.virtue)}</p>` : ''}</div></header><section class="wiki-data-section"><h2>Monster stats and ratios</h2>${metricTable(flattenMetrics(monster), 'wiki-hero-metrics')}</section>${monsterRule ? `<section class="wiki-prose wiki-hero-foundation"><h2>Monster rules</h2>${renderMarkdown(monsterRule.body)}</section>` : ''}</article>`;
  }
}
