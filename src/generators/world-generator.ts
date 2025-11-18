/**
 * World generation - creates regions, terrain, and initial civilizations
 */

import { RandomGenerator, generateUUID } from '../utils/random.js';
import {
  WorldState,
  Region,
  Civilization,
  TerrainType,
  ClimateType,
  ResourceType,
  Resource,
  GovernmentType,
  Culture,
  CulturalTrait,
  Position
} from '../types/core.js';

export interface WorldGenerationConfig {
  seed?: number;
  worldWidth: number;
  worldHeight: number;
  numCivilizations: number;
  regionSize: number;
}

export class WorldGenerator {
  private rng: RandomGenerator;
  private config: WorldGenerationConfig;

  constructor(config: WorldGenerationConfig) {
    this.config = config;
    this.rng = new RandomGenerator(config.seed);
  }

  generate(): WorldState {
    console.log('🌍 Generating world...');

    const regions = this.generateRegions();
    const civilizations = this.generateCivilizations(regions);

    console.log(`✓ Generated ${regions.size} regions`);
    console.log(`✓ Generated ${civilizations.size} civilizations`);

    return {
      currentYear: 0,
      regions,
      civilizations,
      technologies: new Map(),
      tradeRoutes: new Map(),
      activeWars: new Map(),
      history: [],
      disasters: []
    };
  }

  private generateRegions(): Map<string, Region> {
    const regions = new Map<string, Region>();
    const gridWidth = Math.floor(this.config.worldWidth / this.config.regionSize);
    const gridHeight = Math.floor(this.config.worldHeight / this.config.regionSize);

    // Generate regions in a grid
    for (let y = 0; y < gridHeight; y++) {
      for (let x = 0; x < gridWidth; x++) {
        const region = this.generateRegion(x, y, gridWidth, gridHeight);
        regions.set(region.id, region);
      }
    }

    // Link adjacent regions
    this.linkAdjacentRegions(regions, gridWidth, gridHeight);

    return regions;
  }

  private generateRegion(x: number, y: number, gridWidth: number, gridHeight: number): Region {
    const terrain = this.generateTerrain(x, y, gridWidth, gridHeight);
    const climate = this.generateClimate(y, gridHeight);
    const resources = this.generateResources(terrain, climate);

    return {
      id: generateUUID(),
      name: this.generateRegionName(),
      position: { x, y },
      terrain,
      climate,
      resources,
      population: 0,
      adjacentRegions: [],
      development: 0,
      fertility: this.calculateFertility(terrain, climate),
      defensibility: this.calculateDefensibility(terrain)
    };
  }

  private generateTerrain(x: number, y: number, width: number, height: number): TerrainType {
    // Generate terrain based on position
    // Use perlin-like noise (simplified)
    const centerX = width / 2;
    const centerY = height / 2;
    const distanceFromCenter = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
    const maxDistance = Math.sqrt(Math.pow(centerX, 2) + Math.pow(centerY, 2));
    const normalizedDistance = distanceFromCenter / maxDistance;

    const random = this.rng.next();

    // Ocean on edges
    if (normalizedDistance > 0.8) {
      return TerrainType.OCEAN;
    }

    // Mountains in center-ish areas
    if (random < 0.1) {
      return TerrainType.MOUNTAIN;
    }

    // Biome distribution
    if (random < 0.3) return TerrainType.GRASSLAND;
    if (random < 0.5) return TerrainType.FOREST;
    if (random < 0.6) return TerrainType.HILLS;
    if (random < 0.7) return TerrainType.DESERT;
    if (random < 0.8) return TerrainType.TUNDRA;
    if (random < 0.9) return TerrainType.SWAMP;

    return TerrainType.GRASSLAND;
  }

  private generateClimate(y: number, gridHeight: number): ClimateType {
    const latitude = Math.abs(y - gridHeight / 2) / (gridHeight / 2);

    if (latitude < 0.2) return ClimateType.TROPICAL;
    if (latitude < 0.5) return ClimateType.TEMPERATE;
    if (latitude < 0.7) return ClimateType.CONTINENTAL;
    if (latitude < 0.85) return ClimateType.ARID;
    return ClimateType.ARCTIC;
  }

