import { DialogueChoice, DialogueNode, NpcId, SaveData, SideQuestId } from './types';
import {
  HELICOPTER_CHARTER_COST,
  LETTER_RECIPIENTS,
  SIDE_QUESTS,
  TOTAL_SHARDS,
  UPGRADE_CATALOG,
  WEAPONS,
} from './worldData';
import {
  countCollectedShards,
  getSideQuestProgress,
  isSideQuestReadyToTurnIn,
} from './storage';

function appendSideQuestChoices(
  choices: DialogueChoice[],
  npcId: NpcId,
  save: SaveData,
  questId?: SideQuestId
): void {
  if (
    save.sideQuests.harbor_letters === 'active' &&
    LETTER_RECIPIENTS.includes(npcId) &&
    !save.deliveredLetterNpcIds.includes(npcId)
  ) {
    choices.push({
      label: 'Deliver Elder Orin’s Storm Letter',
      action: { type: 'deliver_letter', npcId },
    });
  }

  if (!questId) return;
  const quest = SIDE_QUESTS[questId];
  const status = save.sideQuests[questId];
  const prog = getSideQuestProgress(save, questId);

  if (status === 'available') {
    choices.push({
      label: `Side Quest (${quest.category}): ${quest.title}`,
      nextNodeId: `quest_offer_${questId}`,
    });
  } else if (status === 'active') {
    if (isSideQuestReadyToTurnIn(save, questId)) {
      choices.push({
        label: `Turn in: ${quest.title} (${quest.rewardNote})`,
        action: { type: 'complete_quest', questId },
      });
    } else {
      choices.push({
        label: `Quest Progress: ${quest.title} (${prog}/${quest.targetCount})`,
        nextNodeId: `quest_progress_${questId}`,
      });
    }
  }
}

export function buildDialogueForNpc(
  npcId: NpcId,
  save: SaveData,
  nodeId = 'root'
): DialogueNode {
  if (nodeId === 'letter_delivered') {
    const reactions: Partial<Record<NpcId, string>> = {
      barnaby:
        'A wax-sealed notice from old Orin? Ha! Tell him my mooring ropes on Angler’s Atoll are double-knotted and my nets are ready for dawn!',
      taro:
        'Ah, Elder Orin’s tide-table bulletin! I will bake extra ginger scones here on Hearthstone Isle. Thank you for crossing the East Bridge, Pip!',
      kael:
        'Hmph—Orin finally remembered to warn Tideforge Isle about the spring surge! Good on you for braving the ferry, apprentice.',
    };
    return {
      id: 'letter_delivered',
      speakerId: npcId,
      text: reactions[npcId] ?? 'Thank you for bringing Elder Orin’s letter!',
      choices: [
        { label: 'Back to talking', nextNodeId: 'root' },
        { label: 'Farewell', action: { type: 'close' } },
      ],
    };
  }

  if (nodeId.startsWith('quest_completed_')) {
    const questId = nodeId.replace('quest_completed_', '') as SideQuestId;
    const quest = SIDE_QUESTS[questId];
    const weaponNote = quest.rewardWeaponId
      ? ` I also forged your reward into the ${WEAPONS[quest.rewardWeaponId].name}—press [F] to strike enemies and [Q] to cycle weapons!`
      : '';
    const spyglassNote =
      questId === 'lost_lenses'
        ? ' Your corner minimap now reveals hidden Tide Shells and Quest Items across all 12 islands!'
        : '';
    return {
      id: nodeId,
      speakerId: npcId,
      text: `Splendid work completing "${quest.title}", Pip! Reward: ${quest.rewardNote}.${weaponNote}${spyglassNote}`,
      choices: [
        { label: 'Anything else?', nextNodeId: 'root' },
        { label: 'Happy to help!', action: { type: 'close' } },
      ],
    };
  }

  if (nodeId.startsWith('quest_offer_')) {
    const questId = nodeId.replace('quest_offer_', '') as SideQuestId;
    const quest = SIDE_QUESTS[questId];
    return {
      id: nodeId,
      speakerId: npcId,
      text: `[${quest.category}] ${quest.title}: ${quest.summary} Reward: ${quest.rewardNote}. Will you accept?`,
      choices: [
        { label: `Accept "${quest.title}"`, action: { type: 'accept_quest', questId } },
        { label: 'Maybe later', nextNodeId: 'root' },
      ],
    };
  }

  if (nodeId.startsWith('quest_accepted_')) {
    const questId = nodeId.replace('quest_accepted_', '') as SideQuestId;
    const quest = SIDE_QUESTS[questId];
    return {
      id: nodeId,
      speakerId: npcId,
      text: `Marked "${quest.title}" in your Harbor Keeper’s Log [J]! Return to me once you finish.`,
      choices: [{ label: 'I am on it!', action: { type: 'close' } }],
    };
  }

  if (nodeId.startsWith('quest_progress_')) {
    const questId = nodeId.replace('quest_progress_', '') as SideQuestId;
    const quest = SIDE_QUESTS[questId];
    const prog = getSideQuestProgress(save, questId);
    return {
      id: nodeId,
      speakerId: npcId,
      text: `You are at ${prog} of ${quest.targetCount} for "${quest.title}". ${quest.summary}`,
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'I will keep going.', action: { type: 'close' } },
      ],
    };
  }

  switch (npcId) {
    case 'orin':
      return buildOrinDialogue(save, nodeId);
    case 'barnaby':
      return buildBarnabyDialogue(save, nodeId);
    case 'mira':
      return buildMiraDialogue(save, nodeId);
    case 'taro':
      return buildTaroDialogue(save, nodeId);
    case 'nyx':
      return buildNyxDialogue(save, nodeId);
    case 'flora':
      return buildFloraDialogue(save, nodeId);
    case 'kael':
      return buildKaelDialogue(save, nodeId);
    case 'veyra':
      return buildVeyraDialogue(save, nodeId);
    case 'soren':
      return buildSorenDialogue(save, nodeId);
    case 'vane':
      return buildVaneDialogue(save, nodeId);
  }
}

