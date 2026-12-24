// Asks Cloudinary for a smaller copy in the best format for the browser. Other addresses are left alone.
export const resizedImage = (url, width) => (
  url?.replace(/^http:/, 'https:').replace(/(\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, `$1f_auto,q_auto,c_limit,w_${width}/`)
);

export const imageSources = (url, widths) => (
  url?.includes('//res.cloudinary.com/') ? widths.map((width) => `${resizedImage(url, width)} ${width}w`).join(', ') : undefined
);
