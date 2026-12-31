// Sjefene: én på slutten av hvert kapittel, i det sterkeste området. Rene data – tegningene er i bossart.js,
// reglene for sjefskamper i engine.js og selve kampen i main.js og battlefx.js.
//
// throw: det sjefen kaster (må trykkes bort før det lander)   spots: svake punkter på tegningen (andel av bredde/høyde)
// say: start, når sjefen er nede på to tredjedeler (p2) og en tredjedel (p3), når den taper (lose) og når den vinner (win)
export const BOSSES = {
  columbus: {
    id: 'goose', throw: 'egg', crate: 'wood', spots: [[0.27, 0.24], [0.33, 0.52], [0.62, 0.6], [0.8, 0.46]],
    name: { nb: 'Gåsezilla', en: 'Goosezilla' },
    tag: { nb: 'Den sinte gåsa fra Lima har vokst. Veldig.', en: 'The angry goose from Lima has grown. A lot.' },
    say: {
      start: { nb: 'HONK! Columbus er MIN dam!', en: 'HONK! Columbus is MY pond!' },
      p2: { nb: 'Nå blir jeg skikkelig fjærsint!', en: 'Now you’ve ruffled my feathers!' },
      p3: { nb: 'HOOOOOONK!!!', en: 'HOOOOOONK!!!' },
      lose: { nb: 'Honk … jeg trekker sørover …', en: 'Honk … I’m flying south …' },
      win: { nb: 'Honk. Pent forsøk.', en: 'Honk. Nice try.' },
    },
  },
  capital: {
    id: 'eagle', throw: 'burger', crate: 'wood', spots: [[0.5, 0.26], [0.5, 0.62], [0.2, 0.46], [0.8, 0.46]],
    name: { nb: 'President Ørn', en: 'President Eagle' },
    tag: { nb: 'Har stemt på seg selv 49 ganger.', en: 'Voted for himself 49 times.' },
    say: {
      start: { nb: 'Dette møtet er avlyst!', en: 'This meeting is cancelled!' },
      p2: { nb: 'Jeg legger ned veto!', en: 'I veto this!' },
      p3: { nb: 'HASTEVEDTAK! ALLE BURGERNE! NÅ!', en: 'EXECUTIVE ORDER! ALL THE BURGERS! NOW!' },
      lose: { nb: 'Jeg krever … ny opptelling …', en: 'I demand … a recount …' },
      win: { nb: 'Møtet er hevet.', en: 'Meeting adjourned.' },
    },
  },
  greenland: {
    id: 'walrus', throw: 'snow', crate: 'gold', spots: [[0.5, 0.32], [0.5, 0.74], [0.2, 0.72], [0.8, 0.72]],
    name: { nb: 'Kong Hvalross', en: 'King Walrus' },
    tag: { nb: 'Grønland er ikke til salgs. Han har spist kvitteringen.', en: 'Greenland is not for sale. He ate the receipt.' },
    say: {
      start: { nb: 'Du tråkker på isen MIN.', en: 'You are standing on MY ice.' },
      p2: { nb: 'Nå smelter tålmodigheten min!', en: 'My patience is melting!' },
      p3: { nb: 'NÅ BLIR DET ISTID!', en: 'IT’S ICE AGE TIME!' },
      lose: { nb: 'Greit, ta Grønland … men la fisken ligge …', en: 'Fine, take Greenland … but leave the fish …' },
      win: { nb: 'Kom tilbake når du har mer spekk.', en: 'Come back when you have more blubber.' },
    },
  },
  brasil: {
    id: 'toucan', throw: 'pineapple', crate: 'gold', spots: [[0.24, 0.42], [0.5, 0.36], [0.45, 0.66], [0.72, 0.62]],
    name: { nb: 'Don Tukan', en: 'Don Toucan' },
    tag: { nb: 'Fuglemafiaens sjef. Tar betalt i ananas.', en: 'Boss of the bird mafia. Takes payment in pineapples.' },
    say: {
      start: { nb: 'Jeg har et tilbud du ikke kan … KRRA!', en: 'I have an offer you can’t … SQUAWK!' },
      p2: { nb: 'Du viser ingen respekt!', en: 'You show no respect!' },
      p3: { nb: 'SLIPP ANANASEN!', en: 'RELEASE THE PINEAPPLES!' },
      lose: { nb: 'Familien … glemmer … aldri …', en: 'The family … never … forgets …' },
      win: { nb: 'Det var bare forretninger.', en: 'It was just business.' },
    },
  },
  antarctica: {
    id: 'penguin', throw: 'fish', crate: 'gold', spots: [[0.48, 0.34], [0.47, 0.66], [0.22, 0.62], [0.78, 0.62]],
    name: { nb: 'Keiserpingvinen', en: 'The Emperor Penguin' },
    tag: { nb: 'Iskald. Bokstavelig talt.', en: 'Ice cold. Literally.' },
    say: {
      start: { nb: 'Velkommen til fryseboksen.', en: 'Welcome to the freezer.' },
      p2: { nb: 'Bukk for keiseren!', en: 'Bow to the emperor!' },
      p3: { nb: 'SLIPP LØS TORSKEN!', en: 'UNLEASH THE COD!' },
      lose: { nb: 'Jeg trenger … en is …', en: 'I need … an ice cream …' },
      win: { nb: 'Hold deg kald, amatør.', en: 'Stay frosty, amateur.' },
    },
  },
  pluto: {
    id: 'glorp', throw: 'slime', crate: 'gold', spots: [[0.27, 0.24], [0.5, 0.18], [0.73, 0.24], [0.5, 0.56]],
    name: { nb: 'Overblobb Glorp', en: 'Overblob Glorp' },
    tag: { nb: 'Tre øyne. Null tålmodighet.', en: 'Three eyes. Zero patience.' },
    say: {
      start: { nb: 'Blorp! Pluto ER en planet, og den er MIN!', en: 'Blorp! Pluto IS a planet, and it’s MINE!' },
      p2: { nb: 'Nå ser jeg rødt. Med alle tre!', en: 'I’m seeing red. With all three!' },
      p3: { nb: 'FULL SLIM!', en: 'FULL SLIME!' },
      lose: { nb: 'Blorp … mamma …', en: 'Blorp … mommy …' },
      win: { nb: 'Blorp. Altfor lett.', en: 'Blorp. Too easy.' },
    },
  },
  mothership: {
    id: 'zorgon', throw: 'plasma', crate: 'cosmic', spots: [[0.5, 0.36], [0.5, 0.66], [0.13, 0.68], [0.87, 0.68]],
    name: { nb: 'Keiser Zorgon', en: 'Emperor Zorgon' },
    twin: { nb: 'Zorgons onde tvilling', en: 'Zorgon’s evil twin' }, // når spilleren selv har Zorgon som general
    tag: { nb: 'Hersker over hele Alien-galaksen. Nesten.', en: 'Ruler of the entire Alien Galaxy. Almost.' },
    say: {
      start: { nb: 'Så DU er sjefen fra Ohio? HA!', en: 'So YOU are the boss from Ohio? HA!' },
      p2: { nb: 'Umulig! Ingen er så sta!', en: 'Impossible! Nobody is that stubborn!' },
      p3: { nb: 'JEG GJØR OHIO OM TIL PARKERINGSPLASS!', en: 'I’LL TURN OHIO INTO A PARKING LOT!' },
      lose: { nb: 'Slått … av … OHIO?!', en: 'Beaten … by … OHIO?!' },
      win: { nb: 'Universet er mitt. Igjen.', en: 'The universe is mine. Again.' },
    },
  },
};
export const BOSS_REGIONS = Object.keys(BOSSES);
export const bossOf = (regionId) => BOSSES[regionId] || null;
// Navnet på sjefen (keiseren er tvillingen din hvis du selv spiller som Zorgon)
export const bossName = (b, general) => (b.twin && general === 'zorgon' ? b.twin : b.name);
