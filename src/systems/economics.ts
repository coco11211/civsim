/**
 * Economic system - handles resource production, consumption, and management
 */

import { WorldState, Civilization, ResourceType } from '../types/core.js';

export class EconomicSystem {
  constructor(_seed?: number) {
    // Seed reserved for future use
  }

  update(world: WorldState): void {
    this.produceResources(world);
    this.consumeResources(world);
    this.replenishResources(world);
    this.developRegions(world);
  }

  /**
   * Produce resources from regions
   */
  private produceResources(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      for (const regionId of civ.regions) {
        const region = world.regions.get(regionId);
        if (!region) continue;

        for (const resource of region.resources) {
          // Production based on population and development
          const laborForce = Math.min(region.population, 10000) / 10000;
          const developmentBonus = 1 + (region.development / 100);
          const baseProduction = resource.amount * 0.01;
          const production = Math.floor(baseProduction * laborForce * developmentBonus);

          // Add to civilization treasury
          const current = civ.treasury.get(resource.type) ?? 0;
          civ.treasury.set(resource.type, current + production);

          // Deplete non-renewable resources
          if (!resource.replenishRate) {
            resource.amount = Math.max(0, resource.amount - production);
          }
        }
      }
    }
  }

  /**
   * Civilizations consume resources
   */
  private consumeResources(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      // Consume food (already handled in demographics)

      // Military upkeep
      const militaryUpkeep = Math.floor(civ.militaryPower * 0.1);
      const gold = civ.treasury.get(ResourceType.GOLD) ?? 0;

      if (gold < militaryUpkeep) {
        // Can't afford military, reduce power
        civ.militaryPower = Math.floor(civ.militaryPower * 0.95);
      } else {
        civ.treasury.set(ResourceType.GOLD, gold - militaryUpkeep);
      }

      // Development costs
      for (const regionId of civ.regions) {
        const region = world.regions.get(regionId);
        if (!region || region.development >= 100) continue;

        const stone = civ.treasury.get(ResourceType.STONE) ?? 0;
        const wood = civ.treasury.get(ResourceType.WOOD) ?? 0;

        if (stone > 10 && wood > 10) {
          civ.treasury.set(ResourceType.STONE, stone - 10);
          civ.treasury.set(ResourceType.WOOD, wood - 10);
          // Development increase handled in developRegions
        }
      }
    }
  }

  /**
   * Replenish renewable resources
   */
  private replenishResources(world: WorldState): void {
    for (const region of world.regions.values()) {
      for (const resource of region.resources) {
        if (resource.replenishRate) {
          resource.amount += resource.replenishRate;
          // Cap at reasonable maximum
          resource.amount = Math.min(resource.amount, 10000);
        }
      }
    }
  }

  /**
   * Develop regions over time
   */
  private developRegions(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      for (const regionId of civ.regions) {
        const region = world.regions.get(regionId);
        if (!region || region.development >= 100) continue;

        // Development based on population, stability, and resources
        let developmentGrowth = 0;

        if (region.population > 5000) {
          developmentGrowth += 0.5;
        }

        if (civ.stability > 70) {
          developmentGrowth += 0.3;
        }

        const stone = civ.treasury.get(ResourceType.STONE) ?? 0;
        const wood = civ.treasury.get(ResourceType.WOOD) ?? 0;

        if (stone > 50 && wood > 50) {
          developmentGrowth += 0.5;
        }

        // Technology bonus
        developmentGrowth += civ.technologies.length * 0.1;

        region.development = Math.min(100, region.development + developmentGrowth);
      }
    }
  }

  /**
   * Calculate GDP for a civilization
   */
  calculateGDP(civ: Civilization, world: WorldState): number {
    let gdp = 0;

    for (const regionId of civ.regions) {
      const region = world.regions.get(regionId);
      if (!region) continue;

      gdp += region.population * (1 + region.development / 100);

      for (const resource of region.resources) {
        gdp += resource.amount * this.getResourceValue(resource.type);
      }
    }

    return Math.floor(gdp);
  }

  private getResourceValue(type: ResourceType): number {
    const values: Record<ResourceType, number> = {
      [ResourceType.FOOD]: 1,
      [ResourceType.WOOD]: 2,
      [ResourceType.STONE]: 2,
      [ResourceType.IRON]: 5,
      [ResourceType.GOLD]: 10,
      [ResourceType.COAL]: 4,
      [ResourceType.OIL]: 8,
      [ResourceType.URANIUM]: 15,
      [ResourceType.LUXURY]: 12,
      [ResourceType.KNOWLEDGE]: 20
    };
    return values[type] ?? 1;
  }
}
