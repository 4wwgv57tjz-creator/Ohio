// Tekstene til «Michigan angriper!»: kort, jerver, sjefer og det generalene sier.
const V = (nb, en) => ({ nb, en });

export const CARD_TXT = {
  dmg: [V('Supergjødsel', 'Super fertilizer'), V('Kornene gjør 35 % mer skade', 'Kernels do 35% more damage')],
  rate: [V('Turbosveiv', 'Turbo crank'), V('Kanonen skyter 26 % fortere', 'The cannon fires 26% faster')],
  multi: [V('Ekstra løp', 'Extra barrel'), V('Ett korn til i hver salve', 'One more kernel in every shot')],
  pop: [V('Popkorn', 'Popcorn'), V('Kornene eksploderer når de treffer', 'Kernels explode when they hit')],
  pierce: [V('Spydmais', 'Corn spears'), V('Kornene går gjennom én jerv til', 'Kernels pass through one more wolverine')],
  crit: [V('Gullkorn', 'Golden kernels'), V('12 % sjanse for 3,5 ganger så mye skade', '12% chance of 3.5 times the damage')],
  ice: [V('Slush', 'Slushie'), V('Jervene blir trege og tåler mindre', 'Wolverines slow down and take more damage')],
  fire: [V('Chili', 'Chili'), V('Det brenner i tre sekunder etter et treff', 'Hits keep burning for three seconds')],
  bounce: [V('Sprettmais', 'Bouncy corn'), V('Kornene spretter videre til én jerv til', 'Kernels bounce on to one more wolverine')],
  syrup: [V('Lønnesirup', 'Maple syrup'), V('Bakken er klissete den siste biten', 'The ground is sticky near the fence')],
  hay: [V('Høyballer', 'Hay bales'), V('Fire hjerter tilbake, og plass til to nye', 'Four hearts back, and room for two more')],
  helper: [V('Fugleskremsel', 'Scarecrow'), V('Skyter av seg selv. Han har øvd.', 'Shoots on its own. It has been practising.')],
  goose: [V('Vaktgås', 'Guard goose'), V('En sint gås biter den nærmeste jerven', 'An angry goose bites the closest wolverine')],
  cow: [V('Flygende ku', 'Flying cow'), V('Kanonen skyter ut ei ku iblant', 'The cannon launches a cow now and then')],
  tractor: [V('Skurtresker', 'Combine harvester'), V('Kjører over dem som er nær gjerdet', 'Runs over the ones close to the fence')],
  storm: [V('Tordenvær', 'Thunderstorm'), V('Lynet slår ned i de sterkeste', 'Lightning strikes the strongest ones')],
  rich: [V('Gullgraver', 'Gold digger'), V('40 % mer penger fra jervene', '40% more money from the wolverines')],
};

// vises første gang en ny type kommer
export const FOE_TIP = {
  runner: V('Joggere! De er raske.', 'Joggers! They are fast.'),
  brute: V('Linjespillere! De tåler mye og tar to hjerter.', 'Linebackers! They are tough and take two hearts.'),
  bomb: V('Fyrverkeri! Skyt ham når de andre står tett.', 'Fireworks! Shoot him while the others are close.'),
  flyer: V('Propell-luer! De svinger fra side til side.', 'Propeller hats! They swing from side to side.'),
  shield: V('Søppellokk! Fortsett å skyte, så ryker det.', 'Trash can lids! Keep shooting until they break.'),
  thief: V('En tyv! Han kan ha med seg et hjerte.', 'A thief! He might be carrying a heart.'),
  ball: V('Fotballer! Skyt dem ned før de lander.', 'Footballs! Shoot them before they land.'),
};
export const BOSS_NAMES = [
  V('Trener Jerv', 'Coach Wolverine'), V('Kong Jerv', 'King Wolverine'), V('Jarl Jerv', 'Viking Wolverine'), V('Direktør Jerv', 'Mister Wolverine'), V('Jervinator 3000', 'Wolverinator 3000'),
];

