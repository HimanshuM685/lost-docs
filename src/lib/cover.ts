/** Color-block tone for imageless stories. Fixed per topic so a topic always reads the same. */
export type Tone = 'teal' | 'ink' | 'deep' | 'mist';

const BY_TOPIC: Record<string, Tone> = { cloud: 'teal', devops: 'ink', web3: 'deep', agents: 'mist', security: 'ink', backend: 'teal', frontend: 'deep', systems: 'mist', data: 'teal', tooling: 'ink', stories: 'deep' };

export const coverTone = (topicSlug: string): Tone => BY_TOPIC[topicSlug] ?? 'teal';
