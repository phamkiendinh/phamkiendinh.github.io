---
title: ZooKeepers
kind: 3D game (in progress)
summary: A 3D zoo-keeper simulation in Unreal Engine 5. Feed and care for animals that think for themselves, in first- or third-person view.
hue: 120
order: 12
status: in-progress
languages: [C++]
stack: [C++, Unreal Engine 5, Behavior Trees, Enhanced Input]
highlights:
  - title: Animals with needs
    text: Hunger and thirst decay over time, and behaviour trees decide when each animal roams, finds food or water, or reacts to the player.
  - title: Two camera modes
    text: Switch between an over-the-shoulder third-person view and an immersive first-person view.
  - title: Gameplay framework in C++
    text: Interaction interface, inventory, feeding troughs, water sources, and three species with their own stats and reactions.
draft: true
---

## Status

The C++ gameplay framework is complete and compiles against Unreal Engine 5. What remains is the
content that can only be made in the editor: maps, meshes, animation and art.

## What is built

- **Player:** a character with a first-person/third-person camera toggle, wired to Enhanced Input.
- **Animal AI:** an AI controller with a blackboard, and custom behaviour-tree tasks to find a
  place to roam, the nearest food, the nearest water, and to react to the player. A service keeps the
  animal's state in sync.
- **Species:** a lion, an elephant and a penguin, each with tuned stats and reactions.
- **World:** an interaction interface and component, an inventory with food items, food pickups,
  feeding troughs and water sources.
