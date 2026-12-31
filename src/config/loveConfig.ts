export interface MemoryItem {
  id: number;
  month: string;
  image: string;
  caption: string;
  dateTag?: string;
}

export interface LoveConfig {
  boyName: string;
  girlName: string;
  websiteTitle: string;
  openingLines: string[];
  openingSubtext: string;
  enterButtonText: string;
  startingYear: number;
  celebrationYear: number;
  benchQuote: string;
  countdownPrompt: string;
  finaleHeadline: string;
  finaleSubtext: string[];
  loveLetterTitle: string;
  loveLetterBody: string;
  loveLetterSignOff: string;
  bannerTitle: string;
  bannerMessage: string;
  proposalBubbleText: string;
  foreverQuestion: string;
  answerPlaceholder: string;
  sendButtonText: string;
  whatsappNumber: string; // digits with country code, e.g. '918825642045'
  musicPath: string;
  memories: MemoryItem[];
}

export const loveConfig: LoveConfig = {
  boyName: 'Dharun',
  girlName: 'Harini',
  websiteTitle: 'Our Little Universe – 2027',
  openingLines: [
    'I planted a whole year of memories',
    'in a little garden for you.',
  ],
  openingSubtext: 'Ready to walk through our year together?',
  enterButtonText: 'Enter Our Garden ♡',
  startingYear: 2026,
  celebrationYear: 2027,
  benchQuote: 'Some moments deserve to last forever.',
  countdownPrompt: 'Press E to start our New Year ♡',
  finaleHeadline: 'Happy New Year 2027, My Love ❤️',
  finaleSubtext: [
    'Another year.',
    'Another 365 days.',
    'And I still want every one of them with you.',
  ],
  loveLetterTitle: 'Hi Maa,',
  loveLetterBody: `I'm very sorry that I became sick and put you through so much stress and worry. I know how hard it was on your mind and how difficult things felt, and I am truly, very sorry for everything.

I believe this new year is going to be our perfect year — and I promise I will make sure everything goes well, gently, and beautifully for us in 2027.

I'm sorry, and Happy New Year, my girl. I love you so much.`,
  loveLetterSignOff: 'Lots of love,\nDharun ♡',
  bannerTitle: 'Our Little Universe',
  bannerMessage: 'Every step beside you\nturned 2026 into magic ♡',
  proposalBubbleText: 'I love you Harini, Happy New Year. Will you be my forever?',
  foreverQuestion: 'Will you be mine forever?',
  answerPlaceholder: 'Type your answer here… ♡',
  sendButtonText: 'Send',
  // WhatsApp redirect target (country code + number, digits only — India +91 8825642045)
  whatsappNumber: '918825642045',
  // Optional: drop your MP3 into public/audio/our-song.mp3 and set musicPath: '/audio/our-song.mp3'.
  // When empty, the built-in soft procedural romantic piano music plays seamlessly with zero 404s.
  musicPath: '',
  memories: [
    {
      id: 1,
      month: 'January',
      image: '/memories/january.jpg',
      caption: 'Where our story began.',
      dateTag: 'Chapter I · 2026',
    },
    {
      id: 2,
      month: 'February',
      image: '/memories/february.jpg',
      caption: 'The little moments that became everything.',
      dateTag: 'Chapter II · 2026',
    },
    {
      id: 3,
      month: 'March',
      image: '/memories/march.jpg',
      caption: 'Our favourite place, our favourite evening.',
      dateTag: 'Chapter III · 2026',
    },
    {
      id: 4,
      month: 'April',
      image: '/memories/april.jpg',
      caption: 'I still remember that smile.',
      dateTag: 'Chapter IV · 2026',
    },
    {
      id: 5,
      month: 'May',
      image: '/memories/may.jpg',
      caption: 'Every ordinary day felt special with you.',
      dateTag: 'Chapter V · 2026',
    },
    {
      id: 6,
      month: 'June',
      image: '/memories/june.jpg',
      caption: 'Half a year, a thousand memories.',
      dateTag: 'Chapter VI · 2026',
    },
    {
      id: 7,
      month: 'July',
      image: '/memories/july.jpg',
      caption: 'My favourite person, always.',
      dateTag: 'Chapter VII · 2026',
    },
    {
      id: 8,
      month: 'August',
      image: '/memories/august.jpg',
      caption: 'More laughter, more adventures.',
      dateTag: 'Chapter VIII · 2026',
    },
    {
      id: 9,
      month: 'September',
      image: '/memories/september.jpg',
      caption: 'Through everything, together.',
      dateTag: 'Chapter IX · 2026',
    },
    {
      id: 10,
      month: 'October',
      image: '/memories/october.jpg',
      caption: 'You made my world a little brighter.',
      dateTag: 'Chapter X · 2026',
    },
    {
      id: 11,
      month: 'November',
      image: '/memories/november.jpg',
      caption: 'Grateful for every moment.',
      dateTag: 'Chapter XI · 2026',
    },
    {
      id: 12,
      month: 'December',
      image: '/memories/december.jpg',
      caption: 'And I would choose you all over again.',
      dateTag: 'Chapter XII · 2026',
    },
  ],
};
