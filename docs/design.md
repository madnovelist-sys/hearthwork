# Hearthwork: game design

A settlement grows into a village, a town, a city and a metropolis, but only while you work. You are its unseen patron, the Hearthkeeper; the goals you reach earn you the power to shape its story.

The art direction lives in its own document (the Art Design Document). This file records the game design and the decisions made so far.

## Pillars

1. **Your work is the sun.** City time moves only while a focus session runs. When you stop, night falls and the city sleeps. Nothing decays, nobody dies, while you're away.
2. **Alive, not managed.** The city builds itself and lives its own lives. Your powers are nudges.
3. **Every person has a story.** Named people with families, traits, dreams, memories and graves. The Chronicle tells it.
4. **Calm while working, rich while resting.** Nothing interrupts a session. Breaks are when you read what happened and act.
5. **Kind to the worker.** Forgiving goals, no fragile streaks, no punishment for missed days.

## Decisions

| Question | Decision |
| --- | --- |
| Pace | 1 focus hour = 1 city year (360 days; a day is 10 focus seconds, a season 15 minutes). Adjustable later if it feels off. |
| Measuring work | The player chooses when founding (and can change it in Settings): **time worked** or **words written**. Either way a start/stop timer runs the city's clock. With words, Sparks and the daily goal come from the word count entered after each session, and the word field only appears in that mode. Word-count app integrations come later. |
| Platform | Desktop app first (Mac now; Windows next), built with Tauri so Android and iOS can follow from the same code. |
| Eras | Bronze to modern, following the timescale with randomness. Ages are named for the discovery or event that starts them (Age of Bronze, Age of Sail…). Art is organized into seven visual eras. An era lasts at least 42–58 years (it differs by city). Discoveries come at random intervals, about five years apart on average whatever the city's size: sometimes two in a year, sometimes nothing new for fifteen. |
| Weirdness | A slider, 0–4: Historical, Folklore, Uncanny, Mythic, Fantastical. |
| Darkness | A slider, 0–100: Gentle, Balanced, Grim. Changes avoidable deaths and how the Chronicle tells hard things. No gore at any setting. |

## A companion while you work (Mac app)

- **Menu-bar clock**: the session timer shows in the Mac menu bar, with Start/Stop there. Closing the window keeps Hearthwork running in the menu bar; the Dock icon or the menu brings it back. Stopping from the menu bar brings the window up for the end-of-session summary.
- **Pause when away**: if there's no keyboard or mouse input for a while (default 15 minutes; Settings), the session pauses at the moment you left, and on return you're asked whether to count the time away (you might have been reading or writing by hand). Time is only counted up to shortly after the last input, so nothing has to be taken back.
- **Notifications**: optional (off by default) notifications for Sparks and the daily goal, only when the window isn't in front. A paused-while-away notice is always sent if notifications are allowed.

## Goals and rewards

| Tier | Default | Reward |
| --- | --- | --- |
| Every focus minute | — | City time moves forward |
| Spark | every 20 minutes, or every 250 words when tracking words | 1 Spark, kept to spend: on Acts, on calling someone (3), or on encouraging a custom (1) |
| Daily goal | 60 minutes, or 1,000 words when tracking words | +3 Sparks, and a Fortune (one of three rare opportunities) |
| Weekly goal | 5 goal days in 7 | Later: a Wonder or a Golden Age |

## Acts (spent with Sparks)