export const RAID_SAY = {
  drip: {
    start: V('Wallah bror, de vil ta maisen vår!', 'Wallahi bro, they want our corn!'), hurt: V('Bror! Gjerdet!', 'Bro! The fence!'), boss: V('Hææ? Han er svær, bror!', 'Huh? He’s massive, bro!'),
    card: V('Sykt bra valg, bror.', 'Crazy good pick, bro.'), win: V('Wallah, vi kæsa Michigan!', 'Wallahi, we cooked Michigan!'), lose: V('Bror, de tok maisen …', 'Bro, they took the corn …'),
  },
  buckeye: {
    start: V('Ingen rører maisen i Ohio!', 'Nobody touches Ohio corn!'), hurt: V('Au! Pass på gjerdet!', 'Ouch! Watch the fence!'), boss: V('Den jerven har spist godt.', 'That one has been eating well.'),
    card: V('Godt valg, soldat!', 'Good choice, soldier!'), win: V('Hjem til Michigan med dere!', 'Back to Michigan with you!'), lose: V('De tok maisen, men ikke stoltheten.', 'They took the corn, but not our pride.'),
  },
  zorgon: {
    start: V('Pelsdyr våger å forstyrre meg?', 'Furry creatures dare disturb me?'), hurt: V('Hvem slapp dem så nær?!', 'Who let them get this close?!'), boss: V('Endelig en verdig motstander.', 'At last, a worthy opponent.'),
    card: V('Akseptabelt.', 'Acceptable.'), win: V('Michigan er slettet fra kartet mitt.', 'Michigan is erased from my map.'), lose: V('Mais er uansett under min verdighet.', 'Corn is beneath me anyway.'),
  },
};

export const RAID_TXT = {
  title: V('Michigan angriper!', 'Michigan attacks!'), titleSpace: V('Rom-Michigan angriper!', 'Space Michigan attacks!'),
  wave: V('Bølge {n}', 'Wave {n}'), waveOf: V('Bølge {n} av {m}', 'Wave {n} of {m}'), clear: V('Bølge {n} er slått!', 'Wave {n} beaten!'),
  choose: V('Velg en oppgradering', 'Pick an upgrade'), saved: V('Byen er reddet!', 'The town is saved!'), savedSub: V('Hvor lenge klarer du å holde ut?', 'How long can you hold out?'),
  stop: V('Stopp her', 'Stop here'), quit: V('Avslutt', 'Quit'), hint: V('Dra fingeren for å sikte. Kanonen skyter selv.', 'Drag to aim. The cannon fires by itself.'),
  over: V('De kom gjennom gjerdet!', 'They got through the fence!'), ended: V('Godt forsvart!', 'Well defended!'), waves: V('Bølger slått', 'Waves beaten'), kills: V('Jerver sendt hjem', 'Wolverines sent home'),
  earned: V('Tjent', 'Earned'), record: V('Ny rekord!', 'New record!'), best: V('Rekord: bølge {n}', 'Record: wave {n}'), again: V('En gang til', 'Play again'), done: V('Ferdig', 'Done'),
  video: V('Se video: tre nye hjerter', 'Watch a video: three new hearts'), level: V('Nivå {n}', 'Level {n}'), fresh: V('Ny', 'New'), bossName: V('Sjefen', 'The boss'), hearts: V('{n} hjerter igjen', '{n} hearts left'),
  // i byen
  alarm: V('Michigan angriper byen!', 'Michigan is attacking the town!'), alarmSpace: V('Rom-Michigan angriper!', 'Space Michigan is attacking!'), alarmSub: V('De vil ha maisen vår.', 'They want our corn.'), defend: V('Forsvar!', 'Defend!'),
  gone: V('Michigan fant ikke fram og dro hjem igjen.', 'Michigan got lost and went home again.'),
  cannon: V('Maiskanonen', 'The corn cannon'), cannonText: V('Øv deg når du vil. Når Michigan angriper på ordentlig, tjener du tre ganger så mye.', 'Practise whenever you like. When Michigan attacks for real, you earn three times as much.'),
  practice: V('Øv', 'Practise'), noBest: V('Ingen bølger slått ennå', 'No waves beaten yet'), next: V('Neste premie: bølge {n}', 'Next prize: wave {n}'), soon: V('Michigan angriper akkurat nå!', 'Michigan is attacking right now!'),
};
