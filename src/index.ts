#!/usr/bin/env node

/**
 * CivSim - Massive-scale world simulation engine
 * Main entry point
 */

import { SimulationEngine } from './engine/simulation.js';
import { Display } from './cli/display.js';

// Parse command line arguments
const args = process.argv.slice(2);
const flags = {
  run: args.includes('--run') || args.includes('-r'),
  interactive: args.includes('--interactive') || args.includes('-i'),
  years: parseInt(args.find(a => a.startsWith('--years='))?.split('=')[1] ?? '1000'),
  civilizations: parseInt(args.find(a => a.startsWith('--civs='))?.split('=')[1] ?? '8'),
  worldSize: args.find(a => a.startsWith('--size='))?.split('=')[1] ?? 'medium',
  seed: parseInt(args.find(a => a.startsWith('--seed='))?.split('=')[1] ?? '0') || undefined,
  help: args.includes('--help') || args.includes('-h')
};

function showHelp(): void {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                         CIVSIM                                ║
║          Massive-Scale World Simulation Engine                ║
╚══════════════════════════════════════════════════════════════╝

A civilization simulation featuring:
  • Political systems and government types
  • Economic systems with resources and trade
  • Population demographics and migration
  • Technology trees across eras
  • Diplomacy with treaties and alliances
  • Warfare with battles and conquests
  • Natural disasters and events
  • Cultural evolution

USAGE:
  npm run dev              Run with default settings
  npm run dev -- --run     Run simulation
  npm run simulate         Alias for npm run dev -- --run

OPTIONS:
  --run, -r                Run the simulation
  --years=N                Simulate N years (default: 1000)
  --civs=N                 Start with N civilizations (default: 8)
  --size=S                 World size: small/medium/large (default: medium)
  --seed=N                 Random seed for reproducibility
  --interactive, -i        Interactive mode (not yet implemented)
  --help, -h               Show this help

EXAMPLES:
  npm run dev -- --run --years=500
  npm run dev -- --run --civs=12 --size=large
  npm run dev -- --run --seed=12345

`);
}

function getWorldSize(size: string): { width: number; height: number; regionSize: number } {
  const sizes: Record<string, { width: number; height: number; regionSize: number }> = {
    small: { width: 800, height: 600, regionSize: 40 },
    medium: { width: 1600, height: 1200, regionSize: 50 },
    large: { width: 2400, height: 1800, regionSize: 60 }
  };
  return sizes[size] ?? sizes.medium;
}

async function main(): Promise<void> {
  if (flags.help) {
    showHelp();
    return;
  }

  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                         CIVSIM                                ║
║          Massive-Scale World Simulation Engine                ║
╚══════════════════════════════════════════════════════════════╝
`);

  const worldSize = getWorldSize(flags.worldSize);

  const config = {
    worldConfig: {
      seed: flags.seed,
      worldWidth: worldSize.width,
      worldHeight: worldSize.height,
      numCivilizations: flags.civilizations,
      regionSize: worldSize.regionSize
    },
    seed: flags.seed,
    yearsPerTick: 1
  };

  console.log('⚙️  Configuration:');
  console.log(`   World Size:     ${flags.worldSize} (${worldSize.width}x${worldSize.height})`);
  console.log(`   Civilizations:  ${flags.civilizations}`);
  console.log(`   Target Years:   ${flags.years}`);
  if (flags.seed) {
    console.log(`   Random Seed:    ${flags.seed}`);
  }
  console.log('');

  // Create simulation
  const sim = new SimulationEngine(config);

  // Show initial state
  const initialStats = sim.getStatistics();
  Display.showSummary(initialStats);

  const world = sim.getWorld();
  const civs = Array.from(world.civilizations.values());

  console.log('🏛️  Starting Civilizations:\n');
  civs.forEach((civ, i) => {
    console.log(`   ${i + 1}. ${civ.name}`);
    console.log(`      Government: ${civ.government}`);
    console.log(`      Culture:    ${civ.culture.name} (${civ.culture.traits.join(', ')})`);
    console.log(`      Population: ${civ.population.toLocaleString()}`);
    console.log('');
  });

  if (!flags.run) {
    console.log('💡 Use --run flag to start the simulation');
    console.log('   Example: npm run dev -- --run\n');
    return;
  }

  console.log('🚀 Starting simulation...\n');

  // Run simulation
  const startTime = Date.now();
  let tickCount = 0;

  sim.run(flags.years, (year) => {
    tickCount++;

    // Update display every 10 years or every 100 ticks
    if (year % 10 === 0 || tickCount % 100 === 0) {
      const stats = sim.getStatistics();
      Display.showProgress(year, flags.years, stats);
    }
  });

  const endTime = Date.now();
  const elapsed = (endTime - startTime) / 1000;

  console.log('\n\n✅ Simulation complete!\n');
  console.log(`⏱️  Time elapsed: ${elapsed.toFixed(2)}s (${(flags.years / elapsed).toFixed(0)} years/sec)\n`);

  // Show final statistics
  const finalStats = sim.getStatistics();
  Display.showSummary(finalStats);

  // Show leaderboards
  const leaderboard = sim.getLeaderboard();
  Display.showLeaderboard(leaderboard);

  // Show recent history
  const recentHistory = sim.getRecentHistory(15);
  Display.showHistory(recentHistory);

  // Show detailed info for top civilization
  const topCiv = leaderboard.byPopulation[0];
  if (topCiv) {
    const finalWorld = sim.getWorld();
    const civ = Array.from(finalWorld.civilizations.values()).find(c => c.name === topCiv.name);
    if (civ) {
      console.log('👑 Dominant Civilization:\n');
      Display.showCivilization(civ, finalWorld);
    }
  }

  // Show map
  Display.showMap(sim.getWorld(), 100, 25);

  console.log('\n💾 Simulation data available via SimulationEngine.exportState()');
  console.log('📊 Total historical events recorded: ' + finalStats.historicalEvents);
  console.log('');
}

// Run main function
main().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
