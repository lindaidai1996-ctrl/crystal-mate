import type { CSSProperties } from 'react';
import { WeddingPhoto, type WeddingPhotoId } from './photo';
import photos from './photos.json';
import albumStyles from './album.module.css';

export const weddingAlbumHeadingId = 'wedding-album';

const chapters = [
  {
    title: '雪山下',
    caption: '越过人海，奔赴雪山，\n在最干净辽阔的风景里，确定要和你过完一生。',
    rows: [
      ['mountain-embrace', 'mountains', 'meadow-bouquet'],
      ['meadow-flowers', 'meadow-together', 'mountain-smile'],
    ],
  },
  {
    title: '赛里木湖旁',
    caption: '奔赴大西洋的最后一滴眼泪，\n赛湖为鉴，许此余生',
    rows: [
      ['lake-bubbles', 'lake', 'lake-bouquet'],
      ['lake-meadow', 'lake-double-happiness', 'lake-veil'],
    ],
  },
  {
    title: '领证照',
    caption: '从恋人到家人，往后的寻常日子，请多关照。',
    rows: [
      ['registration-booklets', 'registration-portrait', 'married'],
      ['registration-note', 'registration-playful', 'registration-banners'],
      ['registration-celebration', 'registration-photo-board'],
      ['registration-table', 'registration-rings'],
    ],
  },
] satisfies { title: string; caption: string; rows: WeddingPhotoId[][] }[];

function photoRatio(id: WeddingPhotoId) {
  const { width, height } = photos[id].variants[0];
  return width / height;
}

export function WeddingAlbum() {
  return (
    <section className={albumStyles.album} aria-labelledby={weddingAlbumHeadingId}>
      <h2 className={albumStyles.albumTitle} id={weddingAlbumHeadingId} tabIndex={-1}>
        我们的相册
      </h2>
      {chapters.map(({ title, caption, rows }) => (
        <section className={albumStyles.chapter} key={title} aria-label={title}>
          <header className={albumStyles.chapterHeader}>
            <h3>{title}</h3>
            <p>{caption}</p>
          </header>
          <div className={albumStyles.spread}>
            {rows.map((row, rowIndex) => {
              const rowRatio = row.reduce((total, id) => total + photoRatio(id), 0);

              return (
                <div className={albumStyles.photoRow} key={row[0]}>
                  {row.map((id, columnIndex) => {
                    const ratio = photoRatio(id);
                    const desktopShare = ratio / rowRatio;
                    const isFullWidth =
                      (rowIndex === 0 && columnIndex === 0) ||
                      (rowIndex === rows.length - 1 && columnIndex === row.length - 1);

                    return (
                      <WeddingPhoto
                        key={id}
                        id={id}
                        buttonClassName={albumStyles.tile}
                        buttonStyle={
                          { flexGrow: ratio, '--album-photo-ratio': ratio } as CSSProperties
                        }
                        sizes={`(max-width: 700px) ${isFullWidth ? 94 : 47}vw, (max-width: 1200px) ${Math.round(desktopShare * 100)}vw, ${Math.ceil(desktopShare * 1104)}px`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <a className={albumStyles.backLink} href="#wedding-banquet">
        回到婚宴安排 <span aria-hidden="true">↑</span>
      </a>
    </section>
  );
}
