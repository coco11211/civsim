/**
 * Core type definitions for CivSim world simulation
 */

export type UUID = string;

export interface Position {
  x: number;
  y: number;
}

export interface Resource {
  type: ResourceType;
  amount: number;
  replenishRate?: number;
}

export enum ResourceType {
  FOOD = 'food',
  WOOD = 'wood',
  STONE = 'stone',
  IRON = 'iron',
  GOLD = 'gold',
  COAL = 'coal',
  OIL = 'oil',
  URANIUM = 'uranium',
  LUXURY = 'luxury',
  KNOWLEDGE = 'knowledge'
}

export enum TerrainType {
  OCEAN = 'ocean',
  GRASSLAND = 'grassland',
  FOREST = 'forest',
  DESERT = 'desert',
  MOUNTAIN = 'mountain',
  TUNDRA = 'tundra',
  SWAMP = 'swamp',
  HILLS = 'hills'
}

export enum ClimateType {
  TROPICAL = 'tropical',
  TEMPERATE = 'temperate',
  ARID = 'arid',
  ARCTIC = 'arctic',
  CONTINENTAL = 'continental'
}

export interface Region {
  id: UUID;
  name: string;
  position: Position;
  terrain: TerrainType;
  climate: ClimateType;
  resources: Resource[];
  population: number;
  ownerId?: UUID; // Civilization that owns this region
  adjacentRegions: UUID[];
  development: number; // 0-100 scale
  fertility: number; // Affects population growth
  defensibility: number; // Affects military defense
}

export enum GovernmentType {
  TRIBAL = 'tribal',
  MONARCHY = 'monarchy',
  DEMOCRACY = 'democracy',
  REPUBLIC = 'republic',
  DICTATORSHIP = 'dictatorship',
  THEOCRACY = 'theocracy',
  OLIGARCHY = 'oligarchy'
}

export interface Civilization {
  id: UUID;
  name: string;
  foundedYear: number;
  color: string;
  government: GovernmentType;
  regions: UUID[];
  capital?: UUID;
  population: number;
  treasury: Map<ResourceType, number>;
  technologies: UUID[];
  culture: Culture;
  stability: number; // 0-100
  militaryPower: number;
  diplomaticRelations: Map<UUID, DiplomaticRelation>;
  policies: Policy[];
}

export interface Culture {
  id: UUID;
  name: string;
  traits: CulturalTrait[];
  language: string;
  traditions: string[];
  innovativeness: number; // Affects tech research
  militarism: number; // Affects war tendency
  expansionism: number; // Affects colonization
}

export enum CulturalTrait {
  PEACEFUL = 'peaceful',
  WARLIKE = 'warlike',
  MERCANTILE = 'mercantile',
  SCIENTIFIC = 'scientific',
  RELIGIOUS = 'religious',
  ISOLATIONIST = 'isolationist',
  DIPLOMATIC = 'diplomatic',
  INDUSTRIOUS = 'industrious'
}

export interface DiplomaticRelation {
  civilizationId: UUID;
  opinion: number; // -100 to 100
  relationshipType: RelationshipType;
  treaties: Treaty[];
  wars: War[];
  tradeAgreements: TradeAgreement[];
}

export enum RelationshipType {
  NEUTRAL = 'neutral',
  FRIENDLY = 'friendly',
  ALLIED = 'allied',
  HOSTILE = 'hostile',
  AT_WAR = 'at_war',
  VASSAL = 'vassal',
  OVERLORD = 'overlord'
}

export interface Treaty {
  id: UUID;
  type: TreatyType;
  signatories: UUID[];
  signedYear: number;
  expiryYear?: number;
  terms: string[];
}

export enum TreatyType {
  PEACE = 'peace',
  ALLIANCE = 'alliance',
  NON_AGGRESSION = 'non_aggression',
  TRADE = 'trade',
  MUTUAL_DEFENSE = 'mutual_defense',
  VASSALAGE = 'vassalage'
}

export interface War {
  id: UUID;
  name: string;
  startYear: number;
  endYear?: number;
  attackers: UUID[];
  defenders: UUID[];
  battles: Battle[];
  warGoal: WarGoal;
  warScore: number;
}

