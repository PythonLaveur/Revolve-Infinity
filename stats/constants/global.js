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