function buildOrinDialogue(save: SaveData, nodeId: string): DialogueNode {
  const shardCount = countCollectedShards(save);

  if (nodeId === 'lore') {
    return {
      id: 'lore',
      speakerId: 'orin',
      text: `Our archipelago spans 12 islands! Walk across the North, West, and East bridges for free, ride our Ferry Boat (1–5 Shells) across the waves to outer and far isolated reaches, or charter the fast Sky-Chopper [H] (${HELICOPTER_CHARTER_COST} Shells) to soar directly over islands at nearly 4× boat speed. Beware Eclipse monsters—if you lose all 3 hearts, your campaign is lost!`,
      choices: [
        { label: 'Open Armory & Gear Shop', nextNodeId: 'upgrades' },
        { label: 'Open Ferry Charter', action: { type: 'open_transit', mode: 'boat' } },
        { label: 'I will be careful.', action: { type: 'close' } },
      ],
    };
  }

  if (nodeId === 'upgrades') {
    const harpoon = WEAPONS.coral_harpoon;
    const sandals = UPGRADE_CATALOG.swift_sandals;
    const charm = UPGRADE_CATALOG.lantern_charm;
    const choices: DialogueChoice[] = [];

    if (!save.weapons.coral_harpoon) {
      choices.push({
        label: `Forge ${harpoon.name} Weapon (${harpoon.shellCost} Shells)`,
        action: { type: 'buy_weapon', weaponId: 'coral_harpoon', cost: harpoon.shellCost ?? 4 },
        requiresShells: harpoon.shellCost,
        disabledReason: `Need ${harpoon.shellCost} Shells (you have ${save.shells})`,
      });
    }
    if (!save.upgrades.swift_sandals) {
      choices.push({
        label: `Buy ${sandals.name} + Gale-Kick Boots (${sandals.cost} Shells)`,
        action: { type: 'buy_upgrade', upgradeId: 'swift_sandals', cost: sandals.cost },
        requiresShells: sandals.cost,
        disabledReason: `Need ${sandals.cost} Shells (you have ${save.shells})`,
      });
    }
    if (!save.upgrades.lantern_charm) {
      choices.push({
        label: `Buy ${charm.name} + Solar Flare Rod (${charm.cost} Shells)`,
        action: { type: 'buy_upgrade', upgradeId: 'lantern_charm', cost: charm.cost },
        requiresShells: charm.cost,
        disabledReason: `Need ${charm.cost} Shells (you have ${save.shells})`,
      });
    }

    const intro =
      choices.length === 0
        ? 'You already carry every weapon and relic in my Armory! Complete outer-island quests to forge the Brass Cutlass, Briar-Glass Scythe, Echo Bell-Hammer, and Sun-Beam Prism.'
        : `You have ${save.shells} Tide Shells. Every item I craft doubles as a real weapon ([F] to strike, [Q] to switch)—and each Sunshard you restore boosts weapon speed & crits!`;

    choices.push({ label: 'Back', nextNodeId: 'root' });
    choices.push({ label: 'Farewell', action: { type: 'close' } });

    return { id: 'upgrades', speakerId: 'orin', text: intro, choices };
  }

  if (nodeId === 'purchased') {
    return {
      id: 'purchased',
      speakerId: 'orin',
      text: 'Forged and ready, Pip! Press [F] (or click) to strike patrolling monsters and [Q] to cycle weapons. Respect their red lunge windup—perishing wipes the whole campaign!',
      choices: [
        { label: 'Browse more gear', nextNodeId: 'upgrades' },
        { label: 'Thanks, Elder Orin!', action: { type: 'close' } },
      ],
    };
  }

  const choices: DialogueChoice[] = [];
  let text: string;

  if (save.lighthouseLit) {
    text =
      'Behold that radiant dawn beam across all 12 islands! You restored all 8 Sunshards and kept Sundial Harbor safe. Keep hunting quests or perfecting records anytime!';
    choices.push({ label: 'Celebrate the Relighting again', action: { type: 'relight_lighthouse' } });
  } else if (shardCount === TOTAL_SHARDS) {
    text =
      'All 8 Sunshards are blazing in your satchel! Step up to the pedestal with me—let us relight the Great Tide Lantern!';
    choices.push({ label: 'Relight the Great Lighthouse!', action: { type: 'relight_lighthouse' } });
  } else {
    const healNote =
      save.playerHearts < save.maxHearts
        ? ' I tended your wounds back to full 3 Hearts here in the sanctuary.'
        : '';
    text =
      shardCount === 0
        ? `Pip! The eclipse scattered all 8 Sunshards across our 12-island archipelago—and dark creatures now prowl the outer shores! Avoid them while unarmed or forge a weapon here first.${healNote}`
        : `Well done—${shardCount} of ${TOTAL_SHARDS} Sunshards restored! Each shard attunes your weapons with greater speed and Sun-Crit power.${healNote}`;
    choices.push({ label: 'Archipelago Routes & Danger Briefing', nextNodeId: 'lore' });
  }

  appendSideQuestChoices(choices, 'orin', save, 'harbor_letters');
  choices.push({ label: 'Armory: Forge Weapons & Keeper Gear', nextNodeId: 'upgrades' });
  choices.push({ label: 'Farewell, Elder Orin.', action: { type: 'close' } });

  return { id: 'root', speakerId: 'orin', text, choices };
}

function buildBarnabyDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.tide;
  const best = save.miniGameBestScores.fishing;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'barnaby',
      text: 'Wait for the gold BITE splash, hit Space to hook, then tap or hold Space to keep the glowing fish inside the amber reel bar. Catch 3 fish to earn the Tide Sunshard!',
      choices: [
        { label: 'Cast the Tide-Line!', action: { type: 'start_minigame', miniGameId: 'fishing' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Fish Again (Best: ${best} pts)` : 'Play Tide-Line Fishing',
      action: { type: 'start_minigame', miniGameId: 'fishing' },
    },
    { label: 'How do I fish?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'barnaby', save);
  choices.push({ label: 'See you later, Captain.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'barnaby',
    text: hasShard
      ? `Glad you braved the Ferry to Angler’s Atoll, Pip! Care to reel in more Tide Shells? Record: ${best} pts.`
      : 'Ahoy, Pip! A Fog Drifter has been stalking the east edge of Angler’s Atoll, and a lantern-fish swallowed my Tide Sunshard. Help me reel in 3 catches!',
    choices,
  };
}

function buildMiraDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.brass;
  const best = save.miniGameBestScores.clockwork;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'mira',
      text: 'Three brass gear rings spin around the sundial. Press Space or Click when the glowing brass tooth reaches the golden notch at 12 o’clock!',
      choices: [
        { label: 'Align the Sundial!', action: { type: 'start_minigame', miniGameId: 'clockwork' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Tune Gears Again (Best: ${best} pts)` : 'Play Sundial Alignment',
      action: { type: 'start_minigame', miniGameId: 'clockwork' },
    },
    { label: 'Explain the mechanism', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'mira', save, 'grandmaster_trial');
  choices.push({ label: 'Catch you soon, Mira.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'mira',
    text: hasShard
      ? `Clockwork Isle is ticking like silk, Pip! Fancy challenging my Artisan High-Score Trial or beating ${best} pts?`
      : 'Watch the west yard—a Gear-Shade Wraith lurks past my workshop! Help me lock all three brass rings and the Brass Sunshard is yours.',
    choices,
  };
}

function buildTaroDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.hearth;
  const best = save.miniGameBestScores.bakery;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'taro',
      text: 'Watch the warm ingredient sequence light up (Honey, Berry, Sea-Salt, Ginger), then repeat it with keys 1–4 or clicks across 3 rounds!',
      choices: [
        { label: 'Start Baking!', action: { type: 'start_minigame', miniGameId: 'bakery' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Bake More Loaves (Best: ${best} pts)` : 'Play Hearth Recipe Match',
      action: { type: 'start_minigame', miniGameId: 'bakery' },
    },
    { label: 'How does the recipe work?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'taro', save);
  choices.push({ label: 'Smells delicious, Taro!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'taro',
    text: hasShard
      ? `Welcome back across the East Bridge, Pip! Bake another batch for extra Ferry Shells anytime. Record: ${best} pts.`
      : 'A Cinder Wraith spooked my pantry on Hearthstone Isle! Match 3 pastry sequences with me and I will gift you the Hearth Sunshard.',
    choices,
  };
}

function buildNyxDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.star;
  const best = save.miniGameBestScores.meteor;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'nyx',
      text: 'Steer your starlight basket with Left/Right (A/D) to catch 12 golden Falling Stars while dodging purple Eclipse Wisps!',
      choices: [
        { label: 'Catch Falling Stars!', action: { type: 'start_minigame', miniGameId: 'meteor' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Stargaze Again (Best: ${best} pts)` : 'Play Meteor Drift Catcher',
      action: { type: 'start_minigame', miniGameId: 'meteor' },
    },
    { label: 'How does star-catching work?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'nyx', save, 'lost_lenses');
  choices.push({ label: 'Clear skies, Nyx.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'nyx',
    text: hasShard
      ? `Observatory Crag gleams bright tonight! Recover my 3 Brass Lenses and I will forge you the armor-piercing Sun-Beam Prism.`
      : 'Welcome to Observatory Crag! Catch 12 falling stars with me to condense the Star Sunshard—and ask about my Lost Brass Lenses to craft a prism weapon.',
    choices,
  };
}

function buildFloraDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.grove;
  const best = save.miniGameBestScores.garden;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'flora',
      text: 'Click or press 1–9 on glowing emerald Dew-Blooms across the 3x3 greenhouse grid before they wilt, and avoid prickly Shadow Briars! Tend 10 blooms to win.',
      choices: [
        { label: 'Tend the Dew-Blooms!', action: { type: 'start_minigame', miniGameId: 'garden' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Tend Greenhouse Again (Best: ${best} pts)` : 'Play Dew-Bloom Tending',
      action: { type: 'start_minigame', miniGameId: 'garden' },
    },
    { label: 'How do I tend blooms?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'flora', save, 'sea_glass');
  choices.push({ label: 'Keep blooming, Flora!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'flora',
    text: hasShard
      ? `Botanical Isle is thriving! Bring me 4 emerald Sea-Glass shards and I will shape them into the sweeping Briar-Glass Scythe.`
      : 'Watch out for the armored Tide-Husk Crab near the west planters! Help me tend 10 Dew-Blooms for the Grove Sunshard.',
    choices,
  };
}

function buildKaelDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.forge;
  const best = save.miniGameBestScores.forge;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'kael',
      text: 'Watch the glowing hammer spark sweep back and forth across the hot bronze bar. Press Space or Click inside the bright amber sweet-spot 5 times!',
      choices: [
        { label: 'Strike the Anvil!', action: { type: 'start_minigame', miniGameId: 'forge' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Temper Bells Again (Best: ${best} pts)` : 'Play Anvil Bell Tempering',
      action: { type: 'start_minigame', miniGameId: 'forge' },
    },
    { label: 'How do I forge?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'kael', save, 'corsair_hunt');
  choices.push({ label: 'Stay fiery, Kael!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'kael',
    text: hasShard
      ? `Good steel and steady hands on Tideforge Isle! Ready to take my bounty on the Dread Corsair over on Stormwatch Reef?`
      : 'Welcome to Tideforge Isle, apprentice! Temper 5 bell strikes on my anvil for the Forge Sunshard—and ask me about the Dread Corsair terrorizing Stormwatch Reef.',
    choices,
  };
}

function buildVeyraDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.reef;
  const best = save.miniGameBestScores.reef;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'veyra',
      text: 'Flip two nautical chart tiles at a time to pair all 6 matching maritime runes before your compass turns run out!',
      choices: [
        { label: 'Chart the Reef!', action: { type: 'start_minigame', miniGameId: 'reef' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Chart Pairs Again (Best: ${best} pts)` : 'Play Tidal Chart Pairs',
      action: { type: 'start_minigame', miniGameId: 'reef' },
    },
    { label: 'How do chart pairs work?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'veyra', save, 'archipelago_chart');
  choices.push({ label: 'Fair winds, Veyra!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'veyra',
    text: hasShard
      ? `Coral Cay’s shoals are mapped! Visit all 12 islands—including far-flung Sunken Driftwood Atoll and Solstice Spire—for my Voyager bounty of 14 Tide Shells.`
      : 'Welcome to Coral Cay! Pair all 6 nautical chart runes with me to unlock the Reef Sunshard.',
    choices,
  };
}

function buildSorenDialogue(save: SaveData, nodeId: string): DialogueNode {
  const hasShard = save.shards.echo;
  const best = save.miniGameBestScores.chimes;
  if (nodeId === 'tips') {
    return {
      id: 'tips',
      speakerId: 'soren',
      text: 'Four breeze chimes descend down four lanes. Press A/S/D/F (or 1–4 / Click) as each lantern note crosses the golden strike line! Hit 12 notes to win.',
      choices: [
        { label: 'Play the Wind-Chimes!', action: { type: 'start_minigame', miniGameId: 'chimes' } },
        { label: 'Back', nextNodeId: 'root' },
      ],
    };
  }
  const choices: DialogueChoice[] = [
    {
      label: hasShard ? `Play Encore (Best: ${best} pts)` : 'Play Lantern Wind-Chime',
      action: { type: 'start_minigame', miniGameId: 'chimes' },
    },
    { label: 'How do the chimes play?', nextNodeId: 'tips' },
  ];
  appendSideQuestChoices(choices, 'soren', save, 'driftwood_song');
  choices.push({ label: 'Play on, Soren!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'soren',
    text: hasShard
      ? `Pavilion Islet sings again! Bring me 3 Driftwood Tuning Keys and I will craft the armor-crushing Echo Bell-Hammer.`
      : 'Crossed the North Bridge safely? Watch that Eclipse Wraith on the northeast lawn! Perform 12 wind-chime notes with me for the Echo Sunshard.',
    choices,
  };
}

function buildVaneDialogue(save: SaveData, nodeId: string): DialogueNode {
  if (nodeId === 'combat_tips') {
    return {
      id: 'combat_tips',
      speakerId: 'vane',
      text: 'Every Eclipse creature flashes CRIMSON right before lunging—sidestep perpendicular, then counter-strike with [F]! Armored Crabs and the Dread Corsair resist light pokes; bring the Echo Bell-Hammer, Sun-Beam Prism, or high Sunshard attunement!',
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'Got it, Warden!', action: { type: 'close' } },
      ],
    };
  }

  const bossDead = save.defeatedEnemyIds.includes('boss_dread_corsair');
  const choices: DialogueChoice[] = [
    { label: 'Combat Survival Tactics', nextNodeId: 'combat_tips' },
  ];
  appendSideQuestChoices(choices, 'vane', save, 'eclipse_bounty');
  choices.push({ label: 'Charter Ferry Boat', action: { type: 'open_transit', mode: 'boat' } });
  choices.push({ label: 'Stay vigilant, Warden.', action: { type: 'close' } });

  return {
    id: 'root',
    speakerId: 'vane',
    text: bossDead
      ? 'By the brass tides—you actually felled the Dread Corsair on Stormwatch Reef! You are a true Guardian of the Archipelago, Pip.'
      : 'Halt, traveler! You stand on Stormwatch Reef—the deadliest of the 9 outer islands. The armored Dread Corsair stalks just east of here and strikes for TWO full hearts. Come armed or stay clear!',
    choices,
  };
}

export function buildPedestalDialogue(save: SaveData): DialogueNode {
  const count = countCollectedShards(save);
  if (save.lighthouseLit) {
    return {
      id: 'pedestal_lit',
      speakerId: 'orin',
      text: 'All 8 Sunshards—Tide, Brass, Hearth, Star, Grove, Forge, Reef, and Echo—blaze inside the Great Tide Lantern across all 12 islands!',
      choices: [
        { label: 'Admire the Dawn Ceremony', action: { type: 'relight_lighthouse' } },
        { label: 'Step back', action: { type: 'close' } },
      ],
    };
  }
  if (count === TOTAL_SHARDS) {
    return {
      id: 'pedestal_ready',
      speakerId: 'orin',
      text: 'All 8 Sunshard sockets are humming! Place the 8 Sunshards into the Great Pedestal to ignite the Lighthouse?',
      choices: [
        { label: 'Ignite the Great Lighthouse!', action: { type: 'relight_lighthouse' } },
        { label: 'Not yet', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'pedestal_waiting',
    speakerId: 'orin',
    text: `The Great Pedestal holds ${count} of ${TOTAL_SHARDS} Sunshards. Cross bridges, ferries, and helicopter routes across the archipelago to recover the remaining ${TOTAL_SHARDS - count}!`,
    choices: [{ label: 'Back to exploring', action: { type: 'close' } }],
  };
}

export function buildSignpostDialogue(): DialogueNode {
  return {
    id: 'signpost',
    speakerId: 'orin',
    text: 'SUNDIAL ARCHIPELAGO (12 ISLANDS) — BRIDGES: Pavilion, Clockwork, Hearthstone. FERRY BOAT: Sails across open water to outer & far isolated isles (1–5 Shells). SKY-CHOPPER [H]: 12 Shells — flies straight over land nearly 4× faster!',
    choices: [
      { label: 'Open Ferry Charter', action: { type: 'open_transit', mode: 'boat' } },
      { label: 'Open Helicopter Charter (12 Shells)', action: { type: 'open_transit', mode: 'helicopter' } },
      { label: 'Close Signpost', action: { type: 'close' } },
    ],
  };
}
