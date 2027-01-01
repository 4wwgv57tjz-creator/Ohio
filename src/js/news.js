// Ohio-Posten: lokalavisa som dekker erobringen av universet. Én overskrift per område, og småstoff som varierer
// fra utgave til utgave. Ren logikk og tekst – utseendet er i main.js og news.css.
import { REGION_BY_ID } from './data.js';
import { seeded, hash } from './scenery.js';

const h = (nb, en) => ({ nb, en });
export const FIRST = h('Lokal general vil ta over verden. Naboene er på ferie', 'Local general plans to take over the world. The neighbours are on holiday');
export const HEADLINES = {
  // Ohio
  lima: h('Lima har falt. Gåsa nekter å kommentere', 'Lima has fallen. The goose declines to comment'),
  dayton: h('Dayton tatt på bakken: «Vi glemte at vi hadde fly»', 'Dayton taken on the ground: “We forgot we had planes”'),
  toledo: h('Holy Toledo! Nå er det bare Toledo', 'Holy Toledo! Now it’s just Toledo'),
  athens: h('Athens tatt. Hellas puster lettet ut', 'Athens taken. Greece breathes a sigh of relief'),
  cincinnati: h('Cincinnati ga seg: «Ta spagettien også»', 'Cincinnati gives up: “Take the spaghetti too”'),
  akron: h('Gummibyen spratt tilbake tre ganger. Så var det slutt', 'Rubber City bounced back three times. Then it stopped'),
  cleveland: h('Cleveland tatt midt i gitarsoloen', 'Cleveland captured in the middle of a guitar solo'),
  columbus: h('Hele Ohio er samlet. Gåsezilla har flyttet sørover', 'All of Ohio is united. Goosezilla has moved south'),
  // USA
  midwest: h('Hæren gikk seg bort i maisen i to dager. Vant likevel', 'Army lost in the corn for two days. Won anyway'),
  south: h('Sørstatene ga seg da grillen gikk tom for kull', 'The South surrendered when the grill ran out of coal'),
  florida: h('Florida tatt. «Florida Man» hevder han vant', 'Florida taken. “Florida Man” claims he won'),
  northeast: h('New York falt i rushtida. Ingen merket noe', 'New York fell at rush hour. Nobody noticed'),
  plains: h('Bisonene på prærien: «Vi bare bor her»', 'Prairie bison: “We just live here”'),
  texas: h('Texas tatt. Alt er litt mindre nå', 'Texas taken. Everything is a bit smaller now'),
  desert: h('Area 51 åpnet. Det var bare en kantine', 'Area 51 opened. It was just a cafeteria'),
  westcoast: h('Hollywood tatt på første forsøk, men filmet fem ganger', 'Hollywood taken on the first try, but filmed five times'),
  alaska: h('Isbjørn og surfer delte telt under fredssamtalene', 'Polar bear and surfer shared a tent during peace talks'),
  capital: h('President Ørn krever omkamp. Eller i det minste en burger', 'President Eagle demands a rematch. Or at least a burger'),
  // Nord-Amerika
  caribbean: h('Piratene leverte inn alt unntatt papegøyen', 'Pirates hand over everything except the parrot'),
  central: h('Vulkan avbrøt seierstalen to ganger', 'Volcano interrupts victory speech twice'),
  mexico: h('Mexico tatt. Hæren ble igjen til tacoen var spist opp', 'Mexico taken. The army stayed until the tacos were gone'),
  canada_e: h('Øst-Canada tapte og sa unnskyld for bryet', 'Eastern Canada lost and said sorry for the trouble'),
  canada_w: h('Elg signerte fredsavtalen. Ingen turte å si nei', 'Moose signs peace treaty. Nobody dared to say no'),
  canada_n: h('Nord-Canada tatt. Flagget frøs fast i hånda', 'Northern Canada taken. The flag froze to somebody’s hand'),
  greenland: h('Alle ville ha Grønland. Ohio fikk det', 'Everyone wanted Greenland. Ohio got it'),
  // Sør-Amerika
  colombia: h('Colombia tatt før frokost. Kaffen hjalp', 'Colombia taken before breakfast. The coffee helped'),
  venezuela: h('Hæren gikk utfor verdens høyeste foss. «Med vilje», sier generalen', 'Army goes over the world’s highest waterfall. “On purpose,” says general'),
  peru: h('Lama traff generalen fra 40 meters hold', 'Llama hits general from 40 metres away'),
  bolivia: h('Hæren kjempet mot sitt eget speilbilde i tre timer', 'Army fought its own reflection for three hours'),
  chile: h('De første soldatene er framme i Chile. De siste venter på bussen', 'First soldiers reach the end of Chile. The last ones are waiting for the bus'),
  argentina: h('Argentina tapte krigen, men vant tangoen', 'Argentina lost the war but won the tango'),
  amazonas: h('Amazonas tatt. Myggen vant på poeng', 'The Amazon taken. The mosquitoes won on points'),
  brasil: h('Brasil slått. Karnevalet fortsetter uansett', 'Brazil beaten. The carnival goes on anyway'),
  // Hele jorda
  norden: h('Norden ga seg på ett vilkår: De beholder brunosten', 'The Nordics give up on one condition: They keep the brown cheese'),
  westeu: h('Paris tatt i lunsjen. Lunsjen varte i fire timer', 'Paris taken during lunch. Lunch lasted four hours'),
  easteu: h('Hæren ble invitert på middag i Øst-Europa. Den er der ennå', 'Army invited to dinner in Eastern Europe. It is still there'),
  nafrica: h('Kamel nektet å flytte seg. Nå er den borgermester', 'Camel refused to move. It is now the mayor'),
  savanna: h('Løvene sov seg gjennom hele invasjonen', 'The lions slept through the entire invasion'),
  mideast: h('Hæren lette etter olje og fant verdens beste hummus', 'Army looked for oil and found the world’s best hummus'),
  steppes: h('Villhestene på steppene har skaffet seg advokat', 'The wild horses of the steppes have hired a lawyer'),
  russia: h('Verdens største land er tatt. Ullsokkene holdt', 'The biggest country in the world is taken. The wool socks held'),
  southasia: h('Hæren besteg Himalaya, men glemte flagget hjemme', 'Army climbs the Himalayas, but leaves the flag at home'),
  eastasia: h('Panda så på hele slaget. Panda brydde seg ikke', 'Panda watched the whole battle. Panda did not care'),
  oceania: h('Kenguru slo ut tolv mann og tok kvelden', 'Kangaroo knocks out twelve, then calls it a night'),
  antarctica: h('Jorda er Ohio. Keiserpingvinen: «Det var kaldt uansett»', 'Earth is Ohio. Emperor Penguin: “It was cold anyway”'),
  // Solsystemet
  moon: h('Månen tatt. Osten var ekte hele tiden', 'The Moon taken. The cheese was real all along'),
  mars: h('De små grønne mennene på Mars er middels høye', 'The little green men on Mars are of average height'),
  venus: h('Venus tatt på 40 minutter. Ingen holdt ut lenger', 'Venus taken in 40 minutes. Nobody could stand it any longer'),
  mercury: h('Merkur tatt. Solkremen er utsolgt i hele Ohio', 'Mercury taken. Sunscreen is sold out across Ohio'),
  jupiter: h('Stormen på Jupiter kåret til årets verste ferievær', 'Jupiter’s storm named worst holiday weather of the year'),
  saturn: h('Generalen fikk bot på Saturn: Kjørte feil vei i ringen', 'General fined on Saturn: Drove the wrong way round the ring'),
  neptune: h('Uranus og Neptun tatt samtidig. Ingen vet hvem som er hvem', 'Uranus and Neptune taken together. Nobody knows which is which'),
  pluto: h('Offisielt: Pluto er en planet igjen', 'It’s official: Pluto is a planet again'),
  // Alien-galaksen
  zorg: h('Zorg-7 tatt. Hæren sitter fast, men er blid', 'Zorg-7 taken. The army is stuck, but cheerful'),
  krystallia: h('Krystallia tatt. Solbriller er nå en del av uniformen', 'Krystallia taken. Sunglasses are now part of the uniform'),
  godteri: h('Godteplaneten tatt. Tannlegene har fullt i elleve år', 'Candy planet taken. Dentists fully booked for eleven years'),
  magmus: h('Forskere bekrefter: Gulvet er lava', 'Scientists confirm: The floor is lava'),
  blobbus: h('Hele hæren besto svømmeprøven på Blobbus', 'Entire army passes swimming test on Blobbus'),
  robotron: h('Robotene ba om å bli skrudd av og på igjen', 'The robots asked to be turned off and on again'),
  mothership: h('Hele universet er Ohio. Ingen vet hva vi skal gjøre nå', 'The whole universe is Ohio. Nobody knows what to do now'),
};

