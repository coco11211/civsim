/**
 * CLI display utilities for visualizing simulation state
 */

import { WorldState, Civilization, Region, TerrainType, EventType } from '../types/core.js';

export class Display {
  /**
   * Display a summary of the current world state
   */
  static showSummary(stats: any): void {
    console.log('\n' + '='.repeat(60));
    console.log(`Year ${stats.year} - World Summary`);
    console.log('='.repeat(60));
    console.log(`Civilizations:        ${stats.civilizations}`);
    console.log(`Total Population:     ${stats.totalPopulation.toLocaleString()}`);
    console.log(`Claimed Regions:      ${stats.claimedRegions}/${stats.totalRegions}`);
    console.log(`Active Wars:          ${stats.activeWars}`);
    console.log(`Avg Development:      ${stats.averageDevelopment}%`);
    console.log(`Avg Technologies:     ${stats.averageTechnologies}`);
    console.log(`Historical Events:    ${stats.historicalEvents}`);
    console.log(`Natural Disasters:    ${stats.disasters}`);
    console.log('='.repeat(60) + '\n');
  }

  /**
   * Display leaderboards
   */
  static showLeaderboard(leaderboard: any): void {
    console.log('\n' + '─'.repeat(60));
    console.log('🏆 LEADERBOARDS');
    console.log('─'.repeat(60));

    console.log('\n👥 By Population:');
    leaderboard.byPopulation.forEach((item: any, i: number) => {
      console.log(`  ${i + 1}. ${item.name}: ${item.value.toLocaleString()}`);
    });

    console.log('\n🗺️  By Territory:');
    leaderboard.byTerritory.forEach((item: any, i: number) => {
      console.log(`  ${i + 1}. ${item.name}: ${item.value} regions`);
    });

    console.log('\n⚔️  By Military:');
    leaderboard.byMilitary.forEach((item: any, i: number) => {
      console.log(`  ${i + 1}. ${item.name}: ${item.value.toLocaleString()}`);
    });

    console.log('\n🔬 By Technology:');
    leaderboard.byTechnology.forEach((item: any, i: number) => {
      console.log(`  ${i + 1}. ${item.name}: ${item.value} techs`);
    });

    console.log('─'.repeat(60) + '\n');
  }

  /**
   * Display recent historical events
   */
  static showHistory(events: any[]): void {
    if (events.length === 0) return;

    console.log('\n' + '─'.repeat(60));
    console.log('📜 RECENT HISTORY');
    console.log('─'.repeat(60));

    events.forEach(event => {
      const icon = this.getEventIcon(event.type);
      console.log(`\n${icon} Year ${event.year}: ${event.title}`);
      console.log(`   ${event.description}`);
    });

    console.log('─'.repeat(60) + '\n');
  }

  /**
   * Display detailed civilization info
   */
  static showCivilization(civ: Civilization, world: WorldState): void {
    console.log('\n' + '═'.repeat(60));
    console.log(`${civ.name} (${civ.government})`);
    console.log('═'.repeat(60));
    console.log(`Founded:      Year ${civ.foundedYear}`);
    console.log(`Population:   ${civ.population.toLocaleString()}`);
    console.log(`Territories:  ${civ.regions.length}`);
    console.log(`Stability:    ${civ.stability}%`);
    console.log(`Military:     ${civ.militaryPower.toLocaleString()}`);
    console.log(`Technologies: ${civ.technologies.length}`);

    console.log('\nCulture:');
    console.log(`  Name:          ${civ.culture.name}`);
    console.log(`  Traits:        ${civ.culture.traits.join(', ')}`);
    console.log(`  Innovativeness: ${civ.culture.innovativeness}`);
    console.log(`  Militarism:     ${civ.culture.militarism}`);
    console.log(`  Expansionism:   ${civ.culture.expansionism}`);

    console.log('\nTreasury:');
    for (const [resource, amount] of civ.treasury) {
      if (amount > 0) {
        console.log(`  ${resource}: ${amount.toLocaleString()}`);
      }
    }

    console.log('\nDiplomatic Relations:');
    for (const [otherId, relation] of civ.diplomaticRelations) {
      const other = world.civilizations.get(otherId);
      if (other) {
        const opinionStr = relation.opinion >= 0 ? `+${relation.opinion}` : `${relation.opinion}`;
        console.log(`  ${other.name}: ${relation.relationshipType} (${opinionStr})`);
      }
    }

    console.log('═'.repeat(60) + '\n');
  }

