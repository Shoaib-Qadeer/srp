import type { KindId, SpiceId } from "@/lib/catalog";

export const IDEAS: { title: string; kind: KindId; spice: SpiceId; why: string; steps: string[] }[] = [
  { title: "Map the cool places", kind: "service", spice: "intellectual", why: "Find out where people can rest from the heat in your neighborhood.", steps: ["Walk one route together", "Mark shade, water and benches", "Show the map to neighbors and ask what is missing"] },
  { title: "Repair café for one afternoon", kind: "build", spice: "social", why: "Fix things together so that fewer of them are thrown away.", steps: ["Ask who can repair what", "Borrow a room and tools", "Write down what could be saved, and what could not"] },
  { title: "Silent sunrise walk", kind: "hike", spice: "spiritual", why: "An hour without talking shows how differently people notice the same place.", steps: ["Choose a short, safe path", "Walk without words or phones", "Share one thing each at the end"] },
  { title: "Stories from older neighbors", kind: "service", spice: "emotional", why: "Learn how your area has changed from people who were there.", steps: ["Ask a residents' group if they would like to join", "Prepare three open questions", "Give the stories back to the people who told them"] },
  { title: "One square meter of wild", kind: "nature", spice: "physical", why: "A small patch can show what comes back when it is left alone.", steps: ["Get permission for a patch of ground", "Count what lives there now", "Return each month and count again"] },
  { title: "Swap a skill evening", kind: "event", spice: "social", why: "Everyone teaches one thing they know in ten minutes.", steps: ["Ask each person what they could teach", "Make a simple schedule", "End with what surprised you"] },
  { title: "The no-waste camp meal", kind: "camp", spice: "character", why: "Plan a meal for everyone and end with an empty bin.", steps: ["Weigh what you usually throw away", "Plan portions together", "Compare at the end, without blame"] },
  { title: "Follow the litter upstream", kind: "water", spice: "intellectual", why: "Cleaning helps for a day. Finding the source can help for longer.", steps: ["Pick one stretch of water", "Sort what you find by type", "Walk upstream to see where it starts"] },
  { title: "Game anyone can play", kind: "games", spice: "social", why: "Change a favorite game until nobody is left out.", steps: ["Play it once and notice who sits out", "Change one rule at a time", "Write the new rules down for others"] },
  { title: "Build a bench where people wait", kind: "build", spice: "physical", why: "A place to sit can matter a lot to someone who gets tired.", steps: ["Ask where people wish they could sit", "Get permission", "Build it with the people who will use it"] },
  { title: "Night sky without a phone", kind: "camp", spice: "spiritual", why: "Find your way around the sky as people did for thousands of years.", steps: ["Check the weather and the moon", "Learn five stars beforehand", "Teach them to someone who came along"] },
  { title: "Hard conversations by the fire", kind: "event", spice: "emotional", why: "Practice disagreeing without falling out.", steps: ["Choose a question without a right answer", "Repeat what the last person said before replying", "Ask what changed your mind, if anything"] },
  { title: "Lost on purpose", kind: "hike", spice: "character", why: "Practice deciding together when the way is not clear.", steps: ["Choose a safe area with a clear edge", "Hand the map to someone new", "Talk about how you decided"] },
  { title: "Bird count before breakfast", kind: "nature", spice: "physical", why: "Your count can add to what is known about birds near you.", steps: ["Learn six common birds", "Count for thirty minutes", "Send the count to a local nature group"] },
];

/** One small question a day. */
export const SPARKS = [
  "What did you do today that you would not have done a year ago?", "Who made something easier for you today? How?", "What did you change your mind about this week?",
  "When did you ask for help lately?", "What did you notice today that others walked past?", "What was harder than you expected this week?",
  "What did you make, fix or finish recently?", "When were you patient today?", "What would you like to understand better?", "Where did you feel at home this week?",
  "What did you say no to lately?", "Who could use a kind word from you?", "What mistake taught you something this month?", "What did you do slowly today, on purpose?",
  "When did your group need you, even in a small way?", "What are you carrying that you could share?", "What made you curious today?", "Which place outdoors do you miss?",
  "What did you hear today that you want to remember?", "What would you do differently about yesterday?", "What did you do when a plan fell apart?",
];
