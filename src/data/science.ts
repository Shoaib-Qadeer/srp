import type { SdgId } from "@/lib/catalog";

// Short science notes, matched by words a patrol used. Written for this app from textbook science.
// Have a teacher or scientist read a note before you change what it claims.
export interface Note { id: string; topic: string; method: string; match: RegExp; why: string; limit: string; test: string; sdgs: SdgId[] }

export const NOTES: Note[] = [
  { id: "white", topic: "Heat", method: "Painting it white", sdgs: [11, 13], match: /\b(paint\w*|coat\w*)\b[^.]{0,60}\bwhite|\bwhite (roof|wall|paint|surface)s?\b|\bwhitewash/i,
    why: "White surfaces reflect more sunlight than dark ones, so they soak up less heat.", limit: "It matters most where the sun shines directly, such as a roof. It does little in the shade or at night.", test: "Fill two cans with water, one painted white and one dark. Leave both in the sun for an hour and compare." },
  { id: "shade", topic: "Heat", method: "Making shade", sdgs: [3, 11, 13], match: /\b(shad(e|y|ed|ing)|awnings?|parasols?|canop(y|ies)|sun ?sails?)\b/i,
    why: "Shade stops sunlight before it reaches your skin and the ground, so both take in less heat.", limit: "The air itself is almost as warm as in the sun. What changes is how much sunlight hits you.", test: "Measure the ground in the sun and in the shade at the same hour. Guess the difference first." },
  { id: "wetcloth", topic: "Heat", method: "Cooling with water", sdgs: [3], match: /\b(wet (cloth|towel|scarf|t-?shirt)s?|spray(ed|ing)? (some )?water|sprinkl\w+|mist(ed|ing))\b/i,
    why: "Water takes heat with it when it evaporates. That cools the skin or cloth it leaves.", limit: "It works less well when the air is already humid.", test: "Wrap one bottle in a wet cloth and leave one dry, both in a breeze. Compare after 30 minutes." },
  { id: "drink", topic: "Heat", method: "Drinking more water", sdgs: [3], match: /\b(dr[aiu]nk\w*|hydrat\w*)\b[^.]{0,40}\bwater|\bhydrat\w*|\bwater breaks?\b/i,
    why: "Your body cools itself by sweating. Drinking replaces the water you lose, so sweating can go on.", limit: "Drinking alone may not be enough in strong heat. Confusion or fainting is an emergency: call for help at once.", test: "On a warm day, plan a water break every 20 minutes. Note how people feel, compared with last time." },
  { id: "air", topic: "Heat", method: "Moving the air", sdgs: [3, 11], match: /\b(open(ed|ing)? (the |all )?windows?|ventilat\w*|cross.?breeze|fans?\b[^.]{0,20}\b(cool|air|heat))/i,
    why: "Moving air carries heat away from your skin and helps sweat evaporate.", limit: "When the air is very hot, a fan may not cool you.", test: "Open windows on one side, then on both sides. Hang a strip of paper to see how the air moves." },
  { id: "treesheat", topic: "Heat", method: "Planting trees", sdgs: [11, 13, 15], match: /\b(plant\w*)\b[^.]{0,40}\btrees?\b[^.]{0,80}\b(heat|hot|cool\w*|shad\w*)|\b(heat|hot|cool\w*)\b[^.]{0,80}\bplant\w*\b[^.]{0,30}\btrees?\b/i,
    why: "Trees give shade, and water evaporating from their leaves takes heat out of the air around them.", limit: "Young trees need years before they cool a street. Until then, they need care.", test: "Compare the temperature under a big tree and on open pavement at the same time." },
  { id: "warm", topic: "Cold", method: "Trapping warm air", sdgs: [3], match: /\b(insulat\w*|sleeping bags?|extra layers?|blankets?|kept (us|everyone|them) warm)\b/i,
    why: "Still air lets heat through slowly. Layers and blankets trap air, so you lose heat more slowly.", limit: "Wet layers trap much less air. Staying dry matters as much as adding layers.", test: "Fill two bottles with warm water and wrap one in a jumper. Compare after 30 minutes." },
  { id: "fire", topic: "Cold", method: "Building a fire", sdgs: [], match: /\b(lit|light(ing)?|built|build(ing)?|start(ed|ing)?) (a |the |our )?(camp)?fire\b/i,
    why: "Fire needs fuel, heat and oxygen. Small dry sticks with gaps between them give it all three.", limit: "Wet wood uses up the heat to dry itself first. Only light fires where they are allowed, with water ready.", test: "With a leader and water ready, compare thin dry sticks with thick ones. Which catches first?" },
  { id: "filter", topic: "Water", method: "Filtering water", sdgs: [6], match: /\b(water filters?|filter(ed|ing)? (the |some |our )?(\w+ )?water|sand and charcoal|simple filter)\b/i,
    why: "Sand and charcoal catch small particles as water passes through.", limit: "Clear water can still carry germs. A homemade filter doesn't make water safe to drink.", test: "Pour muddy water through sand once, twice and three times. Compare how clear it is. Don't drink it." },
  { id: "boil", topic: "Water", method: "Boiling water", sdgs: [3, 6], match: /\bboil(ed|ing)?\b[^.]{0,20}\bwater\b/i,
    why: "The heat of boiling kills the germs that make people ill.", limit: "Boiling doesn't remove chemicals or salt.", test: "Find out how much fuel you need to boil a liter with a lid, and without one." },
  { id: "rain", topic: "Water", method: "Catching rain", sdgs: [6, 11, 13], match: /\b(rain ?water|rain (barrel|garden|tank)s?|caught (the )?rain|collected (the )?rain)\b/i,
    why: "Stored rain fills the gap between wet and dry days. Soil and plants also slow water down, which eases flooding.", limit: "Standing water can attract mosquitoes, so barrels need a lid. Stored rain isn't drinking water.", test: "Pour one bucket on grass and one on pavement. Time how long each takes to disappear." },
  { id: "soap", topic: "Health", method: "Washing hands", sdgs: [3, 6], match: /\b(wash(ed|ing)? (our |their |your )?hands|hand ?washing|soap)\b/i,
    why: "Soap loosens dirt and grease, so germs lift off and rinse away.", limit: "A quick rinse does much less. Rubbing for about 20 seconds makes the difference.", test: "Put a little glitter on your hands. Try water only, then soap for 20 seconds." },
  { id: "litter", topic: "Waste", method: "Picking up litter", sdgs: [12, 14], match: /\b(litter|plastic|rubbish|trash|garbage)\b/i,
    why: "Plastic doesn't rot like leaves do. It breaks into smaller and smaller pieces that are very hard to collect.", limit: "Cleaning helps for a while. It comes back unless something changes at the source.", test: "Count what you find on the same 10 meters each month. Sort it by type to see where it comes from." },
  { id: "repair", topic: "Waste", method: "Repairing things", sdgs: [12], match: /\b(repair\w*|mend(ed|ing)?|upcycl\w*|re-?us(e|ed|ing))\b/i,
    why: "Making a new thing takes materials and energy. Using the old one for longer means fewer new ones are needed.", limit: "How much it helps depends on the thing, and on how long the repair lasts.", test: "Write down each item and what was broken. Ask the owners in a month whether it still works." },
  { id: "compost", topic: "Waste", method: "Composting", sdgs: [2, 12], match: /\bcompost\w*/i,
    why: "Tiny living things eat the scraps and turn them into food for plants. Their work even warms the pile.", limit: "They need air and some water. A soaked, packed pile starts to smell.", test: "Measure the middle and the edge of the pile. Turn it, and measure again in two days." },
  { id: "trees", topic: "Nature", method: "Planting trees", sdgs: [13, 15], match: /\b(plant\w*)\b[^.]{0,30}\b(trees?|seedlings?|saplings?)\b|\b(seedlings|saplings)\b/i,
    why: "Trees take carbon dioxide from the air to grow, and their roots help hold the soil.", limit: "Only trees that survive do this. The first dry season is often the hardest part.", test: "Mark 20 of your trees. Count how many are alive after three months, and after a year." },
  { id: "bees", topic: "Nature", method: "Making room for insects", sdgs: [2, 15], match: /\b(bees?|pollinat\w*|insect hotels?|wild ?flowers?|butterfl(y|ies))\b/i,
    why: "Many plants, including many we eat, need insects to carry pollen between flowers.", limit: "An insect hotel helps only if there are flowers nearby, and it needs cleaning.", test: "Watch one square meter of flowers and one of short grass for ten minutes each. Count the visitors." },
  { id: "birds", topic: "Nature", method: "Helping birds", sdgs: [15], match: /\b(bird ?(box|boxes|house|houses|feeders?|count)|nest(ing)? boxes)\b/i,
    why: "Old trees with holes are rare in many towns. A box can replace a missing place to nest.", limit: "The size of the hole decides which birds can use it, and boxes need shade and quiet.", test: "Check from a distance once a week and write down what you see. Don't open a box that is in use." },
  { id: "mulch", topic: "Food and soil", method: "Looking after soil", sdgs: [2, 15], match: /\b(mulch\w*|covered the soil|garden(ing|s)?|vegetable (patch|bed)s?|raised beds?)\b/i,
    why: "Covered soil stays cooler and loses less water to the sun and wind, so plants need less watering.", limit: "Too much cover right against a stem can make it rot.", test: "Cover one patch with leaves and leave one bare. Water both, then feel the soil two days later." },
  { id: "solar", topic: "Energy", method: "Using the sun", sdgs: [7, 13], match: /\b(solar (cooker|oven|panel|lamp|light|power)s?|sun oven)\b/i,
    why: "Dark surfaces take in sunlight and warm up. In a cooker, a clear lid keeps much of that heat inside.", limit: "Clouds, wind and the angle of the sun change the result a lot.", test: "Melt chocolate in two boxes, one lined with foil and one without. Time both." },
  { id: "bike", topic: "Energy", method: "Going without a car", sdgs: [11, 13], match: /\b(cycl(ed|ing) (to|there|instead)|bik(ed|ing|es?) (to|there|instead)|instead of (the |a |by )?(car|driv\w+)|car.?free)\b/i,
    why: "Most cars burn fuel, which releases carbon dioxide. Walking and cycling release very little.", limit: "What you save depends on the trips you replace, so short, regular trips add up.", test: "Write down your group's trips for a week. Which could be done without a car?" },
  { id: "float", topic: "Building", method: "Building a raft", sdgs: [], match: /\b(rafts?|float(ed|ing|s)?)\b/i,
    why: "A raft floats when it pushes aside water that weighs as much as the raft and its crew.", limit: "It also has to be stable. Weight that is high up or on one side can tip it over.", test: "Load a small box with coins in the middle, then on one side. When does it tip?" },
  { id: "lever", topic: "Building", method: "Using ropes and levers", sdgs: [], match: /\b(levers?|pulleys?|block and tackle|lash(ed|ing|ings)|tripods?)\b/i,
    why: "A lever or pulley lets you use less force over a longer distance.", limit: "Ropes and poles still carry the full load. Check knots, and keep people clear.", test: "Lift the same bag with a short and a long stick over a log. Which is easier?" },
  { id: "compass", topic: "Finding the way", method: "Using a compass", sdgs: [], match: /\b(compass|bearings?)\b/i,
    why: "The needle lines up with the Earth's magnetic field, so it points close to north.", limit: "Phones, knives and cars nearby can pull it off.", test: "Hold a phone near the compass and move it away slowly. When does the needle settle?" },
  { id: "ask", topic: "People", method: "Asking everyone first", sdgs: [16], match: /\b(asked (everyone|each (person|of us|one)|the others|the group)|decided together|went around the circle)\b/i,
    why: "People notice and remember different things. Asking each person before discussing keeps their views separate, so you get more clues.", limit: "It works less well when someone speaks first and the others follow.", test: "Next time, let everyone write their guess before anyone speaks. Compare the guesses." },
  { id: "teach", topic: "People", method: "Teaching someone", sdgs: [4], match: /\b(taught|teach(ing)?|showed (them|him|her|people|children) how|workshop)\b/i,
    why: "Explaining makes you recall an idea and put it in order, so you often learn it better yourself.", limit: "People remember more when they try it than when they only listen.", test: "Teach the same knot twice, once by showing and once by letting them try. Check a week later." },
  { id: "eat", topic: "People", method: "Sharing a meal", sdgs: [3, 11], match: /\b(cooked|shared|warm) [^.]{0,30}\bmeals?\b|\b(ate|eat|eating|dinner|lunch) (together|with)\b|\bsoup\b/i,
    why: "Doing something together gives strangers an easy reason to talk. Regular contact helps people trust each other.", limit: "One meal is a start. Contact that comes back usually matters more than a single event.", test: "Ask guests whether they met someone new. Ask again next time whether they have spoken since." },
];

/** The notes that fit a text, best first. Specific ones hide the general note on the same thing. */
export function findNotes(texts: string[]): Note[] {
  const all = texts.join(" . ");
  const hits = NOTES.filter((n) => n.match.test(all));
  return hits.filter((n) => !(n.id === "trees" && hits.some((h) => h.id === "treesheat"))).slice(0, 3);
}
export const noteById = (id: string) => NOTES.find((n) => n.id === id);