  /**
   * Display a simple ASCII map
   */
  static showMap(world: WorldState, width: number = 80, height: number = 30): void {
    console.log('\n' + '─'.repeat(width));
    console.log('🗺️  WORLD MAP');
    console.log('─'.repeat(width));

    const regions = Array.from(world.regions.values());
    if (regions.length === 0) {
      console.log('(Empty world)');
      return;
    }

    // Find bounds
    const maxX = Math.max(...regions.map(r => r.position.x));
    const maxY = Math.max(...regions.map(r => r.position.y));

    // Create grid
    const scaleX = Math.min(width - 2, maxX + 1);
    const scaleY = Math.min(height - 2, maxY + 1);

    const grid: string[][] = Array(scaleY).fill(null).map(() => Array(scaleX).fill(' '));

    for (const region of regions) {
      const x = Math.floor((region.position.x / (maxX + 1)) * (scaleX - 1));
      const y = Math.floor((region.position.y / (maxY + 1)) * (scaleY - 1));

      if (x >= 0 && x < scaleX && y >= 0 && y < scaleY) {
        grid[y][x] = this.getTerrainChar(region);
      }
    }

    // Print grid
    for (const row of grid) {
      console.log('│' + row.join('') + '│');
    }

    console.log('─'.repeat(width));
    console.log('Legend: ~ Ocean  · Grassland  ♣ Forest  ▲ Mountain  ≈ Desert  ❄ Tundra  ≋ Swamp  ∩ Hills');
    console.log('─'.repeat(width) + '\n');
  }

  /**
   * Progress indicator for simulation
   */
  static showProgress(year: number, targetYear: number, stats: any): void {
    const progress = Math.min(100, (year / targetYear) * 100);
    const barLength = 40;
    const filled = Math.floor((progress / 100) * barLength);
    const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

    process.stdout.write(`\rYear ${year}/${targetYear} [${bar}] ${progress.toFixed(1)}% | Civs: ${stats.civilizations} | Pop: ${stats.totalPopulation.toLocaleString()} | Wars: ${stats.activeWars}`);
  }

  private static getEventIcon(type: EventType): string {
    const icons: Partial<Record<EventType, string>> = {
      civilization_founded: '🏛️',
      civilization_destroyed: '💀',
      war_started: '⚔️',
      war_ended: '🕊️',
      technology_discovered: '🔬',
      natural_disaster: '🌋',
      treaty_signed: '📜',
      revolution: '🚩',
      golden_age: '✨',
      dark_age: '🌑'
    };
    return icons[type] ?? '📰';
  }

  private static getTerrainChar(region: Region): string {
    if (region.ownerId) {
      // Claimed territory - use number/letter based on owner
      const civs = region.ownerId.charCodeAt(0) % 26;
      return String.fromCharCode(65 + civs); // A-Z
    }

    const chars: Record<TerrainType, string> = {
      [TerrainType.OCEAN]: '~',
      [TerrainType.GRASSLAND]: '·',
      [TerrainType.FOREST]: '♣',
      [TerrainType.DESERT]: '≈',
      [TerrainType.MOUNTAIN]: '▲',
      [TerrainType.TUNDRA]: '❄',
      [TerrainType.SWAMP]: '≋',
      [TerrainType.HILLS]: '∩'
    };
    return chars[region.terrain] ?? '?';
  }
}
