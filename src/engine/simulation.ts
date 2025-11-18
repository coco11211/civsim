/**
 * Main simulation engine - orchestrates all subsystems
 */

import { WorldState, EventType } from '../types/core.js';
import { WorldGenerator, WorldGenerationConfig } from '../generators/world-generator.js';
import { DemographicsSystem } from '../systems/demographics.js';
import { EconomicSystem } from '../systems/economics.js';
import { DiplomacySystem } from '../systems/diplomacy.js';
import { WarfareSystem } from '../systems/warfare.js';
import { TechnologySystem } from '../systems/technology.js';
import { DisasterSystem } from '../systems/disasters.js';

export interface SimulationConfig {
  worldConfig: WorldGenerationConfig;
  seed?: number;
  yearsPerTick?: number;
}

export class SimulationEngine {
  private world: WorldState;
  private demographics: DemographicsSystem;
  private economics: EconomicSystem;
  private diplomacy: DiplomacySystem;
  private warfare: WarfareSystem;
  private technology: TechnologySystem;
  private disasters: DisasterSystem;
  private config: SimulationConfig;
  private running: boolean = false;

  constructor(config: SimulationConfig) {
    this.config = config;
    const seed = config.seed ?? Date.now();

    // Generate initial world
    const generator = new WorldGenerator(config.worldConfig);
    this.world = generator.generate();

    // Initialize systems with same seed for consistency
    this.demographics = new DemographicsSystem(seed + 1);
    this.economics = new EconomicSystem(seed + 2);
    this.diplomacy = new DiplomacySystem(seed + 3);
    this.warfare = new WarfareSystem(seed + 4);
    this.technology = new TechnologySystem(seed + 5);
    this.disasters = new DisasterSystem(seed + 6);
  }

  /**
   * Get current world state (read-only)
   */
  getWorld(): Readonly<WorldState> {
    return this.world;
  }

  /**
   * Advance simulation by one tick
   */
  tick(): void {
    const yearsPerTick = this.config.yearsPerTick ?? 1;
    this.world.currentYear += yearsPerTick;

    // Update all systems in order
    // Order matters for some dependencies

    // 1. Demographics - population grows
    this.demographics.update(this.world);

    // 2. Economics - resources produced and consumed
    this.economics.update(this.world);

    // 3. Technology - civilizations research
    this.technology.update(this.world);

    // 4. Diplomacy - relations evolve
    this.diplomacy.update(this.world);

    // 5. Warfare - battles and wars
    this.warfare.update(this.world);

    // 6. Disasters - random events
    this.disasters.update(this.world);

    // 7. Cleanup - remove dead civilizations
    this.cleanupDeadCivilizations();
  }

  /**
   * Run simulation for N ticks
   */
  run(ticks: number, callback?: (year: number) => void): void {
    this.running = true;

    for (let i = 0; i < ticks && this.running; i++) {
      this.tick();

      if (callback) {
        callback(this.world.currentYear);
      }
    }
  }

  /**
   * Run simulation continuously
   */
  async runContinuous(tickCallback?: (year: number) => void, interval: number = 100): Promise<void> {
    this.running = true;

    while (this.running) {
      this.tick();

      if (tickCallback) {
        tickCallback(this.world.currentYear);
      }

      // Allow async operations
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }

  /**
   * Stop continuous simulation
   */
  stop(): void {
    this.running = false;
  }

  /**
   * Get simulation statistics
   */
  getStatistics() {
    const civs = Array.from(this.world.civilizations.values());
    const regions = Array.from(this.world.regions.values());

    const totalPopulation = civs.reduce((sum, civ) => sum + civ.population, 0);
    const activeWars = this.world.activeWars.size;
    const totalRegions = regions.length;
    const claimedRegions = regions.filter(r => r.ownerId).length;

    const avgDevelopment = regions.reduce((sum, r) => sum + r.development, 0) / totalRegions;

    const techLevels = civs.map(civ => civ.technologies.length);
    const avgTech = techLevels.reduce((a, b) => a + b, 0) / Math.max(1, civs.length);

    return {
      year: this.world.currentYear,
      civilizations: civs.length,
      totalPopulation,
      totalRegions,
      claimedRegions,
      unclaimedRegions: totalRegions - claimedRegions,
      activeWars,
      averageDevelopment: Math.round(avgDevelopment),
      averageTechnologies: Math.round(avgTech),
      historicalEvents: this.world.history.length,
      disasters: this.world.disasters.length
    };
  }

  /**
   * Get top civilizations by various metrics
   */
  getLeaderboard() {
    const civs = Array.from(this.world.civilizations.values());

    const byPopulation = [...civs].sort((a, b) => b.population - a.population).slice(0, 5);
    const byTerritory = [...civs].sort((a, b) => b.regions.length - a.regions.length).slice(0, 5);
    const byMilitary = [...civs].sort((a, b) => b.militaryPower - a.militaryPower).slice(0, 5);
    const byTechnology = [...civs].sort((a, b) => b.technologies.length - a.technologies.length).slice(0, 5);

    return {
      byPopulation: byPopulation.map(c => ({ name: c.name, value: c.population })),
      byTerritory: byTerritory.map(c => ({ name: c.name, value: c.regions.length })),
      byMilitary: byMilitary.map(c => ({ name: c.name, value: c.militaryPower })),
      byTechnology: byTechnology.map(c => ({ name: c.name, value: c.technologies.length }))
    };
  }

  /**
   * Get recent historical events
   */
  getRecentHistory(count: number = 10) {
    return this.world.history.slice(-count);
  }

  /**
   * Remove civilizations with no regions
   */
  private cleanupDeadCivilizations(): void {
    for (const [civId, civ] of this.world.civilizations) {
      if (civ.regions.length === 0) {
        this.world.civilizations.delete(civId);

        // Record destruction event if not already recorded
        const alreadyRecorded = this.world.history.some(
          e => e.type === EventType.CIVILIZATION_DESTROYED && e.participants.includes(civId)
        );

        if (!alreadyRecorded) {
          this.world.history.push({
            id: `event-${Date.now()}`,
            year: this.world.currentYear,
            type: EventType.CIVILIZATION_DESTROYED,
            title: `${civ.name} Has Fallen`,
            description: `The once-great ${civ.name} has been completely destroyed.`,
            participants: [civId],
            significance: 9
          });
        }
      }
    }
  }

  /**
   * Export world state for saving
   */
  exportState(): string {
    // Convert Maps to objects for JSON serialization
    const exportWorld = {
      ...this.world,
      regions: Array.from(this.world.regions.entries()),
      civilizations: Array.from(this.world.civilizations.entries()).map(([id, civ]) => [
        id,
        {
          ...civ,
          treasury: Array.from(civ.treasury.entries()),
          diplomaticRelations: Array.from(civ.diplomaticRelations.entries())
        }
      ]),
      technologies: Array.from(this.world.technologies.entries()),
      tradeRoutes: Array.from(this.world.tradeRoutes.entries()),
      activeWars: Array.from(this.world.activeWars.entries())
    };

    return JSON.stringify(exportWorld, null, 2);
  }
}
