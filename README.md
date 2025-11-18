# CivSim - Massive-Scale World Simulation Engine

A sophisticated civilization simulation engine featuring political systems, economics, demographics, trade routes, warfare, natural disasters, culture evolution, and technology trees. Built from scratch in TypeScript.

## Features

### 🏛️ Political Systems
- Multiple government types (Tribal, Monarchy, Democracy, Republic, Dictatorship, Theocracy, Oligarchy)
- Stability and policy management
- Government transitions and revolutions
- Political influence on diplomacy and warfare

### 💰 Economics
- Resource production and consumption (Food, Wood, Stone, Iron, Gold, Coal, Oil, Uranium, Luxury goods, Knowledge)
- Regional development and infrastructure
- Treasury management
- GDP calculations
- Trade efficiency bonuses from technology

### 👥 Demographics
- Population growth based on fertility, stability, and resources
- Migration between regions
- Regional capacity and overcrowding
- Starvation and population decline
- Baby booms and disease outbreaks

### 🛣️ Trade Routes
- Trade agreements between civilizations
- Resource exchange
- Border trade bonuses
- Trade efficiency affected by technology and relations

### ⚔️ War & Conflict
- Dynamic war declarations based on:
  - Border tensions
  - Military power imbalances
  - Cultural traits (militarism, expansionism)
  - Diplomatic relations
- Battle simulation with terrain effects
- Territory conquest and liberation
- War exhaustion and peace treaties
- Multiple war goals (Conquest, Subjugation, Resources, Humiliation)

### 🌋 Natural Disasters
- 8 disaster types: Earthquakes, Floods, Droughts, Plagues, Famines, Volcanic Eruptions, Hurricanes, Tsunamis
- Terrain and climate-based disaster probabilities
- Population casualties and economic damage
- Infrastructure destruction
- Plague spreading to adjacent regions

### 🎭 Culture Evolution
- Cultural traits affecting behavior (Peaceful, Warlike, Mercantile, Scientific, Religious, Isolationist, Diplomatic, Industrious)
- Innovativeness affecting research speed
- Militarism affecting war likelihood
- Expansionism affecting colonization
- Cultural similarity affecting diplomatic relations

### 🔬 Technology Trees
- 9 technological eras (Ancient → Future)
- 15+ technologies with prerequisites
- Research based on population, culture, and knowledge resources
- Technology effects:
  - Population growth bonuses
  - Resource production increases
  - Military strength improvements
  - Research speed multipliers
  - Trade efficiency gains
  - Building speed enhancements

### 🤝 Diplomacy
- Dynamic opinion system based on:
  - Cultural similarity
  - Government alignment
  - Power balance
  - Border friction
  - Historical interactions
- Treaty system:
  - Peace treaties
  - Alliances
  - Non-aggression pacts
  - Trade agreements
  - Mutual defense pacts
  - Vassalage
- Relationship types: Neutral, Friendly, Allied, Hostile, At War, Vassal, Overlord

### 🗺️ World Generation
- Procedural terrain generation (Ocean, Grassland, Forest, Desert, Mountain, Tundra, Swamp, Hills)
- Climate zones (Tropical, Temperate, Arid, Arctic, Continental)
- Resource distribution based on terrain
- Regional adjacency and connectivity
- Fertility and defensibility calculations

### 📜 Historical Record
- Comprehensive event tracking:
  - Civilization founding/destruction
  - War declarations and endings
  - Technology discoveries
  - Natural disasters
  - Treaty signings
  - Revolutions and golden ages
- Event significance ratings
- Complete historical timeline

## Installation

```bash
npm install
```

## Usage

### Quick Start

```bash
# Run simulation with default settings (8 civilizations, 1000 years, medium world)
npm run simulate
```

### Development Mode

```bash
# Build and run
npm run build
npm start

# Or use development mode with tsx
npm run dev -- --run
```

### Command Line Options

```bash
# Run for 500 years
npm run dev -- --run --years=500

# Start with 12 civilizations on a large world
npm run dev -- --run --civs=12 --size=large

# Use a specific random seed for reproducibility
npm run dev -- --run --seed=12345

# Combine options
npm run dev -- --run --years=2000 --civs=15 --size=large --seed=42
```

### Available Flags