// Småstoffet: rubrikk og tekst. {n}, {a}, {m} og {k} fylles med tall fra byen (innbyggere, hær, penger, steder)
export const NOTES = [
  [h('Været', 'Weather'), h('Sjanse for gjess fra nordvest.', 'A chance of geese from the north-west.')],
  [h('Til salgs', 'For sale'), h('Traktor, bare kjørt av en gås. Selges billig.', 'Tractor, only driven by a goose. Cheap.')],
  [h('Leserbrev', 'Letters'), h('«Hvorfor er alt mais?»', '“Why is everything corn?”')],
  [h('Rettelse', 'Correction'), h('I går skrev vi at krigen var over. Det var en annen krig.', 'Yesterday we wrote that the war was over. That was a different war.')],
  [h('Horoskop', 'Horoscope'), h('Du kommer til å trykke på noe i dag.', 'You will tap something today.')],
  [h('Kryssord', 'Crossword'), h('Fem bokstaver. De er overalt. (GÅSER)', 'Five letters. They are everywhere. (GEESE)')],
  [h('Sport', 'Sports'), h('Ohio vant. Motstanderen møtte ikke opp.', 'Ohio won. The opponent did not show up.')],
  [h('Ledig stilling', 'Job opening'), h('Vaktmester for vulkan. Egne sko er en fordel.', 'Caretaker for a volcano. Own shoes an advantage.')],
  [h('Kultur', 'Culture'), h('Siloen er kåret til årets bygg. Igjen.', 'The silo is named building of the year. Again.')],
  [h('Trafikk', 'Traffic'), h('Kø på hovedveien. Hæren går hjem til lunsj.', 'Queue on the main road. The army is walking home for lunch.')],
  [h('Forskning', 'Science'), h('Mais kan høre deg.', 'Corn can hear you.')],
  [h('Oppskrift', 'Recipe'), h('Mais med mais. Tilsett mais.', 'Corn with corn. Add corn.')],
  [h('Kontakt', 'Personal'), h('Ku (4) søker noen å stirre på.', 'Cow (4) seeks someone to stare at.')],
  [h('Økonomi', 'Economy'), h('Penger er fortsatt populært.', 'Money is still popular.')],
  [h('Politiet', 'Police'), h('Stanset en stridsvogn i 30-sonen. Den fikk advarsel.', 'Stopped a tank in a 20 mph zone. It got a warning.')],
  [h('Quiz', 'Quiz'), h('Hvor mange gjess er for mange? Svar: Én.', 'How many geese is too many? Answer: One.')],
  [h('Nabovarsel', 'Notice'), h('Det bygges noe stort. Igjen.', 'Something big is being built. Again.')],
  [h('Rykter', 'Rumours'), h('Månen er egentlig bare en lampe.', 'The Moon is really just a lamp.')],
  [h('Skolen', 'School'), h('Elevene hadde geografi i dag. Alt var Ohio.', 'Pupils had geography today. It was all Ohio.')],
  [h('Test', 'Review'), h('Vi prøvde hjelmen. Den var grønn.', 'We tried the helmet. It was green.')],
  [h('Annonse', 'Ad'), h('Kjøp to kuer, betal for to kuer.', 'Buy two cows, pay for two cows.')],
  [h('Helse', 'Health'), h('Legen anbefaler hvile. Generalen gjør det ikke.', 'The doctor recommends rest. The general does not.')],
  [h('Astronomi', 'Astronomy'), h('Stjernene stemmer ikke med kartet. Kartet får rett.', 'The stars do not match the map. The map is right.')],
  [h('Meninger', 'Opinion'), h('«Jeg har ingen», sier ordføreren.', '“I have none,” says the mayor.')],
  [h('Hobby', 'Hobby'), h('84-åring har samlet på bensin i 60 år.', '84-year-old has collected petrol for 60 years.')],
  [h('Siste', 'Latest'), h('Dette er det siste.', 'This is the latest.')],
  [h('Funnet', 'Found'), h('Én støvel. Den andre er på Mars.', 'One boot. The other one is on Mars.')],
  [h('Avlyst', 'Cancelled'), h('Fredag.', 'Friday.')],
  [h('Arkeologi', 'Archaeology'), h('Fant et 3000 år gammelt skilt: «Velkommen til Ohio».', 'Found a 3,000-year-old sign: “Welcome to Ohio”.')],
  [h('Mote', 'Fashion'), h('Grønt er årets farge. Det er den eneste vi har.', 'Green is the colour of the year. It is the only one we have.')],
  [h('Musikk', 'Music'), h('Banjoen er savnet. Naboene er mistenkt.', 'The banjo is missing. The neighbours are suspects.')],
  [h('Dyreliv', 'Wildlife'), h('Gås sett med kart og kikkert.', 'Goose spotted with a map and binoculars.')],
  [h('Michigan', 'Michigan'), h('Kom på besøk i går. De ble bedt om å gå. Med mais.', 'Came to visit yesterday. They were asked to leave. With corn.')],
  [h('Forsvar', 'Defence'), h('Maiskanonen er pusset. Den lukter popkorn.', 'The corn cannon has been polished. It smells of popcorn.')],
  [h('Kjæledyr', 'Pets'), h('Corndog-hunden er ikke til salgs. Ikke til middag heller.', 'The corn dog is not for sale. Nor is it dinner.')],
  [h('Savnet', 'Missing'), h('En ku. Sist sett på vei opp i et lys.', 'One cow. Last seen going up into a light.')],
  [h('Tegneserie', 'Comics'), h('Side tre er borte. Gåsa nekter for alt.', 'Page three is gone. The goose denies everything.')],
  [h('Brannvesenet', 'Fire brigade'), h('Takker for hjelpen. Bøtta er på vei tilbake.', 'Says thanks for the help. The bucket is on its way back.')],
  [h('Tyveri', 'Theft'), h('Tyven ble tatt. Sekken var full av mais.', 'The thief was caught. The sack was full of corn.')],
  [h('I natt', 'Tonight'), h('Det blir mørkt. Ekspertene er uenige om hvorfor.', 'It will get dark. Experts disagree on why.')],
  [h('Folketall', 'Population'), h('Det bor {n} her nå. Kuene er ikke medregnet.', '{n} people live here now. Cows not included.')],
  [h('Hæren', 'The army'), h('{a} soldater og tre kjeks igjen.', '{a} troops and three biscuits left.')],
  [h('Kommunen', 'Town hall'), h('Har {m} på konto og vet ikke helt hvorfor.', 'Has {m} in the bank and is not quite sure why.')],
  [h('Geografi', 'Geography'), h('{k} steder heter nå Ohio. Posten er forvirret.', '{k} places are now called Ohio. The post office is confused.')],
];
const CAPTIONS = [
  h('Foto: En gås', 'Photo: A goose'), h('Foto: Fotografen løp', 'Photo: The photographer ran'), h('Arkivbilde fra i morgen', 'File photo from tomorrow'),
  h('Foto: Generalens mor', 'Photo: The general’s mum'), h('Bildet er tatt for nært', 'Picture taken too close'), h('Foto: Noen som sto der', 'Photo: Somebody standing there'),
];

const SIZE = Object.keys(HEADLINES).length;
// Utgavene telles etter erobringer, også fra tidligere runder (prestisje)
export const edition = (s) => (s.prestige || 0) * SIZE + Object.keys(s.conquered).length;
export const latest = (s) => Object.keys(s.conquered).filter((id) => HEADLINES[id]).pop() || '';
// Forsiden til en utgave: hovedoppslaget og tre småsaker (de samme hver gang man åpner den samme avisa)
export function frontPage(s, id = latest(s), no = edition(s)) {
  const rnd = seeded(hash('avis' + no + id));
  const pool = NOTES.map((_, i) => i).filter((i) => edition(s) > 0 || i !== NOTES.length - 1), notes = [];
  while (notes.length < 3) notes.push(NOTES[pool.splice(Math.floor(rnd() * pool.length), 1)[0]]);
  return { no: no + 1, id, region: REGION_BY_ID[id] || null, head: HEADLINES[id] || FIRST, notes, caption: CAPTIONS[Math.floor(rnd() * CAPTIONS.length)] };
}
