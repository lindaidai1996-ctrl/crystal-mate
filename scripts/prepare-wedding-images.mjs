import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public/wedding');
const weddingPhotos = [
  { id: 'mountains', file: '结婚照23.jpg', alt: '我们捧着花并肩站在雪山前' },
  { id: 'mountain-embrace', file: '结婚照10.jpg', alt: '我们在雪山前相拥，手里捧着黄花' },
  { id: 'meadow-bouquet', file: '结婚照1.jpg', alt: '穿婚纱的她坐在草地上举起捧花' },
  { id: 'meadow-flowers', file: '结婚照4.jpg', alt: '在雪山脚下的草地上，他单膝跪地递来一束花' },
  { id: 'meadow-together', file: '结婚照26.jpg', alt: '我们坐在草地上，相视而笑' },
  { id: 'mountain-smile', file: '结婚照27.jpg', alt: '我们拿着捧花，在草地上转头看向彼此' },
  { id: 'lake', file: '结婚照17.jpg', alt: '湖边，他单膝跪地牵起她的手' },
  { id: 'lake-bouquet', file: '结婚照16.jpg', alt: '我们背对镜头面向湖水，他把一束花藏在身后' },
  { id: 'lake-bubbles', file: '结婚照14.jpg', alt: '她坐在湖边的花地里，面前飘着泡泡' },
  { id: 'lake-meadow', file: '结婚照18.jpg', alt: '白色裙摆铺在湖边开满黄花的草地上' },
  { id: 'lake-double-happiness', file: '结婚照19.jpg', alt: '我们在湖边一起举起一枚红色双喜字' },
  { id: 'lake-veil', file: '结婚照20.jpg', alt: '戴着头纱的她望向蓝色湖面' },
  { id: 'married', file: '结婚证3.jpg', alt: '红幕前，她托着脸靠在他身边' },
  { id: 'registration-portrait', file: '结婚证1.jpg', alt: '我们端端正正地并肩坐在红幕前' },
  { id: 'registration-booklets', file: '结婚证2.jpg', alt: '我们靠在一起，各自举起一本红色结婚证' },
  { id: 'registration-note', file: '结婚证4.jpg', alt: '我们举着写有“我们结婚啦”的红纸' },
  { id: 'registration-playful', file: '结婚证5.jpg', alt: '红幕前，她指着他的脸，两人看向镜头' },
  {
    id: 'registration-banners',
    file: '结婚证6.jpg',
    alt: '我们靠在一起，举着写有“娶了”和“嫁了”的红纸',
  },
];
const historyPhotos = [
  ['confession-friends', '2021-04-24-表白姐妹团.jpg', '表白那天，几位朋友在 KTV 里合影'],
  ['zhuhai-aquarium', '2021-珠海.jpg', '我们在蓝色灯光下合影'],
  ['zhuhai-seaside', '2021-珠海2.jpg', '我们靠在珠海的海边栏杆旁'],
  ['zhuhai-bike', '2021-珠海3.jpg', '珠海，一辆自行车沿着绿树间的小路骑远'],
  ['macau-ruins', '2021-澳门.jpg', '澳门夜色里，我们在大三巴牌坊前合影'],
  ['chaozhou-door', '2022-潮州.jpg', '我们坐在潮州一扇贴着红对联的门前'],
  ['dog-at-home', '2022-养狗.jpg', '走廊里，大胃王在我们前面'],
  ['dog-first-photos', '2022-养狗2.jpg', '我们笑着和大胃王合影'],
  ['dog-smile', '2022-养狗3.jpg', '大胃王张着嘴看向镜头'],
  ['meet-parents-outside', '2023-见父母.jpg', '第一次见父母时留在户外的照片'],
  ['meet-parents-home', '2023-见父母2.jpg', '穿着粉色外套的家人在桌边'],
  ['balloons-night', '2023-气球摆摊.jpg', '我们在夜里提着成束的气球'],
  ['balloons-light', '2023-气球摆摊2.jpg', '街边的黄色气球亮着灯'],
  ['yunnan-jump', '2023-云南-1.jpg', '云南的蓝天和红草之间，他跳了起来'],
  ['yunnan-field', '2023-云南-2.jpg', '她站在红草与蓝天之间'],
  ['yunnan-portrait', '2023-云南-3.jpg', '我们靠在一起留影'],
  ['yunnan-pond', '2023-云南-4.jpg', '我们在铺满叶片的池塘旁留影'],
  ['yunnan-red', '2023-云南-5.jpg', '红色背景前，我们笑着合影'],
  ['hike-rain', '徒步1.jpg', '徒步时，大家撑着伞一起合影'],
  ['hike-bamboo', '徒步2.jpg', '我们站在竹林前'],
  ['hike-path', '徒步3.jpg', '几个人沿着林间小路往前走'],
  ['hike-mountains', '徒步4.jpg', '我们在山景前举起手臂'],
  ['suzhou-garden', '2024-苏州.jpg', '苏州的树荫下，我们在花丛旁合影'],
  ['guilin-tree', '2024-桂林.jpg', '桂林草地上的一棵大树和两个人'],
  ['guilin-street', '2024-桂林2.jpg', '桂林游玩时拍下的街景与合影'],
  ['first-ski', '2024-滑雪.jpg', '头一次一起滑雪，我们穿着蓝色雪服合影'],
  ['concert-gem', '2024-邓紫棋演唱会.jpg', '在邓紫棋演唱会的看台上，我们靠在一起'],
  ['concert-xu', '2024-许嵩演唱会.jpg', '我们在许嵩演唱会场内合影'],
  ['families-together', '2024-两家人见面.jpg', '两家人第一次见面时的合照'],
  ['harbin-marker', '2025-哈尔滨.jpg', '我们在界碑两旁合影'],
  ['harbin-winter', '2025-哈尔滨2.jpg', '哈尔滨旅行时，我们穿着厚外套合影'],
  ['harbin-landscape', '2025-哈尔滨3.jpg', '哈尔滨旅途中拍下的弯曲道路和水岸'],
  ['concert-wang', '2026-王力宏演唱会.jpg', '王力宏演唱会现场亮着的舞台'],
].map(([id, file, alt]) => ({ id, file, alt }));

