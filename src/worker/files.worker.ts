import { createDesk, type Request } from './desk.ts';

const desk = createDesk((answer, transfer) => self.postMessage(answer, { transfer }));
self.onmessage = ({ data }: MessageEvent<Request>) => desk(data);
