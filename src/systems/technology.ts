/**
 * Technology system - handles research and technological advancement
 */

import {
  WorldState,
  Civilization,
  Technology,
  TechEra,
  EffectType,
  ResourceType,
  HistoricalEvent,
  EventType
} from '../types/core.js';
import { RandomGenerator, generateUUID } from '../utils/random.js';

export class TechnologySystem {
  private rng: RandomGenerator;
  private techTree: Map<string, Technology>;

  constructor(seed?: number) {
    this.rng = new RandomGenerator(seed);
    this.techTree = new Map();
    this.initializeTechTree();
  }

  update(world: WorldState): void {
    world.technologies = this.techTree;
    this.researchTechnologies(world);
  }

  private initializeTechTree(): void {
    const technologies: Technology[] = [
      // Ancient Era
      {
        id: 'agriculture',
        name: 'Agriculture',
        description: 'The cultivation of crops increases food production.',
        era: TechEra.ANCIENT,
        cost: 50,
        prerequisites: [],
        unlocks: ['Farms', 'Irrigation'],
        effects: [{ type: EffectType.POPULATION_GROWTH, value: 20 }]
      },
      {
        id: 'bronze-working',
        name: 'Bronze Working',
        description: 'Knowledge of metalworking improves tools and weapons.',
        era: TechEra.ANCIENT,
        cost: 60,
        prerequisites: [],
        unlocks: ['Warriors', 'Bronze Weapons'],
        effects: [{ type: EffectType.MILITARY_STRENGTH, value: 15 }]
      },
      {
        id: 'writing',
        name: 'Writing',
        description: 'Written language accelerates knowledge transmission.',
        era: TechEra.ANCIENT,
        cost: 70,
        prerequisites: [],
        unlocks: ['Libraries', 'Bureaucracy'],
        effects: [{ type: EffectType.RESEARCH_SPEED, value: 25 }]
      },

      // Classical Era
      {
        id: 'iron-working',
        name: 'Iron Working',
        description: 'Iron tools and weapons surpass bronze.',
        era: TechEra.CLASSICAL,
        cost: 120,
        prerequisites: ['bronze-working'],
        unlocks: ['Legions', 'Iron Weapons'],
        effects: [{ type: EffectType.MILITARY_STRENGTH, value: 30 }]
      },
      {
        id: 'philosophy',
        name: 'Philosophy',
        description: 'Systematic thinking advances all fields of knowledge.',
        era: TechEra.CLASSICAL,
        cost: 150,
        prerequisites: ['writing'],
        unlocks: ['Universities', 'Great Thinkers'],
        effects: [{ type: EffectType.RESEARCH_SPEED, value: 40 }]
      },
      {
        id: 'mathematics',
        name: 'Mathematics',
        description: 'Mathematical principles enable advanced construction.',
        era: TechEra.CLASSICAL,
        cost: 130,
        prerequisites: ['writing'],
        unlocks: ['Aqueducts', 'Advanced Architecture'],
        effects: [{ type: EffectType.BUILDING_SPEED, value: 30 }]
      },

      // Medieval Era
      {
        id: 'feudalism',
        name: 'Feudalism',
        description: 'Structured society with lords and vassals.',
        era: TechEra.MEDIEVAL,
        cost: 200,
        prerequisites: ['iron-working'],
        unlocks: ['Knights', 'Castles'],
        effects: [
          { type: EffectType.MILITARY_STRENGTH, value: 25 },
          { type: EffectType.RESOURCE_PRODUCTION, value: 15 }
        ]
      },
      {
        id: 'education',
        name: 'Education',
        description: 'Formal education systems spread knowledge.',
        era: TechEra.MEDIEVAL,
        cost: 220,
        prerequisites: ['philosophy'],
        unlocks: ['Schools', 'Scholars'],
        effects: [{ type: EffectType.RESEARCH_SPEED, value: 50 }]
      },

      // Renaissance Era
      {
        id: 'gunpowder',
        name: 'Gunpowder',
        description: 'Explosive powder revolutionizes warfare.',
        era: TechEra.RENAISSANCE,
        cost: 350,
        prerequisites: ['feudalism'],
        unlocks: ['Muskets', 'Cannons'],
        effects: [{ type: EffectType.MILITARY_STRENGTH, value: 50 }]
      },
      {
        id: 'printing-press',
        name: 'Printing Press',
        description: 'Mass production of books spreads knowledge.',
        era: TechEra.RENAISSANCE,
        cost: 300,
        prerequisites: ['education'],
        unlocks: ['Mass Literacy', 'Newspapers'],
        effects: [{ type: EffectType.RESEARCH_SPEED, value: 70 }]
      },

      // Industrial Era
      {
        id: 'steam-power',
        name: 'Steam Power',
        description: 'Steam engines power factories and transportation.',
        era: TechEra.INDUSTRIAL,
        cost: 500,
        prerequisites: ['printing-press'],
        unlocks: ['Factories', 'Railroads'],
        effects: [
          { type: EffectType.RESOURCE_PRODUCTION, value: 100 },
          { type: EffectType.TRADE_EFFICIENCY, value: 50 }
        ]
      },
      {
        id: 'rifling',
        name: 'Rifling',
        description: 'Grooved barrels increase firearm accuracy.',
        era: TechEra.INDUSTRIAL,
        cost: 450,
        prerequisites: ['gunpowder'],
        unlocks: ['Rifles', 'Professional Army'],
        effects: [{ type: EffectType.MILITARY_STRENGTH, value: 60 }]
      },

      // Modern Era
      {
        id: 'electricity',
        name: 'Electricity',
        description: 'Harnessing electrical power transforms society.',
        era: TechEra.MODERN,
        cost: 800,
        prerequisites: ['steam-power'],
        unlocks: ['Electric Grid', 'Radio'],
        effects: [{ type: EffectType.RESOURCE_PRODUCTION, value: 150 }]
      },
      {
        id: 'combustion',
        name: 'Combustion Engine',
        description: 'Internal combustion enables automobiles and aircraft.',
        era: TechEra.MODERN,
        cost: 850,
        prerequisites: ['steam-power'],
        unlocks: ['Tanks', 'Aircraft'],
        effects: [{ type: EffectType.MILITARY_STRENGTH, value: 100 }]
      },

      // Atomic Era
      {
        id: 'nuclear-fission',
        name: 'Nuclear Fission',
        description: 'Splitting atoms releases enormous energy.',
        era: TechEra.ATOMIC,
        cost: 1200,
        prerequisites: ['electricity'],
        unlocks: ['Nuclear Power', 'Atomic Bombs'],
        effects: [
          { type: EffectType.RESOURCE_PRODUCTION, value: 200 },
          { type: EffectType.MILITARY_STRENGTH, value: 500 }
        ]
      }
    ];

    for (const tech of technologies) {
      this.techTree.set(tech.id, tech);
    }
  }

