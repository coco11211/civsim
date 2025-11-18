/**
 * Natural disasters system - handles random catastrophic events
 */

import {
  WorldState,
  NaturalDisaster,
  DisasterType,
  Region,
  TerrainType,
  ClimateType,
  HistoricalEvent,
  EventType
} from '../types/core.js';
import { RandomGenerator, generateUUID } from '../utils/random.js';

export class DisasterSystem {
  private rng: RandomGenerator;

  constructor(seed?: number) {
    this.rng = new RandomGenerator(seed);
  }

  update(world: WorldState): void {
    // Disasters are rare events
    if (this.rng.nextBool(0.05)) {
      this.triggerDisaster(world);
    }
  }

  private triggerDisaster(world: WorldState): void {
    const habitableRegions = Array.from(world.regions.values())
      .filter(r => r.population > 0);

    if (habitableRegions.length === 0) return;

    const region = this.rng.pick(habitableRegions);
    const disasterType = this.selectDisasterType(region);
    const severity = this.rng.nextInt(1, 10);

    const disaster: NaturalDisaster = {
      id: generateUUID(),
      type: disasterType,
      location: region.id,
      year: world.currentYear,
      severity,
      casualties: 0,
      economicDamage: 0
    };

    this.applyDisasterEffects(world, region, disaster);
    world.disasters.push(disaster);

    // Record event
    const event: HistoricalEvent = {
      id: generateUUID(),
      year: world.currentYear,
      type: EventType.NATURAL_DISASTER,
      title: `${this.getDisasterName(disasterType)} Strikes`,
      description: `A devastating ${disasterType} has struck ${region.name}, causing ${disaster.casualties} casualties.`,
      participants: region.ownerId ? [region.ownerId] : [],
      significance: Math.min(10, severity)
    };
    world.history.push(event);
  }

  private selectDisasterType(region: Region): DisasterType {
    const terrain = region.terrain;
    const climate = region.climate;

    // Terrain-specific disasters
    if (terrain === TerrainType.MOUNTAIN && this.rng.nextBool(0.4)) {
      return this.rng.nextBool(0.5) ? DisasterType.EARTHQUAKE : DisasterType.VOLCANIC_ERUPTION;
    }

    if (terrain === TerrainType.OCEAN) {
      return this.rng.nextBool(0.6) ? DisasterType.HURRICANE : DisasterType.TSUNAMI;
    }

    // Climate-specific disasters
    if (climate === ClimateType.TROPICAL) {
      return this.rng.pick([DisasterType.HURRICANE, DisasterType.FLOOD, DisasterType.PLAGUE]);
    }

    if (climate === ClimateType.ARID) {
      return this.rng.pick([DisasterType.DROUGHT, DisasterType.FAMINE]);
    }

    if (climate === ClimateType.ARCTIC) {
      return DisasterType.FAMINE;
    }

    // Default distribution
    return this.rng.pick([
      DisasterType.EARTHQUAKE,
      DisasterType.FLOOD,
      DisasterType.DROUGHT,
      DisasterType.PLAGUE,
      DisasterType.FAMINE
    ]);
  }

  private applyDisasterEffects(world: WorldState, region: Region, disaster: NaturalDisaster): void {
    const severity = disaster.severity;

    switch (disaster.type) {
      case DisasterType.EARTHQUAKE:
        disaster.casualties = Math.floor(region.population * (severity / 100));
        disaster.economicDamage = region.development * severity * 100;
        region.population -= disaster.casualties;
        region.development = Math.max(0, region.development - severity * 2);
        break;

      case DisasterType.VOLCANIC_ERUPTION:
        disaster.casualties = Math.floor(region.population * (severity / 50));
        disaster.economicDamage = region.development * severity * 150;
        region.population -= disaster.casualties;
        region.development = Math.max(0, region.development - severity * 3);
        region.fertility = Math.max(0, region.fertility - severity * 5);
        break;

      case DisasterType.FLOOD:
        disaster.casualties = Math.floor(region.population * (severity / 200));
        disaster.economicDamage = region.development * severity * 80;
        region.population -= disaster.casualties;
        region.development = Math.max(0, region.development - severity);
        // Reduce resources
        for (const resource of region.resources) {
          resource.amount = Math.max(0, resource.amount - severity * 10);
        }
        break;

      case DisasterType.DROUGHT:
        disaster.casualties = Math.floor(region.population * (severity / 150));
        disaster.economicDamage = region.development * severity * 60;
        region.population -= disaster.casualties;
        region.fertility = Math.max(0, region.fertility - severity * 2);
        // Reduce food resources
        for (const resource of region.resources) {
          if (resource.type === 'food') {
            resource.amount = Math.max(0, resource.amount - severity * 20);
          }
        }
        break;

      case DisasterType.PLAGUE:
        disaster.casualties = Math.floor(region.population * (severity / 30));
        disaster.economicDamage = region.development * severity * 40;
        region.population -= disaster.casualties;

        // Plague can spread to adjacent regions
        if (severity > 7) {
          for (const adjId of region.adjacentRegions) {
            const adjRegion = world.regions.get(adjId);
            if (adjRegion && this.rng.nextBool(0.3)) {
              const spreadCasualties = Math.floor(adjRegion.population * 0.1);
              adjRegion.population -= spreadCasualties;
              disaster.casualties += spreadCasualties;
            }
          }
        }
        break;

      case DisasterType.FAMINE:
        disaster.casualties = Math.floor(region.population * (severity / 40));
        disaster.economicDamage = region.development * severity * 50;
        region.population -= disaster.casualties;
        region.fertility = Math.max(0, region.fertility - severity);
        break;

      case DisasterType.HURRICANE:
        disaster.casualties = Math.floor(region.population * (severity / 100));
        disaster.economicDamage = region.development * severity * 120;
        region.population -= disaster.casualties;
        region.development = Math.max(0, region.development - severity * 2);
        break;

      case DisasterType.TSUNAMI:
        disaster.casualties = Math.floor(region.population * (severity / 60));
        disaster.economicDamage = region.development * severity * 200;
        region.population -= disaster.casualties;
        region.development = Math.max(0, region.development - severity * 4);
        break;
    }

    // Update civilization treasury (economic damage)
    if (region.ownerId) {
      const civ = world.civilizations.get(region.ownerId);
      if (civ) {
        // Reduce random resources
        for (const [resourceType, amount] of civ.treasury) {
          const damage = Math.floor(amount * (severity / 100));
          civ.treasury.set(resourceType, Math.max(0, amount - damage));
        }

        // Stability loss
        civ.stability = Math.max(0, civ.stability - severity);
      }
    }
  }

  private getDisasterName(type: DisasterType): string {
    const names: Record<DisasterType, string> = {
      [DisasterType.EARTHQUAKE]: 'Earthquake',
      [DisasterType.FLOOD]: 'Flood',
      [DisasterType.DROUGHT]: 'Drought',
      [DisasterType.PLAGUE]: 'Plague',
      [DisasterType.FAMINE]: 'Famine',
      [DisasterType.VOLCANIC_ERUPTION]: 'Volcanic Eruption',
      [DisasterType.HURRICANE]: 'Hurricane',
      [DisasterType.TSUNAMI]: 'Tsunami'
    };
    return names[type] ?? 'Natural Disaster';
  }
}