  private generateResources(terrain: TerrainType, _climate: ClimateType): Resource[] {
    const resources: Resource[] = [];

    // Food production based on terrain and climate
    if (terrain === TerrainType.GRASSLAND || terrain === TerrainType.FOREST) {
      resources.push({
        type: ResourceType.FOOD,
        amount: this.rng.nextInt(50, 150),
        replenishRate: 10
      });
    }

    // Wood in forests
    if (terrain === TerrainType.FOREST) {
      resources.push({
        type: ResourceType.WOOD,
        amount: this.rng.nextInt(100, 300),
        replenishRate: 5
      });
    }

    // Stone and iron in mountains/hills
    if (terrain === TerrainType.MOUNTAIN || terrain === TerrainType.HILLS) {
      resources.push({
        type: ResourceType.STONE,
        amount: this.rng.nextInt(200, 500)
      });

      if (this.rng.nextBool(0.4)) {
        resources.push({
          type: ResourceType.IRON,
          amount: this.rng.nextInt(50, 200)
        });
      }
    }

    // Rare resources
    if (this.rng.nextBool(0.1)) {
      resources.push({
        type: ResourceType.GOLD,
        amount: this.rng.nextInt(20, 100)
      });
    }

    if (this.rng.nextBool(0.05)) {
      resources.push({
        type: ResourceType.LUXURY,
        amount: this.rng.nextInt(10, 50)
      });
    }

    return resources;
  }

  private calculateFertility(terrain: TerrainType, climate: ClimateType): number {
    let fertility = 50;

    switch (terrain) {
      case TerrainType.GRASSLAND: fertility += 30; break;
      case TerrainType.FOREST: fertility += 20; break;
      case TerrainType.DESERT: fertility -= 30; break;
      case TerrainType.MOUNTAIN: fertility -= 20; break;
      case TerrainType.TUNDRA: fertility -= 25; break;
      case TerrainType.OCEAN: fertility = 0; break;
    }

    switch (climate) {
      case ClimateType.TEMPERATE: fertility += 20; break;
      case ClimateType.TROPICAL: fertility += 10; break;
      case ClimateType.ARCTIC: fertility -= 30; break;
      case ClimateType.ARID: fertility -= 20; break;
    }

    return Math.max(0, Math.min(100, fertility));
  }

  private calculateDefensibility(terrain: TerrainType): number {
    switch (terrain) {
      case TerrainType.MOUNTAIN: return 90;
      case TerrainType.HILLS: return 70;
      case TerrainType.FOREST: return 60;
      case TerrainType.SWAMP: return 55;
      case TerrainType.GRASSLAND: return 30;
      case TerrainType.DESERT: return 40;
      case TerrainType.TUNDRA: return 45;
      case TerrainType.OCEAN: return 0;
      default: return 50;
    }
  }

  private linkAdjacentRegions(regions: Map<string, Region>, gridWidth: number, gridHeight: number): void {
    const grid: (Region | null)[][] = Array(gridHeight).fill(null).map(() => Array(gridWidth).fill(null));

    // Build grid for easy lookup
    for (const region of regions.values()) {
      grid[region.position.y][region.position.x] = region;
    }

    // Link adjacent regions
    for (const region of regions.values()) {
      const { x, y } = region.position;
      const neighbors: Position[] = [
        { x: x - 1, y },
        { x: x + 1, y },
        { x, y: y - 1 },
        { x, y: y + 1 },
        { x: x - 1, y: y - 1 },
        { x: x + 1, y: y - 1 },
        { x: x - 1, y: y + 1 },
        { x: x + 1, y: y + 1 }
      ];

      for (const neighbor of neighbors) {
        if (neighbor.x >= 0 && neighbor.x < gridWidth && neighbor.y >= 0 && neighbor.y < gridHeight) {
          const neighborRegion = grid[neighbor.y][neighbor.x];
          if (neighborRegion && neighborRegion.terrain !== TerrainType.OCEAN) {
            region.adjacentRegions.push(neighborRegion.id);
          }
        }
      }
    }
  }

  private generateCivilizations(regions: Map<string, Region>): Map<string, Civilization> {
    const civilizations = new Map<string, Civilization>();
    const habitableRegions = Array.from(regions.values()).filter(
      r => r.terrain !== TerrainType.OCEAN && r.fertility > 30
    );

    // Pick starting locations spaced apart
    const startingRegions = this.pickStartingLocations(habitableRegions, this.config.numCivilizations);

    for (let i = 0; i < this.config.numCivilizations; i++) {
      const startRegion = startingRegions[i];
      const civ = this.generateCivilization(startRegion);

      // Assign starting region
      startRegion.ownerId = civ.id;
      startRegion.population = this.rng.nextInt(5000, 15000);
      civ.population = startRegion.population;
      civ.regions.push(startRegion.id);
      civ.capital = startRegion.id;

      civilizations.set(civ.id, civ);
    }

    return civilizations;
  }

