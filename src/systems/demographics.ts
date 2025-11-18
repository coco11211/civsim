/**
 * Demographics system - handles population growth, migration, and demographics
 */

import { WorldState, Region, ResourceType } from '../types/core.js';
import { RandomGenerator } from '../utils/random.js';

export class DemographicsSystem {
  private rng: RandomGenerator;

  constructor(seed?: number) {
    this.rng = new RandomGenerator(seed);
  }

  /**
   * Update all population-related mechanics
   */
  update(world: WorldState): void {
    this.updatePopulationGrowth(world);
    this.processMigration(world);
    this.updateCivilizationPopulation(world);
  }

  /**
   * Calculate and apply population growth to all regions
   */
  private updatePopulationGrowth(world: WorldState): void {
    for (const region of world.regions.values()) {
      if (region.population === 0 || !region.ownerId) continue;

      const owner = world.civilizations.get(region.ownerId);
      if (!owner) continue;

      // Base growth rate from fertility
      let growthRate = region.fertility / 1000;

      // Stability affects growth
      growthRate *= (owner.stability / 100);

      // Development affects growth (diminishing returns)
      const developmentFactor = 1 + (region.development / 200);
      growthRate *= developmentFactor;

      // Food availability check
      const foodInTreasury = owner.treasury.get(ResourceType.FOOD) ?? 0;
      const foodNeeded = region.population * 0.01;

      if (foodInTreasury < foodNeeded) {
        // Starvation reduces population
        growthRate = -0.02;
      }

      // Apply growth
      const growth = Math.floor(region.population * growthRate);
      region.population = Math.max(0, region.population + growth);

      // Consume food
      if (foodInTreasury >= foodNeeded) {
        owner.treasury.set(ResourceType.FOOD, foodInTreasury - foodNeeded);
      }

      // Random events affect population
      if (this.rng.nextBool(0.01)) {
        const event = this.rng.next();
        if (event < 0.5) {
          // Baby boom
          region.population = Math.floor(region.population * 1.1);
        } else {
          // Disease outbreak
          region.population = Math.floor(region.population * 0.9);
        }
      }
    }
  }

  /**
   * Handle population migration between regions
   */
  private processMigration(world: WorldState): void {
    for (const region of world.regions.values()) {
      if (!region.ownerId || region.population < 1000) continue;

      // Overcrowding triggers migration
      const capacity = this.calculateRegionCapacity(region);
      if (region.population > capacity) {
        const migrants = Math.floor((region.population - capacity) * 0.1);
        this.migratePeople(world, region, migrants);
      }

      // Opportunity-based migration (small amount)
      if (this.rng.nextBool(0.05)) {
        const opportunityMigrants = Math.floor(region.population * 0.02);
        this.migratePeople(world, region, opportunityMigrants);
      }
    }
  }

  private calculateRegionCapacity(region: Region): number {
    let capacity = region.fertility * 100;
    capacity += region.development * 50;
    return capacity;
  }

  private migratePeople(world: WorldState, fromRegion: Region, migrants: number): void {
    if (fromRegion.adjacentRegions.length === 0) return;

    // Find best adjacent region
    const adjacentRegions = fromRegion.adjacentRegions
      .map(id => world.regions.get(id))
      .filter(r => r !== undefined) as Region[];

    // Prefer same owner, better fertility, less crowded
    const scoredRegions = adjacentRegions.map(r => ({
      region: r,
      score: this.scoreMigrationDestination(r, fromRegion)
    }));

    scoredRegions.sort((a, b) => b.score - a.score);

    if (scoredRegions.length > 0) {
      const destination = scoredRegions[0].region;
      const actualMigrants = Math.min(migrants, fromRegion.population);

      fromRegion.population -= actualMigrants;
      destination.population += actualMigrants;

      // If migrating to unclaimed land, claim it
      if (!destination.ownerId && fromRegion.ownerId) {
        destination.ownerId = fromRegion.ownerId;
        const owner = world.civilizations.get(fromRegion.ownerId);
        if (owner && !owner.regions.includes(destination.id)) {
          owner.regions.push(destination.id);
        }
      }
    }
  }

  private scoreMigrationDestination(destination: Region, source: Region): number {
    let score = 0;

    // Same owner bonus
    if (destination.ownerId === source.ownerId) {
      score += 50;
    }

    // Fertility
    score += destination.fertility;

    // Less crowded
    const capacity = this.calculateRegionCapacity(destination);
    const crowdedness = destination.population / Math.max(1, capacity);
    score -= crowdedness * 30;

    // Development
    score += destination.development * 0.5;

    return score;
  }

  /**
   * Update civilization total population
   */
  private updateCivilizationPopulation(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      let totalPop = 0;
      for (const regionId of civ.regions) {
        const region = world.regions.get(regionId);
        if (region) {
          totalPop += region.population;
        }
      }
      civ.population = totalPop;
    }
  }
}
