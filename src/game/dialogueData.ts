import { DialogueChoice, DialogueNode, NpcId, SaveData, SideQuestId } from './types';
import {
  HELICOPTER_CHARTER_COST,
  LETTER_RECIPIENTS,
  SIDE_QUESTS,
  TOTAL_ISLANDS,
  TOTAL_SHARDS,
  TOTAL_SIDE_QUESTS,
  UPGRADE_CATALOG,
  WEAPONS,
} from './worldData';
import {
  areAllSideQuestsCompleted,
  countCollectedShards,
  countCompletedSideQuests,
  getSideQuestProgress,
  isSideQuestReadyToTurnIn,
} from './storage';

function appendSideQuestChoices(
  choices: DialogueChoice[],
  npcId: NpcId,
  save: SaveData,
  questIds: SideQuestId[] = []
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

  // Sort ready-to-turn-in first, then available, then in-progress trackers
  const readyIds: SideQuestId[] = [];
  const availIds: SideQuestId[] = [];
  const activeIds: SideQuestId[] = [];

  for (const qId of questIds) {
    const status = save.sideQuests[qId];
    if (status === 'completed') continue;
    if (isSideQuestReadyToTurnIn(save, qId)) readyIds.push(qId);
    else if (status === 'available') availIds.push(qId);
    else if (status === 'active') activeIds.push(qId);
  }

  for (const qId of readyIds) {
    const quest = SIDE_QUESTS[qId];
    choices.push({
      label: `Turn in: ${quest.title} (${quest.rewardNote})`,
      action: { type: 'complete_quest', questId: qId },
    });
  }

  for (const qId of availIds) {
    const quest = SIDE_QUESTS[qId];
    choices.push({
      label: `Quest (${quest.category}): ${quest.title}`,
      nextNodeId: `quest_offer_${qId}`,
    });
  }

  for (const qId of activeIds) {
    const quest = SIDE_QUESTS[qId];
    const prog = getSideQuestProgress(save, qId);
    choices.push({
      label: `Progress: ${quest.title} (${prog}/${quest.targetCount})`,
      nextNodeId: `quest_progress_${qId}`,
    });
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
        ? ` Your corner minimap now reveals hidden Tide Shells and Quest Items across all ${TOTAL_ISLANDS} islands!`
        : '';
    const completedCount = countCompletedSideQuests(save);
    const finishHint =
      save.lighthouseLit && completedCount >= TOTAL_SIDE_QUESTS
        ? ' That was the very last archipelago quest—return to Elder Orin on Sundial Isle to finish your grand journey!'
        : '';
    return {
      id: nodeId,
      speakerId: npcId,
      text: `Splendid work completing "${quest.title}", Pip! Reward: ${quest.rewardNote}.${weaponNote}${spyglassNote}${finishHint}`,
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
      text: `${quest.category} — ${quest.title}: ${quest.summary} Reward: ${quest.rewardNote}. Will you accept?`,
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
      choices: [
        { label: 'Anything else?', nextNodeId: 'root' },
        { label: 'I am on it!', action: { type: 'close' } },
      ],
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
    // 6 Pure-Lore Townsfolk (zero practical value — greetings & folklore only!)
    case 'pippin':
      return buildPippinDialogue(nodeId);
    case 'marta':
      return buildMartaDialogue(nodeId);
    case 'gulliver':
      return buildGulliverDialogue(nodeId);
    case 'cora':
      return buildCoraDialogue(nodeId);
    case 'bram':
      return buildBramDialogue(nodeId);
    case 'zelda':
      return buildZeldaDialogue(nodeId);
  }
}

function buildOrinDialogue(save: SaveData, nodeId: string): DialogueNode {
  const shardCount = countCollectedShards(save);
  const completedQuests = countCompletedSideQuests(save);
  const remainingQuests = Math.max(0, TOTAL_SIDE_QUESTS - completedQuests);
  const allQuestsDone = areAllSideQuestsCompleted(save);

  if (nodeId === 'lighthouse_lit_more_quests') {
    return {
      id: 'lighthouse_lit_more_quests',
      speakerId: 'orin',
      text: `Huzzah! Congratulations, Pip—you relit the Great Lighthouse across all ${TOTAL_ISLANDS} islands! Yet our work is not finished: ${remainingQuests} of ${TOTAL_SIDE_QUESTS} archipelago quests still remain unsolved in your Keeper’s Log [J]. Come back to me once you have completed ALL 8 Sunshards AND every single quest to truly finish your journey!`,
      choices: [
        { label: 'I will solve every remaining quest!', action: { type: 'close' } },
        { label: 'Talk more with Elder Orin', nextNodeId: 'root' },
      ],
    };
  }

  if (nodeId === 'lore') {
    return {
      id: 'lore',
      speakerId: 'orin',
      text: `Our archipelago spans ${TOTAL_ISLANDS} islands, including 6 distant deep-sea reaches—and an astonishing 65-tile bridge far to the south linking Lantern’s Edge and Horizon End! Walk the 3 central bridges free, sail the Ferry (1–5 Shells), or charter the fast Sky-Chopper [H] (${HELICOPTER_CHARTER_COST} Shells). Remember: relighting the Lighthouse is only half the legend—our tale truly concludes when you return with all ${TOTAL_SHARDS} Sunshards AND all ${TOTAL_SIDE_QUESTS} quests completed!`,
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

  if (save.lighthouseLit && allQuestsDone) {
    text = `Magnificent, Pip! The Great Lighthouse blazes across all ${TOTAL_ISLANDS} islands AND you solved every single one of our ${TOTAL_SIDE_QUESTS} archipelago quests! Step forward and let Sundial Harbor crown you Grand Keeper of the Dawn!`;
    choices.push({
      label: 'Complete the Journey & Celebrate the True Ending!',
      action: { type: 'finish_campaign' },
    });
  } else if (save.lighthouseLit) {
    text = `Congratulations again on relighting the Great Lighthouse, Pip! The dawn beam warms all ${TOTAL_ISLANDS} islands—yet ${remainingQuests} of ${TOTAL_SIDE_QUESTS} quests still await in your Keeper’s Log [J]. Finish every remaining quest and return to me to complete your legend!`;
    choices.push({ label: 'Archipelago Routes & Quest Briefing', nextNodeId: 'lore' });
  } else if (shardCount === TOTAL_SHARDS) {
    text = allQuestsDone
      ? `All ${TOTAL_SHARDS} Sunshards are blazing in your satchel AND all ${TOTAL_SIDE_QUESTS} quests are complete! Let us relight the Great Tide Lantern right now!`
      : `All ${TOTAL_SHARDS} Sunshards are blazing in your satchel! Let us relight the Great Tide Lantern—though remember, ${remainingQuests} archipelago quests still await before your journey truly finishes!`;
    choices.push({ label: 'Relight the Great Lighthouse!', action: { type: 'relight_lighthouse' } });
  } else {
    const healNote =
      save.playerHearts < save.maxHearts
        ? ' I tended your wounds back to full 3 Hearts here in the sanctuary.'
        : '';
    text =
      shardCount === 0
        ? `Pip! The eclipse scattered all ${TOTAL_SHARDS} Sunshards across our ${TOTAL_ISLANDS}-island archipelago—and dark creatures now prowl the outer shores! Avoid them while unarmed or forge a weapon here first.${healNote}`
        : `Well done—${shardCount} of ${TOTAL_SHARDS} Sunshards restored and ${completedQuests}/${TOTAL_SIDE_QUESTS} quests solved! Each shard attunes your weapons with greater speed and Sun-Crit power.${healNote}`;
    choices.push({ label: 'Archipelago Routes & Danger Briefing', nextNodeId: 'lore' });
  }

  appendSideQuestChoices(choices, 'orin', save, ['harbor_letters', 'sanctuary_outfitter']);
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
  appendSideQuestChoices(choices, 'barnaby', save, ['sea_voyager']);
  choices.push({ label: 'See you later, Captain.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'barnaby',
    text: hasShard
      ? `Glad you braved the Ferry to Angler’s Atoll, Pip! Care to reel in more Tide Shells or log a few ferry crossings for me? Record: ${best} pts.`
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
  appendSideQuestChoices(choices, 'mira', save, ['grandmaster_trial', 'master_artisan']);
  choices.push({ label: 'Catch you soon, Mira.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'mira',
    text: hasShard
      ? `Clockwork Isle is ticking like silk, Pip! Fancy tackling my Artisan High-Score Trial or Eightfold Guild Master challenge? Record: ${best} pts.`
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
  appendSideQuestChoices(choices, 'taro', save, ['harbor_socialite', 'ace_record_breaker']);
  choices.push({ label: 'Smells delicious, Taro!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'taro',
    text: hasShard
      ? `Welcome back across the East Bridge, Pip! Bake another batch or ask about my Harbor Festival Record & Community quests. Record: ${best} pts.`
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
  appendSideQuestChoices(choices, 'nyx', save, ['lost_lenses', 'far_reaches_scout']);
  choices.push({ label: 'Clear skies, Nyx.', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'nyx',
    text: hasShard
      ? `Observatory Crag gleams bright tonight! Recover my 3 Brass Lenses for the Sun-Beam Prism—or chart all 6 Far Isolated Deep-Sea Reaches for my horizon survey!`
      : 'Welcome to Observatory Crag! Catch 12 falling stars with me to condense the Star Sunshard—and ask about my Lost Brass Lenses and Deep-Sea Horizon Scout quest.',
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
  appendSideQuestChoices(choices, 'flora', save, ['sea_glass', 'shell_forager']);
  choices.push({ label: 'Keep blooming, Flora!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'flora',
    text: hasShard
      ? `Botanical Isle is thriving! Bring me 4 emerald Sea-Glass shards for the Briar-Glass Scythe—or try my Low-Tide Beachcomber challenge!`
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
  appendSideQuestChoices(choices, 'kael', save, [
    'corsair_hunt',
    'iron_armored_bane',
    'armory_collector',
  ]);
  choices.push({ label: 'Stay fiery, Kael!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'kael',
    text: hasShard
      ? `Good steel and steady hands on Tideforge Isle! Take on my Dread Corsair bounty, Shell-Cracker’s Oath, or Keeper’s Arsenal quest.`
      : 'Welcome to Tideforge Isle, apprentice! Temper 5 bell strikes on my anvil for the Forge Sunshard—and ask about my heavy combat & armory quests.',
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
  appendSideQuestChoices(choices, 'veyra', save, ['archipelago_chart', 'long_bridge_walk']);
  choices.push({ label: 'Fair winds, Veyra!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'veyra',
    text: hasShard
      ? `Coral Cay’s shoals are mapped! Chart all ${TOTAL_ISLANDS} islands—and hike the astonishing 65-tile Great Southern Causeway connecting Lantern’s Edge and Horizon End!`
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
  appendSideQuestChoices(choices, 'soren', save, ['driftwood_song', 'folklore_listener']);
  choices.push({ label: 'Play on, Soren!', action: { type: 'close' } });
  return {
    id: 'root',
    speakerId: 'soren',
    text: hasShard
      ? `Pavilion Islet sings again! Bring me 3 Driftwood Tuning Keys for the Echo Bell-Hammer—or go listen to the archipelago’s colorful lore storytellers!`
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
  appendSideQuestChoices(choices, 'vane', save, ['eclipse_bounty', 'sky_ace']);
  choices.push({ label: 'Charter Ferry Boat', action: { type: 'open_transit', mode: 'boat' } });
  choices.push({ label: 'Stay vigilant, Warden.', action: { type: 'close' } });

  return {
    id: 'root',
    speakerId: 'vane',
    text: bossDead
      ? 'By the brass tides—you actually felled the Dread Corsair on Stormwatch Reef! You are a true Guardian of the Archipelago, Pip.'
      : 'Halt, traveler! You stand on Stormwatch Reef—the deadliest bastion near Sundial Isle. The armored Dread Corsair stalks just east of here and strikes for TWO full hearts. Come armed or stay clear!',
    choices,
  };
}

// =========================================================================
// 6 PURE-LORE TOWNSFOLK & WAYFARERS (Zero practical value — greetings & lore only!)
// =========================================================================

function buildPippinDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'whale') {
    return {
      id: 'whale',
      speakerId: 'pippin',
      text: 'Back in ’42, a whale the size of Clockwork Isle surfaced right off Sundial Pier, mistook the Great Lighthouse for a birthday candle, sneezed saltwater over the whole plaza, and swam off humming in B-flat! Nobody believes me—except the gulls.',
      choices: [
        { label: 'Tell me about the long southern bridge!', nextNodeId: 'bridge' },
        { label: 'Ha! Good seeing you, Pete.', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'bridge') {
    return {
      id: 'bridge',
      speakerId: 'pippin',
      text: 'Way down south past Angler’s Atoll sit Lantern’s Edge and Horizon End, joined by an absurdly long 65-tile timber viaduct! Two old rivals built it just so they could argue over tea without getting their slippers wet.',
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'What a tale! Bye, Pete.', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'pippin',
    text: 'Ahoy there, Pip! Don’t mind old Barnacle Pete—I’ve got nothing to sell and no chores to dump on your boots. Just enjoying the salt breeze and remembering the old sea legends!',
    choices: [
      { label: 'Tell me about the Giant Harbor Whale', nextNodeId: 'whale' },
      { label: 'What’s the story behind the Great Southern Causeway?', nextNodeId: 'bridge' },
      { label: 'Just saying hello, Pete!', action: { type: 'close' } },
    ],
  };
}

function buildMartaDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'gossip') {
    return {
      id: 'gossip',
      speakerId: 'marta',
      text: 'Between you and me, dearie: Mira names every single brass gear in her workshop—yesterday she spent twenty minutes apologizing to "Sir Reginald the Third" for oiling him late. And Chef Taro still tries to season scones with sea-mist!',
      choices: [
        { label: 'Any tips on staying cozy?', nextNodeId: 'tea' },
        { label: 'Haha, thank you Auntie Marta!', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'tea') {
    return {
      id: 'tea',
      speakerId: 'marta',
      text: 'Always wear dry socks before crossing a timber bridge, never argue with a pelican carrying a crab, and wave whenever you pass the sundial fountain. Works wonders for the spirit!',
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'Lovely advice, see you soon!', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'marta',
    text: 'Well hello, Pip! Look at you dashing around Sundial Plaza like a proper young Keeper. No errands from me, sweetheart—just stopping to wish you calm seas and warm tea!',
    choices: [
      { label: 'Any neighborhood harbor gossip?', nextNodeId: 'gossip' },
      { label: 'Share some Auntie Marta wisdom', nextNodeId: 'tea' },
      { label: 'Good day, Auntie Marta!', action: { type: 'close' } },
    ],
  };
}

function buildGulliverDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'score') {
    return {
      id: 'score',
      speakerId: 'gulliver',
      text: 'See that herring gull banking over the North Bridge? Crisp wingtip angle, effortless thermal glide—solid 8.5 out of 10! Lost a point and a half for eyeing Chef Taro’s bakery chimney too greedily.',
      choices: [
        { label: 'Why watch gulls on Pavilion Islet?', nextNodeId: 'why' },
        { label: 'Carry on, Milo!', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'why') {
    return {
      id: 'why',
      speakerId: 'gulliver',
      text: 'Soren’s wind-chimes make the gulls fly in little figure-eights! Some folks chase Sunshards or treasure; I am perfectly content grading seabird choreography.',
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'Enjoy the show!', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'gulliver',
    text: 'Shh—look up! Morning, Pip! I am Milo, self-appointed Chief Critic of Archipelago Seagull Aerobatics. No quests here, friend, just fine feathered flight!',
    choices: [
      { label: 'How are the gulls flying today?', nextNodeId: 'score' },
      { label: 'Why Pavilion Islet?', nextNodeId: 'why' },
      { label: 'Happy gull-watching!', action: { type: 'close' } },
    ],
  };
}

function buildCoraDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'record') {
    return {
      id: 'record',
      speakerId: 'cora',
      text: 'Seventeen skips! Flat indigo slate, flicked right past Barnaby’s cedar pier at slack tide. I swear on my boots a dolphin bobbed up on bounce eighteen and flicked a pebble right back onto the sand!',
      choices: [
        { label: 'Ever skip a stone to another island?', nextNodeId: 'horizon' },
        { label: 'Legend! See you around, Cora.', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'horizon') {
    return {
      id: 'horizon',
      speakerId: 'cora',
      text: 'Almost reached Lantern’s Edge to the south once—well, alright, maybe two hundred yards short. My arm still remembers trying!',
      choices: [
        { label: 'Back', nextNodeId: 'root' },
        { label: 'Keep skipping, Cora!', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'cora',
    text: 'Heya, Pip! Watch your step—that’s my prized pile of flat skipping stones! I’m just daydreaming by the tide pools, no chores or trade goods here.',
    choices: [
      { label: 'What’s your stone-skipping record?', nextNodeId: 'record' },
      { label: 'Can you see the far southern isles?', nextNodeId: 'horizon' },
      { label: 'Nice meeting you, Cora!', action: { type: 'close' } },
    ],
  };
}

function buildBramDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'haiku') {
    return {
      id: 'haiku',
      speakerId: 'bram',
      text: '"Sixty-five planks stretch / Salt wind sings beneath my boots / Both shores fade in mist." ...Hmm, maybe "mist" should be "foam"? Ah, the burden of mid-ocean poetry!',
      choices: [
        { label: 'How long have you lived on this bridge?', nextNodeId: 'why' },
        { label: 'Bravo, Bridge-Poet Bram!', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'why') {
    return {
      id: 'why',
      speakerId: 'bram',
      text: 'Halfway between Lantern’s Edge and Horizon End, neither island can ask me to sweep their cobbles! It is the quietest balcony in the entire Sundial Sea. Walk in peace, traveler.',
      choices: [
        { label: 'Recite your haiku again', nextNodeId: 'haiku' },
        { label: 'Farewell, Bram!', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'bram',
    text: 'Whoa—another actual pair of footsteps on the Great Southern Causeway! Greetings, Pip! I am Bram. I hold neither gold nor tasks—only sea air and overly dramatic bridge haikus.',
    choices: [
      { label: 'Read me your latest bridge haiku', nextNodeId: 'haiku' },
      { label: 'Why stand right in the middle of the ocean?', nextNodeId: 'why' },
      { label: 'Safe verses, Bram!', action: { type: 'close' } },
    ],
  };
}

function buildZeldaDialogue(nodeId: string): DialogueNode {
  if (nodeId === 'spoons') {
    return {
      id: 'spoons',
      speakerId: 'zelda',
      text: 'Four hundred and twelve driftwood spoons washed ashore on Mirage Shoals since the last comet! Each one has its own personality. My favorite looks suspiciously like Elder Orin’s left eyebrow.',
      choices: [
        { label: 'Don’t you get lonely way out here?', nextNodeId: 'lonely' },
        { label: 'Truly inspiring, Mossback!', action: { type: 'close' } },
      ],
    };
  }
  if (nodeId === 'lonely') {
    return {
      id: 'lonely',
      speakerId: 'zelda',
      text: 'Lonely? Never! The hermit crabs throw fierce debate nights every Tuesday, and once a year a lost Sky-Chopper zooms overhead waving its landing lights. Good to see a friendly face though, Pip!',
      choices: [
        { label: 'Tell me about your spoon collection', nextNodeId: 'spoons' },
        { label: 'Peaceful tides, Hermit Mossback!', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'root',
    speakerId: 'zelda',
    text: 'Well polish my driftwood—a visitor all the way out on far northwest Mirage Shoals! Welcome, welcome! I am Hermit Mossback. I have zero quests and nothing useful whatsoever—just a hearty greeting from the edge of the map!',
    choices: [
      { label: 'What do you do way out here?', nextNodeId: 'spoons' },
      { label: 'Isn’t Mirage Shoals lonely?', nextNodeId: 'lonely' },
      { label: 'Glad I sailed out to say hi!', action: { type: 'close' } },
    ],
  };
}

export function buildPedestalDialogue(save: SaveData): DialogueNode {
  const count = countCollectedShards(save);
  const completedQuests = countCompletedSideQuests(save);
  const remainingQuests = Math.max(0, TOTAL_SIDE_QUESTS - completedQuests);
  const allQuestsDone = areAllSideQuestsCompleted(save);

  if (save.lighthouseLit) {
    if (allQuestsDone) {
      return {
        id: 'pedestal_lit_complete',
        speakerId: 'orin',
        text: `All ${TOTAL_SHARDS} Sunshards blaze inside the Great Tide Lantern AND every one of the ${TOTAL_SIDE_QUESTS} archipelago quests is complete! Speak with Elder Orin beside the pedestal to finish your grand journey!`,
        choices: [
          { label: 'Celebrate the True Ending with Elder Orin!', action: { type: 'finish_campaign' } },
          { label: 'Step back', action: { type: 'close' } },
        ],
      };
    }
    return {
      id: 'pedestal_lit',
      speakerId: 'orin',
      text: `All ${TOTAL_SHARDS} Sunshards—Tide, Brass, Hearth, Star, Grove, Forge, Reef, and Echo—blaze across all ${TOTAL_ISLANDS} islands! Complete the remaining ${remainingQuests} quests and return to Elder Orin to conclude your campaign.`,
      choices: [{ label: 'Back to adventuring', action: { type: 'close' } }],
    };
  }
  if (count === TOTAL_SHARDS) {
    return {
      id: 'pedestal_ready',
      speakerId: 'orin',
      text: `All ${TOTAL_SHARDS} Sunshard sockets are humming! Place the ${TOTAL_SHARDS} Sunshards into the Great Pedestal to ignite the Lighthouse?`,
      choices: [
        { label: 'Ignite the Great Lighthouse!', action: { type: 'relight_lighthouse' } },
        { label: 'Not yet', action: { type: 'close' } },
      ],
    };
  }
  return {
    id: 'pedestal_waiting',
    speakerId: 'orin',
    text: `The Great Pedestal holds ${count} of ${TOTAL_SHARDS} Sunshards. Cross bridges, ferries, and Sky-Chopper routes across all ${TOTAL_ISLANDS} islands to recover the remaining ${TOTAL_SHARDS - count}!`,
    choices: [{ label: 'Back to exploring', action: { type: 'close' } }],
  };
}

export function buildSignpostDialogue(): DialogueNode {
  return {
    id: 'signpost',
    speakerId: 'orin',
    text: `SUNDIAL ARCHIPELAGO (${TOTAL_ISLANDS} ISLANDS) — BRIDGES: Pavilion, Clockwork, Hearthstone (plus the 65-tile Great Southern Causeway far south!). FERRY BOAT: Sails open sea lanes (1–5 Shells). SKY-CHOPPER [H]: ${HELICOPTER_CHARTER_COST} Shells — flies straight over land nearly 4× faster!`,
    choices: [
      { label: 'Open Ferry Charter', action: { type: 'open_transit', mode: 'boat' } },
      {
        label: `Open Helicopter Charter (${HELICOPTER_CHARTER_COST} Shells)`,
        action: { type: 'open_transit', mode: 'helicopter' },
      },
      { label: 'Close Signpost', action: { type: 'close' } },
    ],
  };
}
