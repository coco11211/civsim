/**
 * Diplomacy system - handles relations, treaties, and diplomatic actions
 */

import {
  WorldState,
  Civilization,
  DiplomaticRelation,
  RelationshipType,
  Treaty,
  TreatyType,
  HistoricalEvent,
  EventType
} from '../types/core.js';
import { RandomGenerator, generateUUID } from '../utils/random.js';

export class DiplomacySystem {
  private rng: RandomGenerator;

  constructor(seed?: number) {
    this.rng = new RandomGenerator(seed);
  }

  update(world: WorldState): void {
    this.initializeRelations(world);
    this.updateOpinions(world);
    this.considerTreaties(world);
    this.updateRelationshipTypes(world);
    this.expireTreaties(world);
  }

  /**
   * Initialize diplomatic relations for new civilizations
   */
  private initializeRelations(world: WorldState): void {
    const civs = Array.from(world.civilizations.values());

    for (let i = 0; i < civs.length; i++) {
      for (let j = i + 1; j < civs.length; j++) {
        const civ1 = civs[i];
        const civ2 = civs[j];

        if (!civ1.diplomaticRelations.has(civ2.id)) {
          const relation: DiplomaticRelation = {
            civilizationId: civ2.id,
            opinion: this.rng.nextInt(-20, 20),
            relationshipType: RelationshipType.NEUTRAL,
            treaties: [],
            wars: [],
            tradeAgreements: []
          };
          civ1.diplomaticRelations.set(civ2.id, relation);
        }

        if (!civ2.diplomaticRelations.has(civ1.id)) {
          const relation: DiplomaticRelation = {
            civilizationId: civ1.id,
            opinion: this.rng.nextInt(-20, 20),
            relationshipType: RelationshipType.NEUTRAL,
            treaties: [],
            wars: [],
            tradeAgreements: []
          };
          civ2.diplomaticRelations.set(civ1.id, relation);
        }
      }
    }
  }