Sparks are the only currency (Favor was folded into them; an older village's Favor came over at half). Built: **Bless** (1), **Name** a year or a baby (free: a name is the player's to give, and Sparks are for shaping the village), **Create a Settler** (3), **Send on a Quest** (2), **Inspire** (3: someone gets an idea that won't let go; knowledge gathers faster and the next discovery likely comes from their trade), **Whisper a Law** (4, +2 for each trait that makes the leader dislike it), **Raise a Prophet** (6), and in Society, **encourage or discourage a custom** (1). Acts that bring people or send them away wait for dawn (the next session start).

**Calling someone (3 Sparks)**: at any time, spend Sparks to call one of three people to the village. Each is a different story (a sealed jar, a runaway bride, a chief without a village, a foundling, a deserter, a widow whose husband may yet come home…), and each comes back years later in the Chronicle with real consequences. A story is told once, until they've all been told.

(Petitions, and the Old Stone where they were left, were removed: there was never a reason not to answer them. The hearth is the one gathering place.)

**Fortunes** (daily goal reward): three rare opportunities, pick one: a master crafter, a traveling healer, a treasure map, a bumper harvest, a master builder, a great feast, or (in a village) a free Raise a Prophet.

Planned: Matchmake, Inspire, Call a Festival, Commission, Avert Calamity, Found a Colony.

## Growth stages

| Stage | Population | Notes |
| --- | --- | --- |
| Settlement | 1–49 | Tents, round huts, mudbrick homes, fields, a well, a dock |
| Village | 50–249 | Market stalls, gathering hall, homes upgraded to mudbrick |
| Town | 250–1,999 | A charter and coat of arms (and a chance to rename), a paved square, a palisade with gates, two-storey houses, alehouses, healers, scribes, temples, guilds and guildhalls, a bridge to the far bank. The map widens from 64 to 128 tiles. |
| City | 2,000–9,999 | The map widens to 192 tiles, a second and third bridge, a bigger square. Planned: districts, factions, wonders |
| Metropolis | 10,000+ | The map widens to 256 tiles. Planned: crowd simulation at scale |

## What's simulated now (Phase 1)

- People with traits, trades, dreams, orientation, family trees and memories.
- Courtship, weddings (including same-sex couples), pregnancy, births and twins, coming of age, adoption of orphans.
- Illness, injuries at work, old age, childbirth, hunger and cold, all scaled by Darkness.
- Restless people leave on quests and return with plunder, knowledge, spouses, followers, relics or injuries, or never come back (and sometimes come back decades later).
- A self-planning settlement: homes, fields, workshops and civic buildings placed by need; footpaths worn by daily walking become the road network.
- Seasons with harvest swings, lean winters, and emigration after long hunger.
- Omens scaled by Weirdness. Everyday moments between the big events.
- Years named after their most memorable event.

### The living world

- **Day and night** follow your own clock by default (night when it's night where you are), or the city's own days (one every 15 minutes of work). People go indoors after dark and windows glow. Pausing no longer means night: when you rest, **time stands still**: people freeze mid-step, smoke hangs in the air, and the colors soften.
- **The woods run out**: each tree holds about 60 units of wood and leaves a stump when cut; woodcutters fell the nearest grown trees and walk farther as the woods thin; saplings spread from grown trees and take five years to grow. The Chronicle notices when the near woods thin and when they're gone (and when they come back).
- **Animals**: animal pens with herds of goats and sheep tended by herders (milk, cheese and wool), growing each spring, culled in hunger (never below a breeding few), raided by wolves in grim winters. Dogs and cats join families, follow their people about, grow old and die; a dog may keep vigil on its owner's grave, or pull a child from the river. Deer live in the woods in proportion to the trees, thinned by hunting. Ducks on the river, flocks of birds overhead.
- **Heirlooms**: named things with histories: swords and torcs brought home from quests, relics, masterworks made by long-practised potters and smiths, wedding keepsakes, and the keepsakes your own settlers bring. When their keepers die they pass to the eldest child (or spouse, grandchild, sibling), are sometimes buried with them, are lost with those who die far away, and come back with those who return. With no heir left, they hang in the gathering place.
- **Stopping time**: an optional time of day (e.g. 6:00 pm) at which a running session ends by itself.
- **The look of the land**: the ground is painted from textures (grass that changes with the seasons, sand, rock, marsh, shallow and deep water, snow). Riverbanks, shores and the edges of sand, rock and marsh sweep in gentle curves rather than following the tiles, and paths are trodden into soft, wandering tracks where people actually walk. Trees stand anywhere in their patch of ground, not on a grid. Barley fields sprout, grow, ripen and are cut one by one through the year, then lie as stubble or under snow. Wildflowers grow in patches in the meadows, reeds along the water, fallen logs and dead wood under the trees, and logs are stacked where trees were felled. By people's doors stands what their work needs: a woodshed for a woodcutter, a drying rack for a fisher (and some gatherers). The Hearth is banked to embers while you rest after dark. The painted ground is kept between frames and only repainted when the view zooms or the day turns.
- **Wind, water and fire**: one breeze blows over the whole map, with gusts that roll across it, so trees, bushes, reeds, flowers, barley and tufts of grass all lean together and a gust can be seen crossing a field (stronger in storms, nearly still in fog). The river's surface drifts and shimmers (until it freezes), and the hearth's flames lick and gutter, with sparks flying up downwind. All of it stands still while you rest.
- **Walking**: people walk anywhere, in straight lines at any angle, taking a shortcut wherever it's clear and no slower than the way round (so worn paths and roads still draw them). Everything solid has a shape as it's drawn (each building's walls as drawn, which may be a little bigger than its plot; tree trunks, and the whole of a low, spreading tree like a hazel thicket or a willow's hanging branches; boulders, stumps, woodsheds, drying racks, log piles, the pens' fences): people steer round small things just ahead, are never let inside anything, and where a straight stretch of their way would walk into something (a tree between two streets, a woodshed, a building's corner) they find a way round it on a finer grid of quarter tiles. Nobody is sent to stand where they can't (a door spot with a woodshed on it, the middle of a building site), and someone nearly at a spot already taken (a crowd at a door) stops beside it. Each building's door is the nearest open ground in front of it (in a crowded street, the front may be next door, and then people go in and out on the side facing the open ground, never into the gap between two houses), and people step up to the house itself before they go in. Nobody walks (and nothing is built) where the river's painted edge spreads over the land. People are drawn in front of a building whose walls are behind them and behind one whose walls are in front of them (judged against the building as drawn, and only those they overlap on screen), and trees are ordered by their trunks, so nobody seems to walk through a wall, a trunk or the leaves. Anyone standing where something solid has just been finished steps out of it. They turn smoothly, step aside for each other, keep a little to one side of the way, face the way they're going, eight ways round (along a street, a three-quarter view; straight across the screen, their side; straight up or down, their back or front), and step in time with the ground they cover, so their feet don't slide. They face the way they're actually moving (a turn right round is made at once, so nobody walks backwards), and their walk is steadied in the art build, so they don't sway from side to side. Free time is spent round the fire, the wells, the market, the alehouse or the temple nearest home, spreading wider as the town grows.
- **Proportions**: doors fit people. Every building with a door is sized from its painted doorway, so a grown-up walks through it with a little room over their head (homes come out about three and a half people tall, round huts four, the longhouse four and a half); others are drawn at a set height in people (a kiln a little over two, a well one and a half, a temple five and a half), whatever size their art was made at, so new art fits without adjusting. Each stands within its plot a little off-centre, and about half the homes and workshops face the other way (door on the east wall, toward open ground), with a soft, round-cornered shadow where it meets the ground, so streets don't line up like a chessboard. Trees stand well above the houses, each a little taller or shorter, lighter or darker, and half of them mirrored. The broadleaf woods are mixed: oaks, birches, hazel thickets, saplings, the odd hollow old giant and dead snag, with willows and alders along the water. Animals are sized against the people too.
- **Work you can watch**: people walk empty-handed, and carry things in front of them when they have something to carry. They fetch water with a jar: at the well they set it down, the bucket goes down on its rope, comes up full and is tipped into the jar, and they pick it up and carry it home full (anyone else waits their turn, and nobody sets out to join a long wait). Farmers take a basket out at harvest, set it aside and reap with a sickle along the cutting line (each field is cut a strip at a time, stubble behind the line and barley standing ahead), then carry the basket heaped with barley to the granary (or home) and set it down at the door. In spring and early summer they hoe. Fishers set a basket by them on the bank, with a line out to a float that bobs and dips when a fish bites and a silver flick as one is landed, and carry it home full of fish; gatherers bend to the bushes and bring home berries; in the woods people gather sticks and bring home a bundle of firewood. Storage jars stand by the granary and by some homes, lids tied on while there's food put by; as the stores run down they stand open and empty, one after another. Deer bolt from anyone who comes near.
- **Animals** move with momentum: they ease into a walk and out of it, turn through curves, sway gently as they go (no hopping), and only turn round when they really change direction.
- **People** are painted walking villagers, each role as a woman and a man (and children as a girl or a boy): the leader's cloak, a faith-founder's hood, a stall-keeper's satchel, elders with a staff, potters and smiths in an apron, everyone else in a farmer's clothes. Skin is each person's own (one of seven tones), recoloured into the painting, never set by their work; for now within a shade of how each villager is painted (so faces and arms always match), until painted skin masks arrive. Each person's card shows them, with their family's mark (a sign painted on a household's pots and over its door).
- **Animals** are painted too: goats and sheep in the pens, dogs at their people's heels, cats on doorsteps, deer at the edge of the woods, ducks on the river, each breathing gently when still, with coats that vary a little.

- **Free time**: people out for leisure, or heading home, stop for a word when they meet someone coming the other way, and stand in twos and threes at the wells, the market and the other gathering places, taking turns to talk (a little speech bubble when you're close). Those who come to the hearth take a place in a ring round it, facing the fire, and many (most elders) crouch down by it. Children play near home in the lanes and yards, and sometimes by the fire: games of tag (whoever's it counts to three, then gives chase; the rest scatter and keep inside the game) and ring dances round a middle, this way and that. Proper sitting, talking and playing art is asked for in art/BRIEFS.md.

### Village life (Phase 2)

- **Leadership**: in a settlement, people bring their quarrels to whoever they respect (the Eldest); in a village, ambitious people claim the chief's seat, sometimes contested, and a chief who grows unpopular can be challenged and unseated.
- **Laws**: leaders pass and repeal laws that match their personalities: Share the Harvest, Open Gates, the Fever Huts, Feast Days, Work from Dawn, No Blades at the Fire, the Elders' Voice, the Tithe to the Stone. Each has real effects, and people like or dislike each by their traits.
- **Faith**: omens, relics, plagues survived and answered prayers stir people; a pious, charismatic person founds a faith with two tenets. Faiths spread through families (young faiths with extra zeal), are passed to children, keep a holy day, split when they grow large, and fade if no one keeps them.
- **Plague**: arrives more often in crowded villages, spreads by contact, is slowed by the Fever Huts and healers, and burns out. Deadliness follows Darkness.
- **Fire**: thatch catches, especially in dry summers and around kilns; it spreads to neighbors (less with a well), leaves charred shells that are later cleared, and burned-out families get a tent.
- **Businesses**: kilns, forges and market stalls open under names (*The Red Kiln*, *Mira's Pots*) and pass to heirs.
- **Family houses**: big families (six or more under one roof) build a 2×2 family house.
- **Family tree** view for anyone.
- **Minds of their own** (sim/mind.ts, sim/thoughts.ts): everyone has five needs (food, warmth, rest, company and spirit) that rise and fall with the weather, the stores, their work, their health and their nature (the gregarious get lonely sooner; the pious need to pray). Each day, everyone old enough chooses what to do with their free time, weighing their needs, traits, family and friendships, with a little chance: an evening at home with the family, the fire (for warmth in winter, for the talk all year), a visit to a friend not seen in a while, meeting a sweetheart, sitting with a sick family member, a grave in the first months of grief, prayer at a holy place, a hand on the house going up, the alehouse, or (for a kind soul) going to put an old quarrel right. Children play. The choice has effects: needs are met, friendships grow where people spend their evenings (at the fire, most often with whoever they already like best), a visit makes both closer (if the friend is in), the sick mend sooner with family by the bed, courtship goes faster, neighbours who help speed the building, prayer and grieving ease the spirit, and peace is made or the door is shut (both into the Chronicle). Needs weigh on mood. It's all in the simulation, so it goes on while the window is hidden; the villagers on screen act it out on their next free time (to the friend's door, the fire, the shrine, the grave, the site, the water's edge for a courting pair).
- **On their mind**: a person's card says what they're doing now (in plain words: "On the way to see Ilse", "Kneeling in prayer", "Taking a basket of barley to the granary"), how they feel, what they mean to do this evening and why, and the two or three things most on their mind: grief, a sick child, family away on a quest, a sweetheart, a grudge and what it's over, a friend and how they became friends, hunger, cold with no wood, a law they resent or are glad of, their dream.
- **Seen, not just told** (sim/scenes.ts, render/stage.ts, render/props.ts): what the Chronicle and the village's ways describe is acted out where it can be seen. The feasts the village keeps come round in their season (the spring fires the herds are driven between, the wells dressed with blossom, the midsummer bonfire on open, rocky ground with a ring of dancers and onlookers, the harvest dancers in straw masks, the night of lamps floating down the river, the first-snow feast round the hearth with a pot of stew), and most of the village comes. A wedding brings the couple face to face at the fire with family and friends dancing round them (mead if that's the way, a drummer if they keep the drums). A funeral gathers family and friends at the house round the bier, then follows it, carried by two of them, to the graveyard (or the pyre, which is lit). Where children are named on the ninth day, the baby is carried round the hearth. Small doings the Chronicle tells of are staged from what it says: a tree climbed (at a tree that can be seen, not deep in the wood), a dam built or stones skipped at the water, a riddle or a song or a story at the fire, words at someone's door, firewood brought to a neighbour, a roof mended. And every day, some of those who keep the village's ways are seen keeping them: bread baked on hot stones by the door, the doorposts painted in spring, a loom by the door, baskets coiled, fish smoked over alder by the water, a drum or the long songs at the fire, riddles in winter; one or two at a time, more in a bigger place, wherever they can be seen. The people in a scene go there whatever the hour, play their part (dancing in the ring, watching, crouched at their work, up the tree, with a speech bubble of talk, a riddle, a song or angry words), and go home when it's over; their card says what they're doing ("Dancing round the midsummer fire", "Following Ada to rest"). A Chronicle entry for something still going on has a "Show me" link that takes you there. Painted props and activity poses take over from the drawn stand-ins as they arrive (art/README.md).
- **The cold**: in freezing weather people's breath clouds in the air, they hurry, chimneys smoke harder, everyone out walks leaves footprints in the snow (left and right, fading as it snows on), and more of them choose the fire for the evening (sim/mind.ts). Children slide on the frozen river (a run, a long glide out with their arms out, a walk back) and have snowball fights (scoop, throw, a puff of snow where it lands). Winter clothes are asked for in art/BRIEFS-GEMINI.md (job C).
- **Through the barley**: someone walking or working in standing barley is in it, not on it: the barley in front of them hides their legs and leans away either side of them, more while they push through, and stands up again behind them.

### Weather and the seasons

- **Every day has a temperature** (about 21 °C at midsummer, -2 °C at midwinter, a little different for every site) and weather: clear, cloudy, rain, summer storms, fog, or snow when it's freezing. Warm spells, cold snaps and heat waves come and go.
- **Snow lies** only when it has actually snowed, and melts when it warms; a mild winter can be bare and brown. **The river freezes** after a cold week (fishing goes on through holes in the ice, at a little over half the catch).
- **Firewood** follows the cold. **Sickness** is likelier in the cold. **Dry spells** in summer cut the harvest and make fires likelier; a **late frost** can blacken the young barley; rain helps put fires out; storms bring lightning.
- **Nobody farms in winter**: farmers hunt and gather with everyone else, which is what carries a village through the cold months. In spring they forage wild greens through the hungry gap, and older children help gather when the stores run low.
- **People keep indoors** the colder or wetter it is: children, elders and anyone without work outside mostly stay in; those whose work is outdoors still go. The top bar shows the day's temperature (Celsius or Fahrenheit, in Settings) and weather; the map shows rain, snow, fog, grey skies, lightning and the frozen river.

### Traditions

- **How the dead are honored** is decided at the first death, by the land and the people: burial in a burial ground, burning on a pyre ground, sky burial on a platform for the birds, family tombs, or giving the dead to the river from a landing. A faith most people hold can change it in time (fire-keepers burn their dead, river-folk give them to the river), and after a plague, villages often keep burning their dead.
- **How the village governs itself** is decided when it becomes a village: a chief; a council of elders with a chief elder (laws need the council's agreement); an assembly of every household with a speaker (laws need the assembly's); or, in a town with strong guilds, the guild masters. Forms change under strain: an assembly grows too big, a chief grows unpopular, an ambitious leader outgrows a council. Leaders who die are replaced at once.

### A Chronicle that keeps its focus

- **Notable people**: leaders and council members, guild masters, discoverers, faith founders, the people you called, the best known, everyone you follow and their families.
- **Auto focus** narrows as the place grows: everything in a settlement; in a village, all but the smallest things; in a town and a city, the notable people and the bigger events. Or choose Notable people, Only who I follow, or Everyone, and turn whole kinds of entry on or off.
- In a town or bigger, the minor goings-on of people the story isn't following aren't written down at all, and the same small thing is never told twice in a year (an everyday scene, by how it begins, never twice in three; the same small moment, whoever it happens to, never twice in four).
- **Told differently each time** (sim/telling.ts): the things that keep happening are put together from what's actually so, and no wording is used again until most of the others have been. A wedding: the season and the weather, a parent weeping or giving the feast, a long courtship or a quick one, a second marriage, how it began (evenings by the fire), the village's own ways (a red cord at a handfasting, the mead). A birth: a third child, a baby named for a grandmother, a first grandchild, a storm. A fever: who sat up through the nights; a recovery: who never left the bedside (from the villagers' own choices, sim/mind.ts). A death: a line about the life (the children left, the husband alone in the house, the laugh the fire will miss, a dream never reached). Courtships (a string of river shells, finding reasons to pass a door), partings, coming of age, accidents, harvests, hard frosts and heat, and newcomers ("Strangers came up the river path:") each have several tellings, and tales of kindness come from what's going on (doing a friend's work while a leg mends, a cradle for a coming baby, standing with them at a grave).

### Tales

- Everyday scenes are built from parts, chosen by the people involved (traits, work, family, faith, possessions, history with each other) and by the village (season, weather, hunger, recent laws, how it's governed, what it has discovered, its sacred places, its real history).
- **People remember**: a quarrel leaves a grudge with its reason (the boundary stones, the ox, the holy day), later quarrels come back to it, and old enemies can make it up in a hard winter. Elders tell children about real events and people from the Chronicle.

### Culture that comes with people

- **Everyone comes from somewhere.** The first settlers bring the ways of their homeland, and every party that arrives (on its own or called) comes from a homeland of its own, with two or three ways: feasts (midsummer fires, a first-snow feast, harvest masks, the night of lamps…), crafts (spiral-patterned cloth, painted doorposts, marked hands…), food (bread baked on hot stones, fish smoked over alder…), rites (naming on the ninth day, handfasting, a night alone in the woods…), songs and stories, and beliefs. Many homelands also have their own way with the dead.
- **Ways spread** between husbands and wives, from neighbour to neighbour, and from the town to its newcomers; children grow up in their parents' ways; newcomers slowly let go of ways the town doesn't share, unless their family keeps them up. People follow their kin, so a homeland that has sent people once tends to send more.
- **Taking root**: when about a third of the town keeps a way, it becomes the town's own (a Chronicle entry tells who brought it, and from where). A town keeps only a couple of ways of each kind, so a new way that more people keep displaces the least-kept of its kind; a way nobody keeps fades. When most of the town grew up with another way with the dead, the town's own can change to it.
- **What they do**: feasts and songs lift everyone's spirits, food ways and crafts add a little to the stores and to goods, rites and a dressed well help health; naming children for grandparents changes how babies are named; quarrels can break out over a newcomer's ways.
- **Shaping it**: choose whom to call (each call shows where they come from and what they'd bring), and in Society spend a Spark to encourage a way, or discourage one, for three years. Each person's card says where their family came from and which ways they keep.

### Arrivals and sacred places

- **People come on their own** a few times a year: more when the village is fed, housed, healthy and happy, fewer or none in hard times (a young settlement draws people even through a lean year). They come for what's here: work at the kiln or the furnace, fish from the dock, pasture, building work, the market, the healers. Open Gates brings more.
- **Sacred places**: people who range out (gatherers, herders, woodcutters, fishers, the restless and curious) sometimes find something in the country around the village: standing stones, an old grove, a spring, a barrow, a cairn, a vast old tree. Over the years they grow sacred: offerings and weddings, a spring that heals, holy places that stir faith, and faiths that honor the land, the ancestors or the river take them as their own. Pious people take comfort in them.
- **Nothing before its time**: discoveries that build on others wait for them (printing needs writing, banking needs coin, steam needs iron), and the Chronicle doesn't mention beer, money, wagons or iron before they exist.

### Saving

- Saved automatically every 30 seconds, with a backup from each of the last 7 days.
- **Save to a file / Open a village file**: in the Mac app through the system's own dialogs.
- **Start a new village**: the current one is kept, and you can go back to it (from Settings, or from the founding screen).

### Towns and ages (Phase 3, first part)

- **The map grows with the settlement**: each seed has one whole world (256 tiles across), and the map is a window onto its middle that widens at each stage, so the land beyond is always the same land. Cities founded before this carry their own river on past the old edge.
- **Knowledge and discoveries**: everyone learns a little by living; crafters, elders, curious and clever people, markets and scribes add more. Every so often (at random, about five years apart on average) someone makes a discovery (named in the Chronicle and on their card): the potter's wheel, the plough, barley beer (alehouses), healing herbs (healers' huts), writing (scribes), lime mortar, the aqueduct, the heavy plough, the printing press, the steam engine… 52 in all, with real effects on food, crafts, wood, building speed, health and childbirth.
- **Ages**: a great discovery starts an age named for it (the Age of the Wheel, the Age of Writing, the Age of Iron). The next era's great discoveries open once an era is well along, so which age opens an era (Iron, Law or Coin) depends on the city. At most two ages per era.
- **Side ages**, when the sliders allow: the Age of Plague after a deadly plague, the Age of Ash after a great fire (Darkness), the Age of Omens after omen upon omen, the Age of the Comet (Weirdness). They tint the world a little and pass after 12–20 years.
- **Era looks**: every building remembers the era it was built in; in a new era, old buildings are slowly rebuilt in the new way. Until there's art for an era, the most recent era's art is used.
- **Ceremonies**: a new age or a charter is marked by a card at the next break (never during work).
- **Towns** draw merchant caravans, journeymen, scholars and pilgrims as well as families. Guilds form when a trade has enough members, choose masters, raise halls, and make their members a little better at the work. Faiths with many followers raise temples.
- **Plagues** in big towns now burn out (they used to linger for years once a town passed several hundred people).

## Roadmap

1. **First Fire** (done): timer, goals, Sparks, four Acts, the Bronze settlement to village, Chronicle, saving, the art test scene. Plus the menu-bar clock and pausing when away.
2. **Village life** (done): leadership and laws, emergent religion, petitions, plague and fire, businesses, Fortunes, family trees.
3. **Town and city**: towns, the growing map, discoveries and ages (done). Next: districts, crime and trials, factions, neighbors, trade and war, Wonders.
4. **Metropolis**: crowd simulation, later eras, performance work, ambient sound.
5. **Polish and integrations**: Windows, Android and iOS, word-count integrations, sync between devices, optional AI-written chronicles.
