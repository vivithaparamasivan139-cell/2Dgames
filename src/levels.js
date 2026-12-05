(function (global) {
  'use strict';

  // Fixed logical conservatory space (scales cleanly to any desktop or Android screen)
  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 600;

  // Each level has unique conservatory aesthetics, tide mechanics, planisphere puzzles,
  // obstacles, collectibles, spore-drift enemies, and clear win/lose rules.
  const LEVELS = [
    {
      id: 1,
      name: 'The Seedbed Atrium',
      subtitle: 'Tutorial Conservatory',
      description: 'Master basic pressed-flora planisphere alignment to reveal the Silver Fern constellation and open the Sky Portal before spore-drifts begin cycling.',
      difficulty: 'Beginner',
      theme: {
        bgTop: '#0b221e',
        bgBottom: '#071413',
        glassTint: 'rgba(104, 214, 173, 0.14)',
        ribColor: 'rgba(201, 164, 92, 0.28)',
        waterColor: 'rgba(67, 189, 174, 0.22)',
        accent: '#5ce0b0'
      },
      playerMaxHp: 4,
      playerSpawn: { x: 180, y: 430 },
      portal: { x: 780, y: 150, radius: 34 },
      tide: {
        enabled: false,
        period: 16,
        strength: 0,
        channels: [
          { x: 110, y: 265, w: 740, h: 70, dirX: 1, dirY: 0 }
        ]
      },
      obstacles: [
        { x: 320, y: 120, w: 46, h: 120, kind: 'planter', label: 'Moss Hedge' },
        { x: 600, y: 350, w: 46, h: 130, kind: 'planter', label: 'Fern Bed' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Silver Fern',
          flora: 'fern',
          x: 480,
          y: 300,
          radius: 54,
          tideLock: 'any',
          rings: [
            { startAngle: 140, targetAngle: 0, speed: 115 }
          ],
          constellation: [
            { x: -12, y: -12 }, { x: 0, y: -22 }, { x: 14, y: -10 }, { x: 4, y: 12 }, { x: -10, y: 20 }
          ]
        }
      ],
      spores: [
        // Gentle dormant perimeter mist so Level 1 teaches evasion safely before cycling begins
        { type: 'patrol', x: 770, y: 455, vx: -55, vy: 0, minX: 660, maxX: 840, minY: 455, maxY: 455, radius: 22 }
      ],
      collectibles: [
        { type: 'specimen', x: 190, y: 150, name: 'Pressed Maidenhair' },
        { type: 'specimen', x: 480, y: 505, name: 'Amber Sporesheet' },
        { type: 'specimen', x: 810, y: 340, name: 'Gilded Frond' },
        { type: 'dewdrop', x: 300, y: 300 },
        { type: 'dewdrop', x: 650, y: 220 }
      ],
      tutorialHint: 'Step near the center Brass Planisphere and hold Q / E (or drag / tap ⟲ ⟳) to align the Silver Fern!'
    },

    {
      id: 2,
      name: 'The Ebb-Flow Arcade',
      subtitle: 'Tidal Sluice Conservatory',
      description: 'Tide currents reverse between Ebb and Flood intervals. Align twin planispheres while navigating around tide-riding spore-drift wisps.',
      difficulty: 'Apprentice',
      theme: {
        bgTop: '#0a2229',
        bgBottom: '#061217',
        glassTint: 'rgba(84, 198, 224, 0.14)',
        ribColor: 'rgba(196, 174, 108, 0.3)',
        waterColor: 'rgba(72, 184, 219, 0.28)',
        accent: '#5ad2f4'
      },
      playerMaxHp: 4,
      playerSpawn: { x: 125, y: 300 },
      portal: { x: 835, y: 300, radius: 34 },
      tide: {
        enabled: true,
        period: 12,
        strength: 46,
        channels: [
          { x: 90, y: 125, w: 780, h: 95, dirX: 1, dirY: 0 },
          { x: 90, y: 380, w: 780, h: 95, dirX: -1, dirY: 0 }
        ]
      },
      obstacles: [
        { x: 458, y: 80, w: 44, h: 140, kind: 'glasswall' },
        { x: 458, y: 365, w: 44, h: 140, kind: 'glasswall' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Moonflower',
          flora: 'lotus',
          x: 300,
          y: 172,
          radius: 50,
          tideLock: 'any',
          rings: [
            { startAngle: 215, targetAngle: 45, speed: 115 }
          ],
          constellation: [
            { x: -16, y: -6 }, { x: 0, y: -18 }, { x: 16, y: -6 }, { x: 10, y: 14 }, { x: -10, y: 14 }
          ]
        },
        {
          id: 'p2',
          name: 'Estuary Ginkgo',
          flora: 'ginkgo',
          x: 660,
          y: 428,
          radius: 50,
          tideLock: 'any',
          rings: [
            { startAngle: 95, targetAngle: 270, speed: 115 }
          ],
          constellation: [
            { x: 0, y: -18 }, { x: 16, y: 0 }, { x: 0, y: 18 }, { x: -16, y: 0 }
          ]
        }
      ],
      spores: [
        { type: 'tideRider', x: 300, y: 172, baseSpeed: 105, axis: 'x', min: 150, max: 430, radius: 21 },
        { type: 'tideRider', x: 660, y: 428, baseSpeed: -105, axis: 'x', min: 525, max: 820, radius: 21 },
        { type: 'patrol', x: 480, y: 300, vx: 0, vy: 85, minX: 480, maxX: 480, minY: 160, maxY: 440, radius: 20 }
      ],
      collectibles: [
        { type: 'specimen', x: 150, y: 120, name: 'Tidal Kelp Ribbon' },
        { type: 'specimen', x: 480, y: 540, name: 'Pressed Moonflower' },
        { type: 'specimen', x: 810, y: 120, name: 'Sluice Ginkgo Leaf' },
        { type: 'dewdrop', x: 300, y: 428 },
        { type: 'dewdrop', x: 660, y: 172 },
        { type: 'dewdrop', x: 480, y: 300 }
      ],
      tutorialHint: 'Tide currents reverse every 6s! Watch how Flood & Ebb push both you and Tide-Rider spores.'
    },

    {
      id: 3,
      name: 'The Twin-Gear Solarium',
      subtitle: 'Coupled Brass Sanctuary',
      description: 'Planisphere A mechanically drives Planisphere B via brass gears. Solve the spin-driven coupling while dodging pulsing spore vents.',
      difficulty: 'Moderate',
      theme: {
        bgTop: '#1f2312',
        bgBottom: '#10140a',
        glassTint: 'rgba(220, 198, 92, 0.13)',
        ribColor: 'rgba(218, 174, 88, 0.34)',
        waterColor: 'rgba(98, 196, 152, 0.24)',
        accent: '#e8c468'
      },
      playerMaxHp: 4,
      playerSpawn: { x: 480, y: 515 },
      portal: { x: 480, y: 105, radius: 34 },
      tide: {
        enabled: true,
        period: 11,
        strength: 52,
        channels: [
          { x: 120, y: 245, w: 720, h: 110, dirX: 1, dirY: 0 }
        ]
      },
      obstacles: [
        { x: 245, y: 120, w: 44, h: 110, kind: 'thorns' },
        { x: 671, y: 120, w: 44, h: 110, kind: 'thorns' },
        { x: 245, y: 375, w: 44, h: 110, kind: 'thorns' },
        { x: 671, y: 375, w: 44, h: 110, kind: 'thorns' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Star Anise Gear',
          flora: 'anise',
          x: 215,
          y: 300,
          radius: 56,
          tideLock: 'any',
          gearLink: { targetId: 'p2', targetRing: 0, ratio: -0.5 },
          rings: [
            { startAngle: 120, targetAngle: 0, speed: 110 },
            { startAngle: 270, targetAngle: 90, speed: 125 }
          ],
          constellation: [
            { x: 0, y: -20 }, { x: 14, y: -8 }, { x: 18, y: 10 }, { x: 0, y: 20 }, { x: -18, y: 10 }, { x: -14, y: -8 }
          ]
        },
        {
          id: 'p2',
          name: 'Solarium Nightshade',
          flora: 'nightshade',
          x: 745,
          y: 300,
          radius: 52,
          tideLock: 'any',
          rings: [
            { startAngle: 45, targetAngle: 180, speed: 115 }
          ],
          constellation: [
            { x: -15, y: -15 }, { x: 15, y: -15 }, { x: 0, y: 18 }
          ]
        }
      ],
      spores: [
        { type: 'vent', x: 480, y: 300, interval: 4.0, phase: 0.5, maxRadius: 88, radius: 18 },
        { type: 'patrol', x: 350, y: 165, vx: 0, vy: 95, minX: 350, maxX: 350, minY: 125, maxY: 475, radius: 20 },
        { type: 'patrol', x: 610, y: 435, vx: 0, vy: -95, minX: 610, maxX: 610, minY: 125, maxY: 475, radius: 20 }
      ],
      collectibles: [
        { type: 'specimen', x: 125, y: 125, name: 'Eight-Point Anise' },
        { type: 'specimen', x: 835, y: 125, name: 'Velvet Nightshade' },
        { type: 'specimen', x: 480, y: 390, name: 'Solarium Amber' },
        { type: 'dewdrop', x: 125, y: 475 },
        { type: 'dewdrop', x: 835, y: 475 },
        { type: 'dewdrop', x: 480, y: 210 }
      ],
      tutorialHint: 'Press SPACE (or RING button) to switch Inner/Outer rings! Align Star Anise first—its brass gear turns Nightshade too.'
    },

    {
      id: 4,
      name: 'The Tidal Astrolabe Gallery',
      subtitle: 'Phase-Locked Tide Chambers',
      description: 'Constellations resonate only in their native tide: Flood-locked dials seal during Flood, Ebb-locked during Ebb. Evade Hunter Spore-Motes!',
      difficulty: 'Challenging',
      theme: {
        bgTop: '#101b32',
        bgBottom: '#070e1c',
        glassTint: 'rgba(104, 152, 238, 0.14)',
        ribColor: 'rgba(182, 166, 224, 0.3)',
        waterColor: 'rgba(84, 158, 240, 0.28)',
        accent: '#7cb8ff'
      },
      playerMaxHp: 4,
      playerSpawn: { x: 480, y: 300 },
      portal: { x: 480, y: 92, radius: 34 },
      tide: {
        enabled: true,
        period: 10,
        strength: 66,
        channels: [
          { x: 85, y: 145, w: 320, h: 310, dirX: 0, dirY: 1 },
          { x: 555, y: 145, w: 320, h: 310, dirX: 0, dirY: -1 }
        ]
      },
      obstacles: [
        { x: 375, y: 165, w: 36, h: 120, kind: 'glasswall' },
        { x: 549, y: 165, w: 36, h: 120, kind: 'glasswall' },
        { x: 375, y: 345, w: 36, h: 120, kind: 'thorns' },
        { x: 549, y: 345, w: 36, h: 120, kind: 'thorns' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Flood Kelp Wheel',
          flora: 'kelp',
          x: 205,
          y: 225,
          radius: 52,
          tideLock: 'flood',
          rings: [
            { startAngle: 190, targetAngle: 315, speed: 120 }
          ],
          constellation: [
            { x: -12, y: 16 }, { x: -4, y: 0 }, { x: 6, y: -12 }, { x: 16, y: -2 }
          ]
        },
        {
          id: 'p2',
          name: 'Ebb Orchid Wheel',
          flora: 'lotus',
          x: 755,
          y: 225,
          radius: 52,
          tideLock: 'ebb',
          rings: [
            { startAngle: 60, targetAngle: 225, speed: 120 }
          ],
          constellation: [
            { x: -16, y: 0 }, { x: 0, y: -16 }, { x: 16, y: 0 }, { x: 0, y: 16 }
          ]
        },
        {
          id: 'p3',
          name: 'Astrolabe Core',
          flora: 'anise',
          x: 480,
          y: 470,
          radius: 56,
          tideLock: 'any',
          rings: [
            { startAngle: 300, targetAngle: 90, speed: 115 },
            { startAngle: 110, targetAngle: 0, speed: 130 }
          ],
          constellation: [
            { x: 0, y: -20 }, { x: 17, y: 10 }, { x: -17, y: 10 }
          ]
        }
      ],
      spores: [
        { type: 'hunter', x: 175, y: 460, speed: 68, aggroRange: 250, radius: 19 },
        { type: 'hunter', x: 785, y: 460, speed: 68, aggroRange: 250, radius: 19 },
        { type: 'tideRider', x: 205, y: 365, baseSpeed: 120, axis: 'y', min: 135, max: 475, radius: 20 },
        { type: 'tideRider', x: 755, y: 365, baseSpeed: -120, axis: 'y', min: 135, max: 475, radius: 20 }
      ],
      collectibles: [
        { type: 'specimen', x: 115, y: 115, name: 'Azure Sea-Fern' },
        { type: 'specimen', x: 845, y: 115, name: 'Twilight Orchid' },
        { type: 'specimen', x: 480, y: 195, name: 'Starlight Prism' },
        { type: 'dewdrop', x: 205, y: 495 },
        { type: 'dewdrop', x: 755, y: 495 },
        { type: 'dewdrop', x: 480, y: 370 }
      ],
      tutorialHint: 'Blue-ringed dials lock ONLY during FLOOD tide; Amber-ringed dials lock ONLY during EBB tide!'
    },

    {
      id: 5,
      name: 'The Overgrown Orrery',
      subtitle: 'High-Pressure Conservatory',
      description: 'Swirling spore-cyclones, coupled multi-ring tide dials, and spore haze that slows unsealed pedestals. Stay sharp and master the tidal rhythm!',
      difficulty: 'Hard',
      theme: {
        bgTop: '#1c1429',
        bgBottom: '#0b0813',
        glassTint: 'rgba(179, 118, 232, 0.14)',
        ribColor: 'rgba(216, 174, 102, 0.32)',
        waterColor: 'rgba(116, 186, 212, 0.25)',
        accent: '#c88cff'
      },
      playerMaxHp: 5,
      playerSpawn: { x: 110, y: 500 },
      portal: { x: 850, y: 105, radius: 34 },
      tide: {
        enabled: true,
        period: 9,
        strength: 74,
        channels: [
          { x: 70, y: 120, w: 820, h: 90, dirX: 1, dirY: 0 },
          { x: 70, y: 260, w: 820, h: 85, dirX: -1, dirY: 0 },
          { x: 70, y: 400, w: 820, h: 90, dirX: 1, dirY: 0 }
        ]
      },
      obstacles: [
        { x: 315, y: 215, w: 120, h: 36, kind: 'thorns' },
        { x: 525, y: 215, w: 120, h: 36, kind: 'thorns' },
        { x: 315, y: 355, w: 120, h: 36, kind: 'thorns' },
        { x: 525, y: 355, w: 120, h: 36, kind: 'thorns' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Aurora Fern',
          flora: 'fern',
          x: 200,
          y: 165,
          radius: 54,
          tideLock: 'flood',
          gearLink: { targetId: 'p2', targetRing: 0, ratio: -0.5 },
          rings: [
            { startAngle: 150, targetAngle: 0, speed: 120 },
            { startAngle: 35, targetAngle: 180, speed: 130 }
          ],
          constellation: [
            { x: -16, y: -10 }, { x: 0, y: -20 }, { x: 16, y: -10 }, { x: 0, y: 18 }
          ]
        },
        {
          id: 'p2',
          name: 'Solar Orchid',
          flora: 'lotus',
          x: 480,
          y: 302,
          radius: 56,
          tideLock: 'any',
          rings: [
            { startAngle: 90, targetAngle: 270, speed: 120 },
            { startAngle: 230, targetAngle: 45, speed: 135 }
          ],
          constellation: [
            { x: 0, y: -22 }, { x: 18, y: 0 }, { x: 0, y: 22 }, { x: -18, y: 0 }
          ]
        },
        {
          id: 'p3',
          name: 'Abyssal Lily',
          flora: 'nightshade',
          x: 760,
          y: 445,
          radius: 54,
          tideLock: 'ebb',
          rings: [
            { startAngle: 280, targetAngle: 90, speed: 120 },
            { startAngle: 125, targetAngle: 315, speed: 135 }
          ],
          constellation: [
            { x: -16, y: -14 }, { x: 16, y: -14 }, { x: 16, y: 14 }, { x: -16, y: 14 }
          ]
        }
      ],
      spores: [
        { type: 'orbit', cx: 200, cy: 165, orbitRadius: 88, angle: 0, angularSpeed: 1.55, radius: 17 },
        { type: 'orbit', cx: 760, cy: 445, orbitRadius: 88, angle: 3.14, angularSpeed: -1.55, radius: 17 },
        { type: 'vent', x: 480, y: 135, interval: 3.6, phase: 0.4, maxRadius: 82, radius: 17 },
        { type: 'hunter', x: 780, y: 210, speed: 78, aggroRange: 270, radius: 19 },
        { type: 'tideRider', x: 480, y: 445, baseSpeed: 130, axis: 'x', min: 180, max: 660, radius: 20 }
      ],
      collectibles: [
        { type: 'specimen', x: 115, y: 115, name: 'Aurora Bracken' },
        { type: 'specimen', x: 480, y: 525, name: 'Orrery Lotus' },
        { type: 'specimen', x: 850, y: 310, name: 'Abyssal Petal' },
        { type: 'dewdrop', x: 250, y: 302 },
        { type: 'dewdrop', x: 700, y: 302 },
        { type: 'dewdrop', x: 480, y: 95 },
        { type: 'dewdrop', x: 640, y: 505 }
      ],
      tutorialHint: 'Align Aurora Fern (Flood) before Solar Orchid so its brass gear does not shift your Orchid ring!'
    },

    {
      id: 6,
      name: 'The Zenith Conservatory',
      subtitle: 'Final Boss: The Mycelial Apex',
      description: 'Shatter all 4 Blight Shields of the Mycelial Apex by aligning the 4 seasonal Zenith Planispheres across reversing tides, then enter the Grand Sky Portal!',
      difficulty: 'Master',
      theme: {
        bgTop: '#241428',
        bgBottom: '#0c0814',
        glassTint: 'rgba(245, 209, 122, 0.14)',
        ribColor: 'rgba(235, 192, 98, 0.38)',
        waterColor: 'rgba(98, 212, 224, 0.24)',
        accent: '#f5d17a'
      },
      playerMaxHp: 5,
      playerSpawn: { x: 480, y: 515 },
      portal: { x: 480, y: 300, radius: 40 },
      tide: {
        enabled: true,
        period: 9.5,
        strength: 68,
        channels: [
          { x: 110, y: 100, w: 740, h: 75, dirX: 1, dirY: 0 },
          { x: 110, y: 425, w: 740, h: 75, dirX: -1, dirY: 0 }
        ]
      },
      obstacles: [
        { x: 325, y: 215, w: 34, h: 68, kind: 'glasswall' },
        { x: 601, y: 215, w: 34, h: 68, kind: 'glasswall' },
        { x: 325, y: 320, w: 34, h: 68, kind: 'glasswall' },
        { x: 601, y: 320, w: 34, h: 68, kind: 'glasswall' }
      ],
      planispheres: [
        {
          id: 'p1',
          name: 'Solar Lotus',
          flora: 'lotus',
          x: 165,
          y: 135,
          radius: 50,
          tideLock: 'flood',
          rings: [
            { startAngle: 170, targetAngle: 0, speed: 125 },
            { startAngle: 45, targetAngle: 225, speed: 135 }
          ],
          constellation: [
            { x: 0, y: -18 }, { x: 16, y: 0 }, { x: 0, y: 18 }, { x: -16, y: 0 }
          ]
        },
        {
          id: 'p2',
          name: 'Lunar Fern',
          flora: 'fern',
          x: 795,
          y: 135,
          radius: 50,
          tideLock: 'ebb',
          rings: [
            { startAngle: 240, targetAngle: 90, speed: 125 },
            { startAngle: 100, targetAngle: 315, speed: 135 }
          ],
          constellation: [
            { x: -14, y: -12 }, { x: 0, y: -20 }, { x: 14, y: -12 }, { x: 0, y: 18 }
          ]
        },
        {
          id: 'p3',
          name: 'Tidal Kelp',
          flora: 'kelp',
          x: 165,
          y: 465,
          radius: 50,
          tideLock: 'ebb',
          rings: [
            { startAngle: 65, targetAngle: 270, speed: 125 }
          ],
          constellation: [
            { x: -14, y: 14 }, { x: 0, y: -16 }, { x: 14, y: 14 }
          ]
        },
        {
          id: 'p4',
          name: 'Star Anise',
          flora: 'anise',
          x: 795,
          y: 465,
          radius: 50,
          tideLock: 'flood',
          rings: [
            { startAngle: 300, targetAngle: 135, speed: 125 }
          ],
          constellation: [
            { x: 0, y: -18 }, { x: 16, y: -6 }, { x: 10, y: 16 }, { x: -10, y: 16 }, { x: -16, y: -6 }
          ]
        }
      ],
      spores: [
        { type: 'tideRider', x: 480, y: 135, baseSpeed: 125, axis: 'x', min: 250, max: 710, radius: 19 },
        { type: 'tideRider', x: 480, y: 465, baseSpeed: -125, axis: 'x', min: 250, max: 710, radius: 19 }
      ],
      boss: {
        name: 'Mycelial Apex',
        x: 480,
        y: 300,
        radius: 44,
        shields: 4,
        volleyInterval: 3.4,
        aimInterval: 4.6
      },
      collectibles: [
        { type: 'specimen', x: 92, y: 300, name: 'Zenith Sun-Lotus' },
        { type: 'specimen', x: 868, y: 300, name: 'Apex Star-Anise' },
        { type: 'specimen', x: 480, y: 92, name: 'Celestial Crown-Fern' },
        { type: 'dewdrop', x: 255, y: 300 },
        { type: 'dewdrop', x: 705, y: 300 },
        { type: 'dewdrop', x: 480, y: 180 },
        { type: 'dewdrop', x: 480, y: 420 }
      ],
      tutorialHint: 'Align all 4 Zenith Planispheres during their matching tides to shatter the Mycelial Apex shields!'
    }
  ];

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Constants = {
    WORLD_WIDTH,
    WORLD_HEIGHT
  };
  global.HerbariumGame.Levels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
