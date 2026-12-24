// Balance source of truth for reby.
export const HERO_STATS = {
  "id": "reby",
  "momentumConversionRate": 0,
  "momentumMaximum": 5,
  "momentumDecayRate": 0.1,
  "criticalChance": 0,
  "criticalDamage": 0,
  "tenacity": 0,
  "precision": 1,
  "aggro": 1,
  "preferredTargetTag": "any",
  "buildingDamageModifier": 1,
  "size": 2,
  "droneStats": {
    "id": "reby_drone",
    "momentumConversionRate": 0,
    "momentumMaximum": 5,
    "momentumDecayRate": 0.1,
    "criticalChance": 0,
    "criticalDamage": 0,
    "tenacity": 0,
    "name": "Kamikaze Drone",
    "icon": "d",
    "hpFraction": 0.16,
    "force": 5,
    "atk": 10,
    "apt": 10,
    "armor": 10,
    "magicResist": 10,
    "range": 68,
    "sight": 122.4,
    "attackTypes": [
      "ground",
      "air"
    ],
    "basicAttack": {
      "damageType": "magic",
      "scaling": {
        "atk": 3.5
      }
    },
    "attackStyle": "melee",
    "attackCost": 0,
    "initialAC": 0,
    "movement": 81.6,
    "movementType": "air",
    "isDrone": true,
    "isMinion": true,
    "minionSize": "small",
    "size": 0.5,
    "mass": 0.2,
    "damageMultiplier": 3.5,
    "splashRadius": 40.8,
    "waveSize": 3
  },
  "foundryBuildings": {
    "ranged": {
      "id": "reby_ranged_foundry",
      "momentumConversionRate": 0,
      "momentumMaximum": 5,
      "momentumDecayRate": 0.1,
      "name": "Drone Foundry",
      "icon": "f",
      "criticalChance": 0,
      "criticalDamage": 0,
      "tenacity": 0,
      "size": 2,
      "force": 0,
      "atk": 0,
      "apt": 0,
      "armor": 20,
      "magicResist": 20,
      "range": 0,
      "sight": 0,
      "attackTypes": [
        "ground",
        "air"
      ],
      "basicAttack": {
        "damageType": "physical",
        "scaling": {}
      },
      "attackStyle": "none",
      "attackCost": 70,
      "initialAC": 50,
      "acPerTurn": 15,
      "movement": 0,
      "isBuilding": true,
      "bridgeClearanceRequired": true,
      "minionSize": "large",
      "mass": 3
    },
    "melee": {
      "id": "reby_melee_foundry",
      "momentumConversionRate": 0,
      "momentumMaximum": 5,
      "momentumDecayRate": 0.1,
      "name": "Guard Foundry",
      "icon": "g",
      "criticalChance": 0,
      "criticalDamage": 0,
      "tenacity": 0,
      "size": 2,
      "force": 0,
      "atk": 0,
      "apt": 0,
      "armor": 20,
      "magicResist": 20,
      "range": 0,
      "sight": 0,
      "attackTypes": [
        "ground",
        "air"
      ],
      "basicAttack": {
        "damageType": "physical",
        "scaling": {}
      },
      "attackStyle": "none",
      "attackCost": 70,
      "initialAC": 50,
      "acPerTurn": 15,
      "movement": 0,
      "isBuilding": true,
      "bridgeClearanceRequired": true,
      "minionSize": "large",
      "mass": 3
    }
  },
  "foundryUnits": {
    "ranged": {
      "id": "reby_scout",
      "momentumConversionRate": 0,
      "momentumMaximum": 5,
      "momentumDecayRate": 0.1,
      "name": "Foundry Scout",
      "icon": "s",
      "force": 8,
      "atk": 10,
      "apt": 10,
      "criticalChance": 0,
      "criticalDamage": 0,
      "tenacity": 0,
      "armor": 25,
      "magicResist": 25,
      "range": 149.6,
      "sight": 149.6,
      "attackTypes": [
        "ground",
        "air"
      ],
      "basicAttack": {
        "damageType": "physical",
        "scaling": {
          "atk": 0.8
        }
      },
      "attackStyle": "ranged",
      "attackCost": 8,
      "initialAC": 8,
      "movement": 81.6,
      "isMinion": true,
      "minionSize": "small",
      "size": 0.5,
      "mass": 0.6
    },
    "melee": {
      "id": "reby_guard",
      "momentumConversionRate": 0,
      "momentumMaximum": 5,
      "momentumDecayRate": 0.1,
      "name": "Foundry Guard",
      "icon": "g",
      "force": 16,
      "atk": 10,
      "apt": 10,
      "criticalChance": 0,
      "criticalDamage": 0,
      "tenacity": 0,
      "armor": 35,
      "magicResist": 25,
      "range": 24,
      "sight": 143,
      "attackTypes": [
        "ground"
      ],
      "basicAttack": {
        "damageType": "physical",
        "scaling": {
          "atk": 0.8
        }
      },
      "attackStyle": "melee",
      "attackCost": 8,
      "initialAC": 8,
      "movement": 61.2,
      "isMinion": true,
      "minionSize": "large",
      "size": 0.5,
      "mass": 1.2
    }
  },
  "name": "Reby",
  "icon": "R",
  "hp": 138,
  "force": 20,
  "atk": 12,
  "apt": 10,
  "armor": 50,
  "magicResist": 40,
  "range": 0,
  "sight": 0,
  "attackTypes": [
    "ground",
    "air"
  ],
  "basicAttack": {
    "damageType": "physical",
    "scaling": {}
  },
  "attackStyle": "none",
  "attackCost": 0,
  "initialAC": 0,
  "movement": 0,
  "isBuilding": true,
  "buildingLifetimeTurns": 45,
  "spawnIntervalTurns": 13,
  "inkCost": 800,
  "mass": 3,
  "color": "#f0a36b",
  "description": "An immobile Furnace-like building that launches a wave of three autonomous kamikaze drones every 13 global turns."
};
export default HERO_STATS;