  private pickStartingLocations(regions: Region[], count: number): Region[] {
    const selected: Region[] = [];
    const available = [...regions];

    for (let i = 0; i < count && available.length > 0; i++) {
      // Pick a random region
      const index = this.rng.nextInt(0, available.length - 1);
      const region = available[index];
      selected.push(region);

      // Remove nearby regions to space out civilizations
      available.splice(index, 1);
      for (let j = available.length - 1; j >= 0; j--) {
        const dist = Math.sqrt(
          Math.pow(region.position.x - available[j].position.x, 2) +
          Math.pow(region.position.y - available[j].position.y, 2)
        );
        if (dist < 5) {
          available.splice(j, 1);
        }
      }
    }

    return selected;
  }

  private generateCivilization(_startRegion: Region): Civilization {
    const culture = this.generateCulture();
    const treasury = new Map<ResourceType, number>();

    // Starting resources
    treasury.set(ResourceType.FOOD, 1000);
    treasury.set(ResourceType.WOOD, 500);
    treasury.set(ResourceType.STONE, 300);

    return {
      id: generateUUID(),
      name: this.generateCivName(),
      foundedYear: 0,
      color: this.generateColor(),
      government: this.rng.pick([GovernmentType.TRIBAL, GovernmentType.MONARCHY]),
      regions: [],
      population: 0,
      treasury,
      technologies: [],
      culture,
      stability: this.rng.nextInt(60, 90),
      militaryPower: this.rng.nextInt(100, 500),
      diplomaticRelations: new Map(),
      policies: []
    };
  }

  private generateCulture(): Culture {
    const traits = this.rng.pickN(Object.values(CulturalTrait), this.rng.nextInt(2, 4));

    return {
      id: generateUUID(),
      name: this.generateCultureName(),
      traits,
      language: this.generateLanguageName(),
      traditions: [],
      innovativeness: this.rng.nextInt(30, 80),
      militarism: this.rng.nextInt(20, 80),
      expansionism: this.rng.nextInt(30, 90)
    };
  }

  private generateRegionName(): string {
    const prefixes = ['North', 'South', 'East', 'West', 'Upper', 'Lower', 'Great', 'New'];
    const roots = ['land', 'vale', 'shore', 'march', 'field', 'wood', 'mont', 'holm', 'burg', 'ford'];

    if (this.rng.nextBool(0.3)) {
      return `${this.rng.pick(prefixes)}${this.rng.pick(roots)}`;
    }
    return `${this.rng.pick(roots).charAt(0).toUpperCase()}${this.rng.pick(roots)}`;
  }

  private generateCivName(): string {
    const prefixes = ['Empire of', 'Kingdom of', 'Republic of', 'Confederation of', 'United', 'Grand'];
    const names = ['Aldoria', 'Bythia', 'Caldera', 'Drakmar', 'Elysion', 'Freyholt', 'Gordania',
                   'Halveria', 'Ironholm', 'Jorvik', 'Keldara', 'Lunaria', 'Mythras', 'Nordheim',
                   'Ostmark', 'Pyrrhia', 'Quelmar', 'Ravenna', 'Sylvaria', 'Thalor', 'Urgoth',
                   'Valoria', 'Westmarch', 'Xandria', 'Yrvain', 'Zenith'];

    return `${this.rng.pick(prefixes)} ${this.rng.pick(names)}`;
  }

  private generateCultureName(): string {
    const suffixes = ['ian', 'ese', 'ish', 'ic', 'an'];
    const roots = ['Alban', 'Breton', 'Celt', 'Dane', 'Erse', 'Frank', 'Gael', 'Hellen', 'Ibor',
                   'Latin', 'Nord', 'Saxon', 'Slav', 'Teuton'];

    return `${this.rng.pick(roots)}${this.rng.pick(suffixes)}`;
  }

  private generateLanguageName(): string {
    return this.generateCultureName() + ' tongue';
  }

  private generateColor(): string {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F',
                    '#BB8FCE', '#85C1E2', '#F8B500', '#6C5CE7', '#00B894', '#FDCB6E'];
    return this.rng.pick(colors);
  }
}