const additionalHistoryPhotos = [
  ['chaozhou-night', '潮州1.jpg', '夜色中亮着灯的潮州古楼'],
  ['balloons-stall', '卖气球1.jpg', '粉色摊位后的伙伴们'],
  ['hike-group-start', '徒步1.jpg', '徒步伙伴们在路边合影'],
  ['hike-group-steps', '徒步2.jpg', '徒步伙伴们在台阶上合影'],
  ['hike-wooded-slope', '徒步3.jpg', '沿着树林间的山坡小径徒步'],
  ['suzhou-lane', '苏州1.jpg', '苏州小巷里的背影'],
  ['suzhou-roof', '苏州2.jpg', '蓝天下的飞檐和黄墙'],
  ['suzhou-arch', '苏州3.jpg', '透过黄墙门洞望见绿树'],
  ['suzhou-blossoms', '苏州4.jpg', '屋檐旁映着蓝天的花枝'],
  ['guilin-lotus', '桂林1.jpg', '荷叶间的侧影'],
  ['guilin-riverside', '桂林2.jpg', '牵着手站在桂林山水前'],
  ['concert-xu-stage', '许嵩1jpg.jpg', '许嵩演唱会的舞台和大屏'],
  ['concert-xu-screen', '许嵩2.jpg', '许嵩演唱会上亮着彩灯的大屏'],
  ['harbin-autumn', '哈尔滨1.jpg', '哈尔滨旅途中，蓝天下的回眸'],
  ['harbin-waterfront', '哈尔滨2.jpg', '哈尔滨水岸边，穿浅色毛绒帽的照片'],
  ['registration-celebration', '结婚照1.JPG', '桌上的领证纪念相框、鲜花和甜点'],
  ['registration-photo-board', '结婚照2.jpg', '我们在结婚证造型的相框里合影'],
  ['registration-table', '结婚照3.JPG', '桌上的结婚证、婚戒和红双喜'],
  ['registration-rings', '结婚照4.JPG', '两枚婚戒放在支起的红色结婚证下'],
].map(([id, file, alt]) => ({ id, file, alt }));

const sources = [
  { folder: 'wedding-picture', photos: weddingPhotos },
  { folder: 'wedding-history', photos: historyPhotos },
  { folder: 'wedding-histroy-2', photos: additionalHistoryPhotos },
];
await mkdir(output, { recursive: true });
const manifest = {};
for (const { folder, photos } of sources) {
  for (const photo of photos) {
    manifest[photo.id] = await generatePhoto(photo, folder);
  }
}
await writeFile(
  path.join(root, 'src/components/wedding/photos.json'),
  JSON.stringify(manifest, null, 2) + '\n',
);

async function generatePhoto(photo, folder) {
  const original = await readFile(path.join(root, folder, photo.file));
  const { autoOrient } = await sharp(original).metadata();
  const widths = [
    ...new Set([360, 640, 960, 1600].map((width) => Math.min(width, autoOrient.width))),
  ];
  const variants = [];
  for (const width of widths) {
    const { data, info } = await sharp(original)
      .autoOrient()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 83, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    const fingerprint = createHash('sha256').update(data).digest('hex').slice(0, 12);
    const filename = `${photo.id}-${info.width}-${fingerprint}.webp`;
    await writeFile(path.join(output, filename), data);
    variants.push({ src: `/wedding/${filename}`, width: info.width, height: info.height });
    console.log(`${filename} ${(data.length / 1024).toFixed(1)} KiB`);
  }
  const placeholder = await sharp(original)
    .autoOrient()
    .resize(24)
    .webp({ quality: 30 })
    .toBuffer();
  return {
    alt: photo.alt,
    variants,
    placeholder: `data:image/webp;base64,${placeholder.toString('base64')}`,
  };
}
