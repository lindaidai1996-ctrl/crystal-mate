import type { WeddingPhotoId } from './photo';

export type WeddingMilestone = {
  date?: string;
  title: string;
  text: string;
  note?: string;
  photos: readonly WeddingPhotoId[];
  pairOpeningPhotos?: boolean;
};

export const weddingMilestones: { year: string; entries: WeddingMilestone[] }[] = [
  {
    year: '2021',
    entries: [
      {
        date: '2021-03-28',
        title: '初见',
        text: '那年三月，我们在一场导师培训上相识。那时还不知道，往后的春天，都有你。',
        note: '没有那天的照片，却一直记得那一天。',
        photos: [],
      },
      {
        date: '2021-04-24',
        title: '我们在一起了',
        text: '四月的那场表白，有朋友们悄悄帮忙，也有终于说出口的喜欢。谢谢你们，把我们的开始安排得这样用心。那晚之后，我们有了一个共同的纪念日。',
        note: '致那天一起策划、一起守着秘密的朋友们。',
        photos: ['confession-friends'],
      },
      {
        title: '珠海',
        text: '刚在一起的那年，我们去了珠海。那时看什么都新鲜，看见什么，都想叫你也来看。如今再想起，海与那时的我们，一起留在了那一年。',
        note: '还有许多海，想慢慢陪你看。',
        photos: ['zhuhai-seaside', 'zhuhai-aquarium', 'zhuhai-bike'],
      },
      {
        title: '澳门',
        text: '澳门留着我们刚相恋时的模样。如今已经这样熟悉彼此，偶尔翻到那年的照片，还是觉得，那时的我们真好。',
        photos: ['macau-ruins'],
      },
    ],
  },
  {
    year: '2022',
    entries: [
      {
        title: '潮州',
        text: '恋爱的第二年，一起去了潮州。渐渐习惯了出门有你，也渐渐觉得，两个人在一座城里慢慢消磨时间，就是很好的旅行。',
        note: '留一点闲，给我们。',
        photos: ['chaozhou-door', 'chaozhou-night'],
      },
      {
        date: '2022-08-17',
        title: '大胃王来了',
        text: '八月，大胃王来到我们身边。两个人开始学着一起照顾一个小生命，日子里添了牵挂，也添了许多舍不得。',
        note: '大胃王，因为我姓魏，你姓王。',
        photos: ['dog-smile', 'dog-at-home', 'dog-first-photos'],
      },
    ],
  },
  {
    year: '2023',
    entries: [
      {
        title: '去见彼此的爸妈',
        text: '想让养大我的人认识你，也想认识那些陪你长大的人。这一年，我们第一次去见彼此的爸妈，把心里认定的人带到了家人面前。',
        note: '说起以后的时候，已经把你算在里面。',
        photos: ['meet-parents-outside', 'meet-parents-home'],
      },
      {
        title: '一起去卖气球',
        text: '这一年，我们还和朋友一起摆摊卖了气球。如今想起，恋爱里竟还有这样一段。',
        photos: ['balloons-light', 'balloons-night', 'balloons-stall'],
      },
      {
        title: '云南',
        text: '云南的山野辽阔，足够我们暂时忘记日常。那几天，只想和你走走停停，把归期放得再晚一点。',
        note: '下次再来，还是我们。',
        photos: ['yunnan-jump', 'yunnan-field', 'yunnan-portrait', 'yunnan-pond', 'yunnan-red'],
        pairOpeningPhotos: true,
      },
    ],
  },
  {
    year: '2024',
    entries: [
      {
        title: '常常去走山路',
        text: '这一年，我们常常去走山路。陡坡上拉一把，难走的地方互相扶着。回头想起那些险路，也总记得伸过来的那只手。',
        note: '路还长，我们慢慢走。',
        photos: [
          'hike-path',
          'hike-rain',
          'hike-bamboo',
          'hike-group-start',
          'hike-group-steps',
          'hike-wooded-slope',
        ],
      },
      {
        title: '苏州',
        text: '想起苏州，心里便有了一点闲意。和你出门，渐渐不再只想着去过哪里，也想多留一点时间，好好待在一起。',
        note: '借一段江南的时光，与你闲度。',
        photos: ['suzhou-garden', 'suzhou-lane', 'suzhou-roof', 'suzhou-arch', 'suzhou-blossoms'],
      },
      {
        title: '桂林',
        text: '一程桂林山水，归于你我。往后再提起，不必从头细数，你早已身在其中',
        note: '好多回忆，都可以从“我们那次”说起。',
        photos: ['guilin-tree', 'guilin-street', 'guilin-lotus', 'guilin-riverside'],
      },
      {
        title: '第一次一起滑雪',
        text: '这一年，第一次一起滑雪。已经相伴几年，还有许多事，我们都才刚刚开始。',
        photos: ['first-ski'],
      },
      {
        title: '邓紫棋演唱会',
        text: '赴一场期待很久的演唱，有你相伴。人海喧嚣汹涌，喜欢的歌，身边的你，都在今晚。',
        note: '“爱能克服远距离，多远都要在一起。”——《多远都要在一起》',
        photos: ['concert-gem'],
      },
      {
        title: '许嵩演唱会',
        text: '许嵩的歌里，有我们各自的青春。那些年还不认识彼此，如今终于坐在一起，赴了这场迟来的约。',
        note: '“我愿意，化浮萍躺湖心，只陪你泛岁月的涟漪。”——《山水之间》',
        photos: ['concert-xu', 'concert-xu-stage', 'concert-xu-screen'],
      },
      {
        title: '两家人第一次见面',
        text: '两家人第一次见面。各自被家人爱着长大的我们，走到这里。我们各自喊了许多年的“爸妈”，往后，也要一起喊了。',
        note: '谢谢爸妈，把我们喜欢的人好好养大。',
        photos: ['families-together'],
      },
    ],
  },
  {
    year: '2025',
    entries: [
      {
        title: '哈尔滨',
        text: '这一趟，我们一路向北，到了哈尔滨。从最初一起去的珠海，到如今的北方，地图上的地名，一个个有了我们的往事。',
        photos: [
          'harbin-winter',
          'harbin-marker',
          'harbin-landscape',
          'harbin-autumn',
          'harbin-waterfront',
        ],
      },
    ],
  },
  {
    year: '2026',
    entries: [
      {
        title: '王力宏演唱会',
        text: '恋爱时听的情歌，一直听到了准备结婚。这一年，我们一起去听王力宏。同一首歌，身边还是同一个人。',
        note: '“就是爱你爱着你，不弃不离。”——《就是爱你》',
        photos: ['concert-wang'],
      },
      {
        date: '2026-05',
        title: '新疆旅拍',
        text: '五月，和朋友们一起去了新疆，拍下我们的婚纱照。一起旅行了这些年，这一次，照片里的我们穿上了婚纱。',
        note: '远山与湖之间，留下了将要成婚的我们。',
        photos: ['mountain-embrace', 'meadow-together'],
      },
      {
        date: '2026-11-06',
        title: '我们领证了',
        text: '十一月六日，我们领证了。从相识到这一天，已经五年多。那年春天认识的人，成了家人。',
        photos: ['married'],
      },
    ],
  },
];
