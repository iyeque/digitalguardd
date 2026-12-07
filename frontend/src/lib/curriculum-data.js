// Curriculum Foundation v1
// Play-based, parent-observed goals for the early years. These are prompts for
// observation and activity planning, not diagnostic assessments.

export const CURRICULUM_CATEGORIES = [
  { id: "communicationLanguage", label: "Communication & Language", shortLabel: "Communication", emoji: "💬", color: "#9CBFA7", group: "eyfs" },
  { id: "personalSocial", label: "Personal, Social & Emotional", shortLabel: "PSED", emoji: "💖", color: "#E89D8A", group: "eyfs" },
  { id: "physicalDevelopment", label: "Physical Development", shortLabel: "Physical", emoji: "🏃", color: "#A1BCE3", group: "eyfs" },
  { id: "literacy", label: "Literacy", shortLabel: "Literacy", emoji: "📚", color: "#C4B0DD", group: "eyfs" },
  { id: "mathematics", label: "Mathematics", shortLabel: "Maths", emoji: "🔢", color: "#F2CA7E", group: "eyfs" },
  { id: "understandingWorld", label: "Understanding the World", shortLabel: "Our World", emoji: "🌍", color: "#82A88D", group: "eyfs" },
  { id: "expressiveArts", label: "Expressive Arts & Design", shortLabel: "Creative", emoji: "🎨", color: "#F0B8C6", group: "eyfs" },
  { id: "lifeSkills", label: "Life Skills", shortLabel: "Life Skills", emoji: "🌱", color: "#D89A5B", group: "life" },
];

export const CURRICULUM_TARGETS = [
  { id: "cl_back_forth", category: "communicationLanguage", label: "Takes part in a back-and-forth conversation", ageMin: 24, ageMax: 42, prompt: "Talk together about something she can see or is doing." },
  { id: "cl_follows_instructions", category: "communicationLanguage", label: "Follows a simple two-part instruction", ageMin: 24, ageMax: 42, prompt: "Try a playful instruction such as ‘get the teddy and put it on the chair’." },
  { id: "psed_names_feelings", category: "personalSocial", label: "Names or shows how she is feeling", ageMin: 24, ageMax: 48, prompt: "Use feeling words during stories and everyday moments." },
  { id: "psed_turn_taking", category: "personalSocial", label: "Begins to take turns with support", ageMin: 24, ageMax: 48, prompt: "Play a short turn-taking game with a ball, puzzle, or song." },
  { id: "pd_self_care", category: "physicalDevelopment", label: "Joins in personal care routines", ageMin: 24, ageMax: 48, prompt: "Invite her to wash hands, brush teeth, or put clothes in the basket." },
  { id: "pd_control_tools", category: "physicalDevelopment", label: "Uses everyday tools with growing control", ageMin: 24, ageMax: 48, prompt: "Offer crayons, spoons, child-safe scissors, or playdough tools." },
  { id: "lit_enjoys_books", category: "literacy", label: "Enjoys sharing books and remembers parts of a story", ageMin: 24, ageMax: 48, prompt: "Pause and invite her to finish a repeated phrase or point to a picture." },
  { id: "lit_marks_meaning", category: "literacy", label: "Makes marks and gives them meaning", ageMin: 24, ageMax: 48, prompt: "Ask what her drawing or scribble represents without correcting it." },
  { id: "math_counts_objects", category: "mathematics", label: "Counts small groups of objects during play", ageMin: 24, ageMax: 48, prompt: "Count steps, snacks, blocks, or toys together." },
  { id: "math_compares", category: "mathematics", label: "Notices differences such as more, less, big, or small", ageMin: 24, ageMax: 48, prompt: "Compare two groups of toys or two everyday objects." },
  { id: "uw_curiosity", category: "understandingWorld", label: "Shows curiosity about people, animals, and nature", ageMin: 24, ageMax: 48, prompt: "Follow her questions and notice changes outdoors." },
  { id: "uw_routines", category: "understandingWorld", label: "Recognises familiar routines and places", ageMin: 24, ageMax: 48, prompt: "Talk about what happens next at home, nursery, or outdoors." },
  { id: "ea_explores_materials", category: "expressiveArts", label: "Explores sound, movement, colour, and materials", ageMin: 24, ageMax: 48, prompt: "Offer music, drawing, water, blocks, or open-ended craft materials." },
  { id: "ea_imaginative_play", category: "expressiveArts", label: "Uses imagination in pretend play", ageMin: 24, ageMax: 48, prompt: "Join her pretend play and let her lead the story." },
  { id: "ls_dressing", category: "lifeSkills", label: "Attempts parts of dressing and undressing", ageMin: 24, ageMax: 48, prompt: "Give extra time to pull up trousers, choose clothes, or put shoes away." },
  { id: "ls_eating", category: "lifeSkills", label: "Participates in eating and drinking routines", ageMin: 24, ageMax: 48, prompt: "Encourage cup, spoon, wiping, and helping to clear the table." },
  { id: "ls_tidy", category: "lifeSkills", label: "Helps to tidy and care for belongings", ageMin: 24, ageMax: 48, prompt: "Use a simple song and one small tidy-up job at a time." },
  { id: "ls_safety", category: "lifeSkills", label: "Begins to recognise everyday safety boundaries", ageMin: 24, ageMax: 48, prompt: "Practise simple rules such as holding hands near roads or stopping at doors." },
];

export const ACTIVITY_CURRICULUM_MAP = {
  alphabet: ["communicationLanguage", "literacy"],
  trace: ["physicalDevelopment", "literacy"],
  numbers: ["mathematics", "communicationLanguage"],
  colors: ["mathematics", "expressiveArts"],
  shapes: ["mathematics", "physicalDevelopment"],
  puzzle: ["mathematics", "physicalDevelopment"],
  animals: ["communicationLanguage", "understandingWorld"],
  rhymes: ["communicationLanguage", "literacy", "expressiveArts"],
  stories: ["communicationLanguage", "literacy", "personalSocial"],
  sketch: ["physicalDevelopment", "expressiveArts"],
};

export const OBSERVATION_STATUSES = [
  { id: "noticed", label: "Noticed", color: "#A1BCE3" },
  { id: "emerging", label: "Emerging", color: "#F2CA7E" },
  { id: "developing", label: "Developing", color: "#E89D8A" },
  { id: "secure", label: "Secure", color: "#9CBFA7" },
];
