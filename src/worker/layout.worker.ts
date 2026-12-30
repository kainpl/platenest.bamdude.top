import type { LayoutRequest } from './layout.ts';
import { answerLayout } from './search.ts';

self.onmessage = ({ data }: MessageEvent<LayoutRequest>) => answerLayout(data, (message) => self.postMessage(message));