  /**
   * Update opinions between civilizations
   */
  private updateOpinions(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      for (const relation of civ.diplomaticRelations.values()) {
        const other = world.civilizations.get(relation.civilizationId);
        if (!other) continue;

        let opinionChange = 0;

        // Border friction
        if (this.sharesBorder(civ, other, world)) {
          opinionChange -= this.rng.nextInt(0, 2);
        }

        // Cultural similarity
        const culturalSimilarity = this.calculateCulturalSimilarity(civ, other);
        opinionChange += culturalSimilarity * 0.1;

        // Government similarity
        if (civ.government === other.government) {
          opinionChange += 1;
        }

        // Power imbalance creates fear/contempt
        const powerRatio = civ.militaryPower / Math.max(1, other.militaryPower);
        if (powerRatio > 2) {
          opinionChange -= 1; // Strong dislikes weak
        } else if (powerRatio < 0.5) {
          opinionChange -= 2; // Weak fears strong
        }

        // Treaties improve relations
        if (relation.treaties.length > 0) {
          opinionChange += 2;
        }

        // Random events
        if (this.rng.nextBool(0.05)) {
          opinionChange += this.rng.nextInt(-10, 10);
        }

        // Apply change
        relation.opinion = Math.max(-100, Math.min(100, relation.opinion + opinionChange));
      }
    }
  }

  /**
   * Civilizations consider signing treaties
   */
  private considerTreaties(world: WorldState): void {
    const civs = Array.from(world.civilizations.values());

    for (const civ of civs) {
      for (const [otherId, relation] of civ.diplomaticRelations) {
        if (relation.relationshipType === RelationshipType.AT_WAR) continue;

        const other = world.civilizations.get(otherId);
        if (!other) continue;

        // High opinion - consider alliance
        if (relation.opinion > 60 && !this.hasTreatyType(relation, TreatyType.ALLIANCE)) {
          if (this.rng.nextBool(0.1)) {
            this.signTreaty(world, civ, other, TreatyType.ALLIANCE);
          }
        }

        // Medium opinion - consider non-aggression pact
        if (relation.opinion > 30 && !this.hasTreatyType(relation, TreatyType.NON_AGGRESSION)) {
          if (this.rng.nextBool(0.05)) {
            this.signTreaty(world, civ, other, TreatyType.NON_AGGRESSION);
          }
        }

        // Border regions - consider trade agreement
        if (this.sharesBorder(civ, other, world) && relation.opinion > 0) {
          if (this.rng.nextBool(0.08)) {
            this.signTreaty(world, civ, other, TreatyType.TRADE);
          }
        }
      }
    }
  }

  private signTreaty(
    world: WorldState,
    civ1: Civilization,
    civ2: Civilization,
    type: TreatyType
  ): void {
    const treaty: Treaty = {
      id: generateUUID(),
      type,
      signatories: [civ1.id, civ2.id],
      signedYear: world.currentYear,
      expiryYear: type === TreatyType.PEACE ? world.currentYear + 10 : undefined,
      terms: this.generateTreatyTerms(type)
    };

    const relation1 = civ1.diplomaticRelations.get(civ2.id);
    const relation2 = civ2.diplomaticRelations.get(civ1.id);

    if (relation1) {
      relation1.treaties.push(treaty);
      relation1.opinion += 10;
    }

    if (relation2) {
      relation2.treaties.push(treaty);
      relation2.opinion += 10;
    }

    // Record event
    const event: HistoricalEvent = {
      id: generateUUID(),
      year: world.currentYear,
      type: EventType.TREATY_SIGNED,
      title: `${type} Treaty Signed`,
      description: `${civ1.name} and ${civ2.name} have signed a ${type} treaty.`,
      participants: [civ1.id, civ2.id],
      significance: type === TreatyType.ALLIANCE ? 7 : 5
    };
    world.history.push(event);
  }

  private generateTreatyTerms(type: TreatyType): string[] {
    const terms: Record<TreatyType, string[]> = {
      [TreatyType.PEACE]: ['Cease all hostilities', 'Return prisoners'],
      [TreatyType.ALLIANCE]: ['Mutual defense pact', 'Share intelligence', 'Coordinate foreign policy'],
      [TreatyType.NON_AGGRESSION]: ['No hostile actions for 20 years'],
      [TreatyType.TRADE]: ['Free passage of merchants', 'Reduced tariffs'],
      [TreatyType.MUTUAL_DEFENSE]: ['Defend if attacked by third party'],
      [TreatyType.VASSALAGE]: ['Provide military support', 'Pay tribute']
    };
    return terms[type] || [];
  }

  /**
   * Update relationship types based on opinions and treaties
   */
  private updateRelationshipTypes(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      for (const relation of civ.diplomaticRelations.values()) {
        if (relation.wars.some(w => !w.endYear)) {
          relation.relationshipType = RelationshipType.AT_WAR;
        } else if (this.hasTreatyType(relation, TreatyType.ALLIANCE)) {
          relation.relationshipType = RelationshipType.ALLIED;
        } else if (relation.opinion > 50) {
          relation.relationshipType = RelationshipType.FRIENDLY;
        } else if (relation.opinion < -50) {
          relation.relationshipType = RelationshipType.HOSTILE;
        } else {
          relation.relationshipType = RelationshipType.NEUTRAL;
        }
      }
    }
  }

  /**
   * Expire old treaties
   */
  private expireTreaties(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      for (const relation of civ.diplomaticRelations.values()) {
        relation.treaties = relation.treaties.filter(treaty => {
          if (treaty.expiryYear && world.currentYear >= treaty.expiryYear) {
            return false;
          }
          return true;
        });
      }
    }
  }

  private hasTreatyType(relation: DiplomaticRelation, type: TreatyType): boolean {
    return relation.treaties.some(t => t.type === type);
  }

  private sharesBorder(civ1: Civilization, civ2: Civilization, world: WorldState): boolean {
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

  private calculateCulturalSimilarity(civ1: Civilization, civ2: Civilization): number {
    const traits1 = new Set(civ1.culture.traits);
    const traits2 = new Set(civ2.culture.traits);

    let shared = 0;
    for (const trait of traits1) {
      if (traits2.has(trait)) shared++;
    }

    return (shared / Math.max(traits1.size, traits2.size, 1)) * 100;
  }
}
