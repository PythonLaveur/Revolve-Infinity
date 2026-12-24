export const GLOBAL_PARAMS = {
  "draft": {
    "secondsPerChoice": 15,
    "order": [
      {
        "team": 1,
        "kind": "ban",
        "count": 1
      },
      {
        "team": 0,
        "kind": "ban",
        "count": 2
      },
      {
        "team": 1,
        "kind": "ban",
        "count": 1
      },
      {
        "team": 0,
        "kind": "pick",
        "count": 1
      },
      {
        "team": 1,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 0,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 1,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 0,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 1,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 0,
        "kind": "pick",
        "count": 2
      },
      {
        "team": 1,
        "kind": "pick",
        "count": 1
      }
    ]
  },
  "teamSize": 7,
  "minionEffectWeights": {
    "large": 0.4,
    "small": 0.2
  },
  "energy": {
    "maximum": 100,
    "idleGraceTurns": 4,
    "idleLossPerTurn": 6,
    "apValuePerPoint": 2,
    "inkValuePerPoint": 2,
    "barAnimationSeconds": 0.24
  },
  "momentum": {
    "defaultConversionRate": 0,
    "defaultDecayRate": 0.1,
    "defaultMaximum": 5,
    "maximumVisualLength": 30
  },
  "status": {
    "confusionRadiusUnitMultiplier": 4,
    "confusionPhaseStepRadians": 1.5707963267948966
  },
  "combat": {
    "repeatedBasicAttackAnimationSpacingSeconds": 0.25,
    "projectileAnimationSpeedUnitsPerSecond": 140,
    "damageAreaVisualDurationSeconds": 0.75,
    "aerialMeleeHooveringTurns": 2
  },
  "presentation": {
    "healthBars": {
      "maximumLength": 35,
      "maximumThickness": 7,
      "maximumGap": 7
    }
  },
  "floatingNumbers": {
    "durationSeconds": 1.8
  },
  "hands": {
    "heroCards": 3,
    "abilityCards": 9,
    "redrawMax": 3
  },
  "economy": {
    "startingInk": 1200,
    "inkPerTurn": 100,
    "maxInk": 2000,
    "startingAP": 200,
    "APPerTurn": 100,
    "maxAP": 2000,
    "redrawCost": 100
  }
};
export default GLOBAL_PARAMS;
