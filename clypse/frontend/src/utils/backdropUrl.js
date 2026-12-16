export function getBackdropUrl(backdropUrl) {
  if (typeof backdropUrl !== 'string') return '';

  try {
    const url = new URL(backdropUrl);
    if (url.hostname === 'placehold.co') {
      const [, size, background] = url.pathname.split('/');
      if (/^\d+x\d+$/.test(size || '') && /^[\da-f]{6}$/i.test(background || '')) {
        url.pathname = `/${size}/${background}/${background}`;
      }
      url.searchParams.delete('text');
      url.searchParams.delete('font');
      return url.toString();
    }
  } catch {
    return backdropUrl;
  }

  return backdropUrl;
}
