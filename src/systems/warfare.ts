/**
 * Warfare system - handles wars, battles, and military conflicts
 */

import {
  WorldState,
  Civilization,
  War,
  WarGoal,
  Battle,
  RelationshipType,
  TreatyType,
  HistoricalEvent,
  EventType
} from '../types/core.js';
import { RandomGenerator, generateUUID } from '../utils/random.js';

export class WarfareSystem {
  private rng: RandomGenerator;

  constructor(seed?: number) {
    this.rng = new RandomGenerator(seed);
  }

  update(world: WorldState): void {
    this.considerWars(world);
    this.conductBattles(world);
    this.updateWarScores(world);
    this.checkWarEndings(world);
  }

  /**
   * Civilizations consider declaring war
   */
  private considerWars(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      // Don't start multiple wars
      const atWar = Array.from(civ.diplomaticRelations.values())
        .some(r => r.relationshipType === RelationshipType.AT_WAR);

      if (atWar) continue;

      // Evaluate potential targets
      for (const [otherId, relation] of civ.diplomaticRelations) {
        if (relation.relationshipType === RelationshipType.AT_WAR) continue;
        if (relation.treaties.some(t => t.type === TreatyType.NON_AGGRESSION)) continue;

        const target = world.civilizations.get(otherId);
        if (!target) continue;

        // War likelihood factors
        let warDesire = 0;

        // Low opinion
        if (relation.opinion < -30) {
          warDesire += 20;
        }

        // Military advantage
        const powerRatio = civ.militaryPower / Math.max(1, target.militaryPower);
        if (powerRatio > 1.5) {
          warDesire += 30;
        } else if (powerRatio < 0.7) {
          warDesire -= 40;
        }

        // Expansionist culture
        warDesire += civ.culture.expansionism * 0.3;
        warDesire += civ.culture.militarism * 0.3;

        // Border tension
        if (this.sharesorder(civ, target, world)) {
          warDesire += 15;
        }

        // Stability - unstable nations less likely to war
        if (civ.stability < 50) {
          warDesire -= 30;
        }

        // Random factor
        warDesire += this.rng.nextInt(-20, 20);

        // Declare war if desire is high enough
        if (warDesire > 60 && this.rng.nextBool(0.05)) {
          this.declareWar(world, civ, target);
        }
      }
    }
  }

  private declareWar(world: WorldState, attacker: Civilization, defender: Civilization): void {
    const war: War = {
      id: generateUUID(),
      name: `${attacker.name}-${defender.name} War`,
      startYear: world.currentYear,
      attackers: [attacker.id],
      defenders: [defender.id],
      battles: [],
      warGoal: this.determineWarGoal(attacker, defender),
      warScore: 0
    };

    // Update relations
    const attackerRelation = attacker.diplomaticRelations.get(defender.id);
    const defenderRelation = defender.diplomaticRelations.get(attacker.id);

    if (attackerRelation) {
      attackerRelation.relationshipType = RelationshipType.AT_WAR;
      attackerRelation.wars.push(war);
      attackerRelation.opinion -= 50;
    }

    if (defenderRelation) {
      defenderRelation.relationshipType = RelationshipType.AT_WAR;
      defenderRelation.wars.push(war);
      defenderRelation.opinion -= 50;
    }

    world.activeWars.set(war.id, war);

    // Record event
    const event: HistoricalEvent = {
      id: generateUUID(),
      year: world.currentYear,
      type: EventType.WAR_STARTED,
      title: `${war.name} Begins`,
      description: `${attacker.name} has declared war on ${defender.name} with the goal of ${war.warGoal}.`,
      participants: [attacker.id, defender.id],
      significance: 8
    };
    world.history.push(event);
  }

  private determineWarGoal(attacker: Civilization, defender: Civilization): WarGoal {
    if (attacker.culture.expansionism > 70) {
      return WarGoal.CONQUEST;
    }

    const powerRatio = attacker.militaryPower / Math.max(1, defender.militaryPower);
    if (powerRatio > 3) {
      return WarGoal.SUBJUGATION;
    }

    const goals = [WarGoal.CONQUEST, WarGoal.RESOURCES, WarGoal.HUMILIATION];
    return this.rng.pick(goals);
  }

  /**
   * Conduct battles in active wars
   */
  private conductBattles(world: WorldState): void {
    for (const war of world.activeWars.values()) {
      if (war.endYear) continue;

      // Battles occur probabilistically
      if (!this.rng.nextBool(0.3)) continue;

      const attacker = world.civilizations.get(war.attackers[0]);
      const defender = world.civilizations.get(war.defenders[0]);

      if (!attacker || !defender) continue;

      // Find border region for battle
      const battleLocation = this.findBattleLocation(attacker, defender, world);
      if (!battleLocation) continue;

      const battle = this.simulateBattle(attacker, defender, battleLocation, world);
      war.battles.push(battle);

      // Update war score
      if (battle.victor === attacker.id) {
        war.warScore += 10;
      } else if (battle.victor === defender.id) {
        war.warScore -= 10;
      }

      // Territory changes on decisive victories
      if (battle.victor) {
        const victor = world.civilizations.get(battle.victor);
        const loser = battle.victor === attacker.id ? defender : attacker;

        if (victor && this.rng.nextBool(0.4)) {
          const region = world.regions.get(battleLocation);
          if (region && region.ownerId === loser.id) {
            // Conquer region
            region.ownerId = victor.id;
            loser.regions = loser.regions.filter(id => id !== region.id);
            if (!victor.regions.includes(region.id)) {
              victor.regions.push(region.id);
            }

            // Population casualties in conquered region
            region.population = Math.floor(region.population * 0.7);
          }
        }
      }
    }
  }

  private findBattleLocation(
    civ1: Civilization,
    civ2: Civilization,
    world: WorldState
  ): string | null {
    for (const regionId of civ1.regions) {
      const region = world.regions.get(regionId);
      if (!region) continue;

      for (const adjId of region.adjacentRegions) {
        const adjRegion = world.regions.get(adjId);
        if (adjRegion?.ownerId === civ2.id) {
          return this.rng.nextBool(0.5) ? regionId : adjId;
        }
      }
    }
    return null;
  }

  private simulateBattle(
    attacker: Civilization,
    defender: Civilization,
    locationId: string,
    world: WorldState
  ): Battle {
    const location = world.regions.get(locationId);
    const defensibility = location?.defensibility ?? 50;

    // Force sizes
    let attackerForce = Math.min(attacker.militaryPower, attacker.population * 0.1);
    let defenderForce = Math.min(defender.militaryPower, defender.population * 0.1);

    // Defender bonus
    defenderForce *= (1 + defensibility / 200);

    // Simulate battle
    const attackerStrength = attackerForce * (0.8 + this.rng.next() * 0.4);
    const defenderStrength = defenderForce * (0.8 + this.rng.next() * 0.4);

    let victor: string | undefined;
    let attackerLosses = 0;
    let defenderLosses = 0;

    if (attackerStrength > defenderStrength) {
      victor = attacker.id;
      attackerLosses = Math.floor(attackerForce * this.rng.nextFloat(0.1, 0.3));
      defenderLosses = Math.floor(defenderForce * this.rng.nextFloat(0.3, 0.6));
    } else {
      victor = defender.id;
      attackerLosses = Math.floor(attackerForce * this.rng.nextFloat(0.3, 0.6));
      defenderLosses = Math.floor(defenderForce * this.rng.nextFloat(0.1, 0.3));
    }

    // Apply casualties
    attacker.militaryPower = Math.max(100, attacker.militaryPower - attackerLosses);
    defender.militaryPower = Math.max(100, defender.militaryPower - defenderLosses);

    return {
      id: generateUUID(),
      location: locationId,
      year: world.currentYear,
      attackerForce: Math.floor(attackerForce),
      defenderForce: Math.floor(defenderForce),
      attackerLosses,
      defenderLosses,
      victor
    };
  }

  /**
   * Update war exhaustion and scores
   */
  private updateWarScores(world: WorldState): void {
    for (const war of world.activeWars.values()) {
      if (war.endYear) continue;

      // War exhaustion over time
      const duration = world.currentYear - war.startYear;
      if (duration > 10) {
        war.warScore -= 2; // Favor peace
      }
    }
  }

  /**
   * Check if wars should end
   */
  private checkWarEndings(world: WorldState): void {
    for (const war of world.activeWars.values()) {
      if (war.endYear) continue;

      const attacker = world.civilizations.get(war.attackers[0]);
      const defender = world.civilizations.get(war.defenders[0]);

      if (!attacker || !defender) continue;

      let shouldEnd = false;
      let victorId: string | undefined;

      // Decisive victory
      if (Math.abs(war.warScore) > 50) {
        shouldEnd = true;
        victorId = war.warScore > 0 ? attacker.id : defender.id;
      }

      // Total conquest
      if (defender.regions.length === 0) {
        shouldEnd = true;
        victorId = attacker.id;
      }

      if (attacker.regions.length === 0) {
        shouldEnd = true;
        victorId = defender.id;
      }

      // War exhaustion
      const duration = world.currentYear - war.startYear;
      if (duration > 20 && this.rng.nextBool(0.3)) {
        shouldEnd = true;
      }

      if (shouldEnd) {
        this.endWar(world, war, attacker, defender, victorId);
      }
    }
  }

  private endWar(
    world: WorldState,
    war: War,
    attacker: Civilization,
    defender: Civilization,
    victorId?: string
  ): void {
    war.endYear = world.currentYear;

    // Update relations
    const attackerRelation = attacker.diplomaticRelations.get(defender.id);
    const defenderRelation = defender.diplomaticRelations.get(attacker.id);

    if (attackerRelation) {
      attackerRelation.relationshipType = RelationshipType.HOSTILE;
    }

    if (defenderRelation) {
      defenderRelation.relationshipType = RelationshipType.HOSTILE;
    }

    // Record event
    const victor = victorId ? world.civilizations.get(victorId) : null;
    const event: HistoricalEvent = {
      id: generateUUID(),
      year: world.currentYear,
      type: EventType.WAR_ENDED,
      title: `${war.name} Ends`,
      description: victor
        ? `${victor.name} has emerged victorious in the ${war.name}.`
        : `The ${war.name} ends in a stalemate.`,
      participants: [attacker.id, defender.id],
      significance: 7
    };
    world.history.push(event);
  }

  private sharesorder(civ1: Civilization, civ2: Civilization, world: WorldState): boolean {
    for (const regionId of civ1.regions) {
      const region = world.regions.get(regionId);
      if (!region) continue;

      for (const adjId of region.adjacentRegions) {
        const adjRegion = world.regions.get(adjId);
        if (adjRegion?.ownerId === civ2.id) {
          return true;
        }
      }
    }
    return false;
  }
}
