# Zvenko — runtime details

## Seeds and deaths

Seed counters are keyed by both the Zvenko owner and target, so different Zvenkos keep independent fractional amounts. The seed event is recorded before damage resolves, including lethal basic-attack and launched-drone hits. Only the integer portion sprouts flowers; the fraction remains until a later hit or the target's death. A death creates one carcass only for a seeded, non-building ground unit. Carcasses and flowers never create further carcasses.

Flower income is tracked as a fractional team resource and paid in whole Ink when accumulated. Flowers persist independently of their owner. Enemy ground contact removes a flower; air units do not trample it.

## Tractors and armor

Each consumed carcass creates its own tractor path from the carcass to Zvenko's position at cast time. The first other allied hero intersecting that path receives the delivery; otherwise a living Zvenko receives it at the endpoint. If nobody qualifies, the delivery expires without a recipient. Permanent armor is stored per player and hero identity so it survives death and redeployment. The permanent icon and temporary icon are separate asset mappings.

## FPV mobilization

The first normal drone is created when mobilization starts. Further normal drones spawn at Zvenko's turn end, one per own turn. Donor drones use the donor's effective ATK snapshot before applying the donor penalty. Donation eligibility is restricted to living allied heroes present in the player's hero deck or hand, and each hero ID can donate once per mobilization.

The purple donation and launch cards are bound to their Zvenko owner and removed when that owner dies or the mobilization expires. Launching freezes the penetration bonus, removes drones still supporting Zvenko, and gives orbiting drones a fixed target. Launched drones continue after the owner dies; a lost target destroys the remaining drones without retargeting. Each impact recomputes its missing-health-sensitive damage from the target's current HP and plants seeds before applying damage.

Drone movement and attack behavior live in the Zvenko ability modules. Shared damage/death hooks deliver seed events through the standard combat pipeline.