  private researchTechnologies(world: WorldState): void {
    for (const civ of world.civilizations.values()) {
      // Calculate research points
      let researchPoints = 0;

      // Base research from population (knowledge workers)
      researchPoints += civ.population * 0.0001;

      // Innovativeness bonus
      researchPoints += civ.culture.innovativeness * 0.5;

      // Knowledge resource bonus
      const knowledge = civ.treasury.get(ResourceType.KNOWLEDGE) ?? 0;
      researchPoints += knowledge * 0.1;

      // Technology bonuses
      for (const techId of civ.technologies) {
        const tech = this.techTree.get(techId);
        if (tech) {
          for (const effect of tech.effects) {
            if (effect.type === EffectType.RESEARCH_SPEED) {
              researchPoints *= (1 + effect.value / 100);
            }
          }
        }
      }

      // Attempt to research new technology
      if (researchPoints > 10) {
        const availableTechs = this.getAvailableTechnologies(civ);

        if (availableTechs.length > 0) {
          // Pick a random available tech weighted by cost (cheaper = more likely)
          const weights = availableTechs.map(t => 1000 / t.cost);
          const totalWeight = weights.reduce((a, b) => a + b, 0);
          const rand = this.rng.next() * totalWeight;

          let cumulative = 0;
          for (let i = 0; i < availableTechs.length; i++) {
            cumulative += weights[i];
            if (rand <= cumulative) {
              const tech = availableTechs[i];
              if (researchPoints > tech.cost * 0.1) {
                // Discover technology
                civ.technologies.push(tech.id);

                // Record event
                const event: HistoricalEvent = {
                  id: generateUUID(),
                  year: world.currentYear,
                  type: EventType.TECHNOLOGY_DISCOVERED,
                  title: `${tech.name} Discovered`,
                  description: `${civ.name} has discovered ${tech.name}! ${tech.description}`,
                  participants: [civ.id],
                  significance: this.getTechSignificance(tech.era)
                };
                world.history.push(event);

                // Apply effects
                this.applyTechEffects(civ, tech, world);
              }
              break;
            }
          }
        }
      }
    }
  }

  private getAvailableTechnologies(civ: Civilization): Technology[] {
    const available: Technology[] = [];

    for (const tech of this.techTree.values()) {
      // Already researched
      if (civ.technologies.includes(tech.id)) continue;

      // Check prerequisites
      const hasPrereqs = tech.prerequisites.every(prereq =>
        civ.technologies.includes(prereq)
      );

      if (hasPrereqs) {
        available.push(tech);
      }
    }

    return available;
  }

  private applyTechEffects(civ: Civilization, tech: Technology, world: WorldState): void {
    for (const effect of tech.effects) {
      switch (effect.type) {
        case EffectType.MILITARY_STRENGTH:
          civ.militaryPower += effect.value;
          break;

        case EffectType.POPULATION_GROWTH:
          // Applied passively through demographics system
          break;

        case EffectType.RESOURCE_PRODUCTION:
          // Increase development in all regions
          for (const regionId of civ.regions) {
            const region = world.regions.get(regionId);
            if (region) {
              region.development = Math.min(100, region.development + effect.value / 10);
            }
          }
          break;

        case EffectType.TRADE_EFFICIENCY:
          // Bonus to trade routes
          break;
      }
    }
  }

  private getTechSignificance(era: TechEra): number {
    const significance: Record<TechEra, number> = {
      [TechEra.ANCIENT]: 5,
      [TechEra.CLASSICAL]: 6,
      [TechEra.MEDIEVAL]: 7,
      [TechEra.RENAISSANCE]: 7,
      [TechEra.INDUSTRIAL]: 8,
      [TechEra.MODERN]: 9,
      [TechEra.ATOMIC]: 10,
      [TechEra.INFORMATION]: 10,
      [TechEra.FUTURE]: 10
    };
    return significance[era] ?? 5;
  }
}