export enum WarGoal {
  CONQUEST = 'conquest',
  LIBERATION = 'liberation',
  SUBJUGATION = 'subjugation',
  HUMILIATION = 'humiliation',
  RESOURCES = 'resources'
}

export interface Battle {
  id: UUID;
  location: UUID;
  year: number;
  attackerForce: number;
  defenderForce: number;
  attackerLosses: number;
  defenderLosses: number;
  victor?: UUID;
}

export interface TradeAgreement {
  id: UUID;
  parties: UUID[];
  resources: Map<ResourceType, number>;
  value: number;
  establishedYear: number;
}

export interface TradeRoute {
  id: UUID;
  from: UUID;
  to: UUID;
  resource: ResourceType;
  volume: number;
  value: number;
  active: boolean;
}

export interface Technology {
  id: UUID;
  name: string;
  description: string;
  era: TechEra;
  cost: number;
  prerequisites: UUID[];
  unlocks: string[];
  effects: TechEffect[];
}

export enum TechEra {
  ANCIENT = 'ancient',
  CLASSICAL = 'classical',
  MEDIEVAL = 'medieval',
  RENAISSANCE = 'renaissance',
  INDUSTRIAL = 'industrial',
  MODERN = 'modern',
  ATOMIC = 'atomic',
  INFORMATION = 'information',
  FUTURE = 'future'
}

export interface TechEffect {
  type: EffectType;
  value: number;
  target?: string;
}

export enum EffectType {
  POPULATION_GROWTH = 'population_growth',
  RESOURCE_PRODUCTION = 'resource_production',
  MILITARY_STRENGTH = 'military_strength',
  RESEARCH_SPEED = 'research_speed',
  TRADE_EFFICIENCY = 'trade_efficiency',
  BUILDING_SPEED = 'building_speed'
}

export interface Policy {
  id: UUID;
  name: string;
  category: PolicyCategory;
  effects: TechEffect[];
  cost: number;
}

export enum PolicyCategory {
  ECONOMIC = 'economic',
  MILITARY = 'military',
  DIPLOMATIC = 'diplomatic',
  CULTURAL = 'cultural',
  SCIENTIFIC = 'scientific'
}

export interface NaturalDisaster {
  id: UUID;
  type: DisasterType;
  location: UUID;
  year: number;
  severity: number; // 1-10
  casualties: number;
  economicDamage: number;
}

export enum DisasterType {
  EARTHQUAKE = 'earthquake',
  FLOOD = 'flood',
  DROUGHT = 'drought',
  PLAGUE = 'plague',
  FAMINE = 'famine',
  VOLCANIC_ERUPTION = 'volcanic_eruption',
  HURRICANE = 'hurricane',
  TSUNAMI = 'tsunami'
}

export interface HistoricalEvent {
  id: UUID;
  year: number;
  type: EventType;
  title: string;
  description: string;
  participants: UUID[];
  significance: number; // 1-10
}

export enum EventType {
  CIVILIZATION_FOUNDED = 'civilization_founded',
  CIVILIZATION_DESTROYED = 'civilization_destroyed',
  WAR_STARTED = 'war_started',
  WAR_ENDED = 'war_ended',
  TECHNOLOGY_DISCOVERED = 'technology_discovered',
  NATURAL_DISASTER = 'natural_disaster',
  TREATY_SIGNED = 'treaty_signed',
  REVOLUTION = 'revolution',
  GOLDEN_AGE = 'golden_age',
  DARK_AGE = 'dark_age',
  WONDER_BUILT = 'wonder_built',
  CITY_FOUNDED = 'city_founded',
  TRADE_ROUTE_ESTABLISHED = 'trade_route_established'
}

export interface WorldState {
  currentYear: number;
  regions: Map<UUID, Region>;
  civilizations: Map<UUID, Civilization>;
  technologies: Map<UUID, Technology>;
  tradeRoutes: Map<UUID, TradeRoute>;
  activeWars: Map<UUID, War>;
  history: HistoricalEvent[];
  disasters: NaturalDisaster[];
}
