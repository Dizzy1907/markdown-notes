import type { Images, Note } from './types';

// notes reference images as ![](img:id); swap in the real data URL for preview and .md export
export const withImages = (text: string, images: Images): string =>
  text.replace(/\]\(img:(\w+)\)/g, (m, id: string) => (Object.hasOwn(images, id) ? `](${images[id]})` : m));

// ids no note references anymore
export const unusedImageIds = (notes: Note[], images: Images): string[] => {
  const used = notes.map((x) => x.text).join('\n');
  return Object.keys(images).filter((id) => !used.includes('img:' + id));
};

export const isSafeImage = (id: string, url: unknown): url is string =>
  /^\w+$/.test(id) && typeof url === 'string' && url.startsWith('data:image/');

// shrink to max 1200px wide, returns a webp data URL
export async function downscaleImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bmp.width);
  const c = Object.assign(document.createElement('canvas'), { width: bmp.width * scale, height: bmp.height * scale });
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.8);
}
