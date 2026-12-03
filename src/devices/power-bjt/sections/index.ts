// 第 2 章：功率 BJT。各节内容见 s21…，界面文字见 ui*.ts
import type { ChapterContent } from '../../common/content'
import { S21 } from './s21'
import { S22 } from './s22'
import { S23 } from './s23'
import { S24 } from './s24'
import { S25 } from './s25'
import { S26 } from './s26'
import type { Section } from './types'

export const CHAPTER: ChapterContent<Section> = {
  name: { zh: '功率 BJT', en: 'Power BJT' },
  tagline: {
    zh: '一个很薄的基区，让小小的基极电流控制大得多的集电极电流——最早普及的全控型电力电子开关。',
    en: 'A thin base lets a small base current control a much larger collector current — the first widespread fully controllable power switch.',
  },
  sections: [S21, S22, S23, S24, S25, S26],
}
