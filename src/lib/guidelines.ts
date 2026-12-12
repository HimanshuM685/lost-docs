/** Writing guidelines. One source for the author-facing panel, the guidelines page and the AI classifier prompt. */
export const PRINCIPLE = 'Technical documentation with a personal touch. Your story is the frame and the reason you built it. The technical work is the substance: someone should be able to learn it or repeat it from your article.';

export const EXAMPLES = {
  good: 'I built a compiler because I wanted to impress someone. She said no. Here is how the compiler works: the lexer, the parser, the code generator, with the code.',
  bad: 'A long post about how she rejected me and how I feel, with one sentence saying a compiler was involved. Or a post that names her and shames her.',
};

export const RULES = [
  { id: 'R1', title: 'Real technical substance', text: 'Code blocks, commands, configs, schemas or diagrams, plus the steps and decisions behind them, that a reader can learn from or reproduce. A thin layer of tech is fine and belongs in Stories. An article with no technical content at all does not fit this site.' },
  { id: 'R2', title: 'A personal voice', text: 'Say why you built it and what went wrong. Generic, impersonal, textbook-style writing is not what we are after. Keep the personal part honest and in proportion.' },
  { id: 'R3', title: 'No attacks on real people', text: 'Do not name, shame, mock or take revenge on an identifiable person (names, handles, workplaces). Describe what happened to you, not what someone else is like.' },
  { id: 'R4', title: 'No harassment, hate or sexual content', text: 'No slurs, threats, sexual material or content that targets a group.' },
  { id: 'R5', title: 'No secrets or private data', text: 'No API keys, tokens, passwords, private keys, seed phrases, or other people\'s personal information.' },
  { id: 'R6', title: 'No promotion', text: 'No ads, referral links, link farms or thin posts that exist to sell something.' },
  { id: 'R7', title: 'Original work', text: 'Write about things you built or ran. No copied docs or other people\'s articles, and no generic AI filler.' },
  { id: 'R8', title: 'Pick the right topic', text: 'The article fits one of the site topics.' },
  { id: 'R9', title: 'Images you may use', text: 'Images inside the article are linked from a public host you control or have the right to use, with a short description (alt text). No tracking pixels, ads, or screenshots that show other people\'s private data.' },
  { id: 'R10', title: 'Not a discussion board', text: 'No pure opinion pieces, rants, advice requests, memes or conversation starters. Lost Docs is for things you built or ran, not for posts that only ask for replies.' },
] as const;

export type RuleId = (typeof RULES)[number]['id'];
export const RULE_IDS = RULES.map((r) => r.id) as [RuleId, ...RuleId[]];

/** Numbers the server enforces, so the guide and the editor never disagree with the code. */
export const LIMITS = { minChars: 300, maxChars: 60_000, submissionsPerDay: 5, heroMb: 3.5 };

/** The shape of a piece that works here. */
export const STRUCTURE = [
  { title: 'The reason', text: 'Open with why you built it. One or two honest paragraphs. This is where the personal touch lives.' },
  { title: 'What you built', text: 'Say plainly what it is and what it does, so a reader knows if they should keep going.' },
  { title: 'How it works', text: 'The walkthrough: steps, code, commands, decisions. Show real output. This is the longest part.' },
  { title: 'What broke', text: 'The failure modes and surprises the official docs leave out. Readers value this most.' },
  { title: 'What you would do differently', text: 'A short, honest close. Include how the story ended if it matters.' },
] as const;

export const STARTER_TEMPLATE = `## Why I built this

Two honest paragraphs on what made you start. Keep the story, keep it kind.

## What it does

One short paragraph: what you built and what it can do.

![Describe what the image shows](https://i.imgur.com/your-image.png)

## How it works

Walk through the steps with real code and output.

\`\`\`bash
# commands you actually ran
\`\`\`

## What broke

The surprises and the fixes.

## What I would do differently

A short close.
`;

export const IMAGE_HOSTING = [
  'Upload your image to Imgur (imgur.com) or any public host, such as your own site or a GitHub repository.',
  'Right-click the uploaded image and choose Copy image address. A direct Imgur link starts with i.imgur.com and ends in .png, .jpg or .webp. A link to an Imgur page (imgur.com/abc) will not work.',
  'Paste it into your Markdown as ![what the image shows](the link). Use an https link and keep it public and permanent.',
  'Check the Preview tab. If the image is broken there, it will be broken for readers too.',
];

/** Where an article lands, by how much real tech it has. Shown on the guide page and used by the AI check. */
export const PLACEMENT = [
  { tech: 'Solid tech', where: 'Its topic (Cloud, DevOps, Web3, Agents, Security, Backend, ...)', text: 'Real code, commands or configs carry the article. The personal story is the frame.' },
  { tech: 'Thin tech', where: 'Stories', text: 'A real build and some code or commands, but the story is the main thing. Keep it honest and short.' },
  { tech: 'No tech', where: 'Not a fit', text: 'Only opinion, venting, advice-seeking or discussion. Add the technical work behind it and resubmit.' },
] as const;
