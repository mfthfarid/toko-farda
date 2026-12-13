/** Menyisipkan transformasi Cloudinary `f_auto,q_auto,c_fill,w_<lebar>` pada URL Cloudinary. */
export function cldUrl(url: string | null | undefined, { w }: { w: number }): string | undefined {
  if (!url) return undefined;
  const marker = '/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const width = Math.max(1, Math.round(w));
  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);
  return `${prefix}f_auto,q_auto,c_fill,w_${width}/${rest}`;
}
