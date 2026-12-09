// Curriculum Planner v1
// Flexible, play-based invitations for the 2–3 year stage.
// These are suggestions for parent-child play and observation, not assessments.

export const AGE_BANDS = [
  { id: "2-3", label: "2–3 years", minMonths: 24, maxMonths: 35 },
  { id: "3-4", label: "3–4 years", minMonths: 36, maxMonths: 47 },
  { id: "4-5", label: "4–5 years", minMonths: 48, maxMonths: 60 },
];

export const CURRICULUM_PLAN_2_3 = [
  {
    id: "talk-and-find",
    day: "Monday",
    title: "Talk and find",
    category: "communicationLanguage",
    categoryLabel: "Communication",
    duration: "10 minutes",
    materials: "Two familiar toys or household objects",
    invitation: "Hide one object under a cloth, then talk together about where it is and what it is doing.",
    steps: [
      "Offer two objects and let Elise choose one.",
      "Use short back-and-forth questions: What is it? Where did it go?",
      "Pause long enough for her to point, gesture, or answer in her own way.",
    ],
    lookFor: "Back-and-forth interaction, new words, gestures, or following a simple two-part instruction.",
    targetId: "cl_back_forth",
    followUp: "Repeat the game with a favourite book or during tidy-up time.",
  },
  {
    id: "move-like-animals",
    day: "Tuesday",
    title: "Move like animals",
    category: "physicalDevelopment",
    categoryLabel: "Physical",
    duration: "10–15 minutes",
    materials: "Open floor space and animal pictures or toys",
    invitation: "Choose an animal and move like it: stomp, crawl, stretch, tiptoe, or jump.",
    steps: [
      "Let Elise choose the first animal.",
      "Copy her movement before offering a new one.",
      "Finish with a slow stretch and a drink of water.",
    ],
    lookFor: "Balance, coordination, confidence, body awareness, and enjoyment of movement.",
    targetId: "gm_jumps",
    followUp: "Make a simple indoor or outdoor obstacle path using cushions or safe objects.",
  },
  {
    id: "feelings-with-teddies",
    day: "Wednesday",
    title: "Feelings with teddies",
    category: "personalSocial",
    categoryLabel: "PSED",
    duration: "10 minutes",
    materials: "A teddy, doll, or favourite soft toy",
    invitation: "Act out a small everyday problem and help the toy name or show a feeling.",
    steps: [
      "Make the toy feel happy, sad, tired, or cross.",
      "Ask what might help, without expecting a perfect answer.",
      "Offer comfort language such as ‘You are safe. I am here.’",
    ],
    lookFor: "Recognising feelings, seeking comfort, showing empathy, or using words and gestures to communicate needs.",
    targetId: "psed_names_feelings",
    followUp: "Notice and name feelings naturally during meals, dressing, and transitions.",
  },
  {
    id: "snack-helper",
    day: "Thursday",
    title: "Snack helper",
    category: "lifeSkills",
    categoryLabel: "Life skills",
    duration: "10 minutes",
    materials: "Cup, spoon, napkin, and a small snack",
    invitation: "Invite Elise to help prepare, serve, eat, and clear away one simple snack.",
    steps: [
      "Give one manageable job, such as carrying a napkin or placing a cup.",
      "Let her try before helping.",
      "Celebrate participation rather than neatness or speed.",
    ],
    lookFor: "Joining routines, using a cup or spoon, making choices, and helping to tidy belongings.",
    targetId: "ls_eating",
    followUp: "Add one small dressing or tidy-up job to the next routine.",
  },
  {
    id: "sort-and-count",
    day: "Friday",
    title: "Sort and count",
    category: "mathematics",
    categoryLabel: "Maths",
    duration: "10 minutes",
    materials: "Blocks, socks, lids, or other safe household objects",
    invitation: "Sort a small collection by colour, size, or type, then count together while touching each object.",
    steps: [
      "Start with three to five objects.",
      "Follow Elise’s idea if she sorts them differently.",
      "Use words such as more, less, big, small, same, and different.",
    ],
    lookFor: "Matching, comparing, one-to-one counting, persistence, and language about quantity.",
    targetId: "math_counts_objects",
    followUp: "Count real objects during a walk, bath time, or putting toys away.",
  },
  {
    id: "story-and-make",
    day: "Saturday",
    title: "Story and make",
    category: "literacy",
    categoryLabel: "Literacy and creativity",
    duration: "15 minutes",
    materials: "A favourite book, paper, and crayons or playdough",
    invitation: "Share a short story, then invite Elise to make a mark, shape, sound, or pretend scene from it.",
    steps: [
      "Pause for repeated phrases and let her turn pages.",
      "Ask what she remembers or what might happen next.",
      "Accept scribbles, marks, movement, or pretend play as meaningful responses.",
    ],
    lookFor: "Enjoying books, remembering parts of a story, making marks with meaning, and imaginative play.",
    targetId: "lit_enjoys_books",
    followUp: "Revisit the same story later and compare what she notices or remembers.",
  },
];

export const getPlanForAge = (months) => {
  if (months >= 24 && months <= 35) return CURRICULUM_PLAN_2_3;
  // Later age bands intentionally fall back to the current play plan until their
  // content is authored, rather than pretending the 2–3 plan is age-complete.
  return CURRICULUM_PLAN_2_3;
};
