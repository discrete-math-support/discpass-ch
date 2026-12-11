/**
 * Deterministic layout of the concept map: one lane per chapter, one box per
 * topic (two-level section), concept nodes in a grid inside each box.
 */
import { CHAPTERS, TOPICS } from './index';

export const NODE_W = 46;
export const NODE_H = 24;
const GAP_X = 8;
const GAP_Y = 10;
const PER_ROW = 5;
const BOX_PAD = 12;
const BOX_HEAD = 34;
const LANE_GAP = 36;
const BOX_GAP = 16;
export const LANE_W = PER_ROW * NODE_W + (PER_ROW - 1) * GAP_X + 2 * BOX_PAD;
export const LANE_HEAD = 44;

export interface NodeBox {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface TopicBox {
  readonly id: string;
  readonly title: string;
  readonly chapter: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly starred: boolean;
}

export interface MapLayout {
  readonly width: number;
  readonly height: number;
  readonly lanes: readonly { chapter: number; title: string; x: number }[];
  readonly topics: readonly TopicBox[];
  readonly nodes: ReadonlyMap<string, NodeBox>;
}

export function computeLayout(): MapLayout {
  const nodes = new Map<string, NodeBox>();
  const topics: TopicBox[] = [];
  const lanes: { chapter: number; title: string; x: number }[] = [];
  let height = 0;
  CHAPTERS.forEach((ch, laneIndex) => {
    const x = laneIndex * (LANE_W + LANE_GAP);
    lanes.push({ chapter: ch.n, title: ch.short, x });
    let y = LANE_HEAD;
    for (const topic of TOPICS.filter((t) => t.chapter === ch.n && t.concepts.length > 0)) {
      const rows = Math.ceil(topic.concepts.length / PER_ROW);
      const h = BOX_HEAD + rows * NODE_H + (rows - 1) * GAP_Y + BOX_PAD;
      topic.concepts.forEach((c, i) => {
        nodes.set(c.id, {
          id: c.id,
          x: x + BOX_PAD + (i % PER_ROW) * (NODE_W + GAP_X),
          y: y + BOX_HEAD + Math.floor(i / PER_ROW) * (NODE_H + GAP_Y),
        });
      });
      topics.push({
        id: topic.id,
        title: topic.title,
        chapter: ch.n,
        x,
        y,
        w: LANE_W,
        h,
        starred: topic.starred,
      });
      y += h + BOX_GAP;
    }
    height = Math.max(height, y);
  });
  return { width: CHAPTERS.length * (LANE_W + LANE_GAP) - LANE_GAP, height, lanes, topics, nodes };
}