- `--run`, `-r` - Run the simulation
- `--years=N` - Simulate N years (default: 1000)
- `--civs=N` - Start with N civilizations (default: 8)
- `--size=S` - World size: `small`, `medium`, or `large` (default: medium)
- `--seed=N` - Random seed for reproducible simulations
- `--help`, `-h` - Show help message

### World Sizes

- **Small**: 800x600 (20x15 regions)
- **Medium**: 1600x1200 (32x24 regions) - Default
- **Large**: 2400x1800 (40x30 regions)

## Architecture

### Core Components

```
src/
├── types/
│   └── core.ts              # Type definitions for all simulation entities
├── utils/
│   └── random.ts            # Seeded random number generator
├── generators/
│   └── world-generator.ts   # Procedural world generation
├── systems/
│   ├── demographics.ts      # Population and migration
│   ├── economics.ts         # Resources and production
│   ├── diplomacy.ts         # Relations and treaties
│   ├── warfare.ts           # Wars and battles
│   ├── technology.ts        # Research and tech trees
│   └── disasters.ts         # Natural disasters
├── engine/
│   └── simulation.ts        # Main simulation engine
├── cli/
│   └── display.ts           # Terminal visualization
└── index.ts                 # Entry point and CLI
```

### Simulation Loop

Each tick (year) processes systems in order:

1. **Demographics** - Population grows, migration occurs
2. **Economics** - Resources produced/consumed, regions develop
3. **Technology** - Civilizations research new technologies
4. **Diplomacy** - Relations evolve, treaties signed
5. **Warfare** - Battles fought, wars progress
6. **Disasters** - Natural events may occur
7. **Cleanup** - Remove destroyed civilizations

## Output

The simulation provides:

- Real-time progress display
- Summary statistics (population, wars, development, etc.)
- Leaderboards (by population, territory, military, technology)
- Recent historical events
- Detailed civilization profiles
- ASCII world map showing territory control
- Complete historical timeline

### Example Output

```
════════════════════════════════════════════════════════════
Year 1000 - World Summary
════════════════════════════════════════════════════════════
Civilizations:        6
Total Population:     2,451,342
Claimed Regions:      487/768
Active Wars:          2
Avg Development:      67%
Avg Technologies:     12
Historical Events:    247
Natural Disasters:    18
════════════════════════════════════════════════════════════

🏆 LEADERBOARDS
────────────────────────────────────────────────────────────

👥 By Population:
  1. Empire of Aldoria: 542,891
  2. Kingdom of Valoria: 438,221
  3. Republic of Caldera: 391,445
  ...
```

## Technology Tree

Technologies span 9 eras:

- **Ancient**: Agriculture, Bronze Working, Writing
- **Classical**: Iron Working, Philosophy, Mathematics
- **Medieval**: Feudalism, Education
- **Renaissance**: Gunpowder, Printing Press
- **Industrial**: Steam Power, Rifling
- **Modern**: Electricity, Combustion Engine
- **Atomic**: Nuclear Fission
- **Information**: (Future expansion)
- **Future**: (Future expansion)

## Customization

The simulation is highly modular and can be extended:

- Add new technologies in `src/systems/technology.ts`
- Create new disaster types in `src/systems/disasters.ts`
- Modify world generation in `src/generators/world-generator.ts`
- Adjust system behaviors in respective `src/systems/*.ts` files
- Add new cultural traits in `src/types/core.ts`

## Performance

The simulation is optimized for performance:

- Typical speed: 1000-5000 years/second
- Efficiently handles 10+ civilizations
- Scales to large worlds (2400x1800)
- Memory-efficient Map-based storage

## Future Enhancements

Potential additions:

- Trade route visualization
- Religion and ideology systems
- Great people and wonders
- City management system
- Naval warfare
- Espionage and covert operations
- Climate change simulation
- Immigration and cultural diffusion
- International organizations
- Economic sanctions and embargoes
- Save/load functionality
- Interactive mode with player control
- Web-based visualization
- Multi-threaded simulation
- Machine learning for AI behavior

## License

MIT

## Contributing

This is a demonstration project. Feel free to fork and extend!

## Credits

Built with TypeScript, inspired by Civilization, Stellaris, and Crusader Kings.
